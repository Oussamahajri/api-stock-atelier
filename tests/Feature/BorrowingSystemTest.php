<?php

namespace Tests\Feature;

use App\Models\Loan;
use App\Models\Material;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class BorrowingSystemTest extends TestCase
{
    use RefreshDatabase;

    public function test_registration_stores_first_last_name_and_required_class(): void
    {
        $response = $this->postJson('/api/register', [
            'first_name' => 'Ada',
            'last_name' => 'Lovelace',
            'class' => '12A',
            'email' => 'ada@example.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ]);

        $response->assertCreated()
            ->assertExactJson([
                'message' => 'Account created successfully. Please sign in.',
            ]);

        $this->assertDatabaseHas('users', [
            'email' => 'ada@example.com',
            'name' => 'Ada Lovelace',
            'first_name' => 'Ada',
            'last_name' => 'Lovelace',
            'class' => '12A',
            'is_admin' => false,
        ]);
    }

    public function test_registration_with_profile_fields_requires_class(): void
    {
        $this->postJson('/api/register', [
            'first_name' => 'Ada',
            'last_name' => 'Lovelace',
            'email' => 'ada@example.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ])->assertUnprocessable()->assertJsonValidationErrors('class');
    }

    public function test_user_can_browse_available_materials(): void
    {
        $this->authenticate(User::factory()->create());

        $available = Material::factory()->create(['name' => 'Available Microscope', 'stock' => 4]);
        Material::factory()->outOfStock()->create(['name' => 'Unavailable Drill']);

        $this->getJson('/api/materials?available=true&search=Microscope')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $available->id)
            ->assertJsonPath('data.0.stock', 4)
            ->assertJsonStructure(['data' => ['*' => ['id', 'name', 'serial_code', 'stock']]]);
    }

    public function test_borrowing_record_links_authenticated_user_class_material_and_quantity(): void
    {
        $user = User::factory()->create(['first_name' => 'Grace', 'last_name' => 'Hopper', 'class' => '11B']);
        $this->authenticate($user);
        $material = Material::factory()->create(['stock' => 5]);

        $response = $this->postJson('/api/materials/'.$material->id.'/borrow', ['quantity' => 2]);

        $response->assertCreated()
            ->assertJsonPath('data.status', 'pending')
            ->assertJsonPath('data.quantity', 2)
            ->assertJsonPath('data.user.id', $user->id)
            ->assertJsonPath('data.user.name', 'Grace Hopper')
            ->assertJsonPath('data.user.class', '11B')
            ->assertJsonPath('data.material.id', $material->id)
            ->assertJsonPath('data.material.name', $material->name)
            ->assertJsonPath('data.item_name', $material->name)
            ->assertJsonPath('data.serial_code', $material->serial_code);

        $this->assertDatabaseHas('loans', [
            'id' => $response->json('data.id'),
            'user_id' => $user->id,
            'material_id' => $material->id,
            'quantity' => 2,
            'status' => 'pending',
            'is_returned' => false,
        ]);
        $this->assertSame(5, $material->fresh()->stock);
        $this->assertDatabaseCount('stock_movements', 0);
    }

    public function test_admin_cannot_borrow_material_through_the_api(): void
    {
        $admin = User::factory()->admin()->create();
        $material = Material::factory()->create(['stock' => 5]);

        $this->authenticate($admin);

        $this->postJson('/api/materials/'.$material->id.'/borrow', ['quantity' => 1])
            ->assertForbidden();

        $this->assertDatabaseCount('loans', 0);
        $this->assertSame(5, $material->fresh()->stock);
        $this->assertDatabaseCount('stock_movements', 0);
    }

    public function test_borrowing_more_than_available_stock_is_rejected(): void
    {
        $this->authenticate(User::factory()->create());
        $material = Material::factory()->create(['stock' => 1]);

        $this->postJson('/api/materials/'.$material->id.'/borrow', ['quantity' => 2])
            ->assertUnprocessable()
            ->assertJsonPath('message', 'Requested quantity exceeds available stock.');

        $this->assertDatabaseCount('loans', 0);
        $this->assertSame(1, $material->fresh()->stock);
    }

    public function test_non_positive_borrowing_quantity_is_rejected(): void
    {
        $this->authenticate(User::factory()->create());
        $material = Material::factory()->create(['stock' => 5]);

        $this->postJson('/api/materials/'.$material->id.'/borrow', ['quantity' => 0])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('quantity');
    }

    public function test_user_sees_only_their_own_borrowing_history_and_current_borrows(): void
    {
        $user = User::factory()->create();
        $other = User::factory()->create();
        $material = Material::factory()->create();

        $own = Loan::factory()->create([
            'user_id' => $user->id,
            'material_id' => $material->id,
            'status' => 'approved',
            'quantity' => 1,
        ]);
        $foreign = Loan::factory()->create([
            'user_id' => $other->id,
            'material_id' => $material->id,
            'status' => 'pending',
            'quantity' => 1,
        ]);

        $this->authenticate($user);

        $this->getJson('/api/loans')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $own->id);

        $this->getJson('/api/loans?status=pending')
            ->assertOk()
            ->assertJsonCount(0, 'data')
            ->assertJsonMissing(['id' => $foreign->id]);

        $this->getJson('/api/loans/'.$foreign->id)->assertForbidden();
    }

    public function test_user_cannot_approve_reject_or_return_their_own_request(): void
    {
        $user = User::factory()->create();
        $material = Material::factory()->create(['stock' => 4]);
        $loan = Loan::factory()->create([
            'user_id' => $user->id,
            'material_id' => $material->id,
            'status' => 'pending',
            'quantity' => 2,
            'is_returned' => false,
        ]);

        $this->authenticate($user);

        $this->patchJson('/api/admin/loans/'.$loan->id.'/approve')->assertForbidden();
        $this->patchJson('/api/admin/loans/'.$loan->id.'/reject')->assertForbidden();
        $this->patchJson('/api/loans/'.$loan->id.'/return')->assertForbidden();

        $this->assertDatabaseHas('loans', ['id' => $loan->id, 'status' => 'pending', 'is_returned' => false]);
        $this->assertSame(4, $material->fresh()->stock);
        $this->assertDatabaseCount('stock_movements', 0);
    }

    public function test_user_cannot_modify_ownership_class_or_approval_status(): void
    {
        $user = User::factory()->create();
        $other = User::factory()->create();
        $material = Material::factory()->create();
        $loan = Loan::factory()->create([
            'user_id' => $user->id,
            'material_id' => $material->id,
            'status' => 'pending',
            'quantity' => 1,
            'is_returned' => false,
        ]);

        $this->authenticate($user);

        $this->putJson('/api/loans/'.$loan->id, [
            'user_id' => $other->id,
            'class' => 'Hacked',
            'status' => 'approved',
            'is_returned' => true,
            'quantity' => 99,
        ])->assertForbidden();

        $this->assertDatabaseHas('loans', [
            'id' => $loan->id,
            'user_id' => $user->id,
            'status' => 'pending',
            'is_returned' => false,
            'quantity' => 1,
        ]);
        $this->assertDatabaseHas('users', ['id' => $user->id, 'class' => $user->class]);
    }

    private function authenticate(User $user): void
    {
        Sanctum::actingAs($user, ['*']);
    }
}
