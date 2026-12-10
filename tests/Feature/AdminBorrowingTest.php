<?php

namespace Tests\Feature;

use App\Models\Loan;
use App\Models\Material;
use App\Models\StockMovement;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminBorrowingTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_view_all_borrowing_records_with_user_class_material_quantity_date_and_status(): void
    {
        $admin = User::factory()->admin()->create();
        $student = User::factory()->create([
            'first_name' => 'Alice',
            'last_name' => 'Student',
            'class' => '10A',
        ]);
        $material = Material::factory()->create(['name' => 'Microscope Olympus']);

        Loan::factory()->create([
            'user_id' => $student->id,
            'material_id' => $material->id,
            'quantity' => 2,
            'status' => 'approved',
            'borrowed_at' => now()->subDay(),
            'is_returned' => false,
        ]);
        Loan::factory()->create([
            'user_id' => User::factory()->create()->id,
            'material_id' => $material->id,
            'status' => 'pending',
        ]);

        $this->authenticate($admin);

        $this->getJson('/api/admin/loans')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonStructure([
                'data' => [
                    '*' => [
                        'id',
                        'quantity',
                        'status',
                        'borrowed_at',
                        'user' => ['id', 'name', 'class'],
                        'material' => ['id', 'name', 'stock'],
                    ],
                ],
                'meta',
            ])
            ->assertJsonFragment(['name' => 'Alice Student', 'class' => '10A'])
            ->assertJsonFragment(['name' => 'Microscope Olympus']);
    }

    public function test_non_admin_cannot_view_all_records_or_manage_stock(): void
    {
        $user = User::factory()->create();
        $material = Material::factory()->create();

        $this->authenticate($user);

        $this->getJson('/api/admin/loans')->assertForbidden();
        $this->getJson('/api/admin/users')->assertForbidden();
        $this->getJson('/api/admin/stock-movements')->assertForbidden();
        $this->postJson('/api/admin/materials', [
            'name' => 'Forbidden',
            'serial_code' => 'FOR-001',
            'stock' => 1,
        ])->assertForbidden();
        $this->postJson('/api/admin/materials/'.$material->id.'/stock', [
            'direction' => 'in',
            'quantity' => 1,
        ])->assertForbidden();
        $this->putJson('/api/admin/materials/'.$material->id, [
            'name' => 'Forbidden',
        ])->assertForbidden();
        $this->deleteJson('/api/admin/materials/'.$material->id)->assertForbidden();
    }

    public function test_admin_cannot_create_a_loan(): void
    {
        $admin = User::factory()->admin()->create();

        $this->authenticate($admin);

        $this->postJson('/api/loans', [
            'item_name' => 'Forbidden Loan',
            'serial_code' => 'FRB-001',
            'quantity' => 1,
            'due_date' => now()->addDay()->toDateString(),
            'is_returned' => false,
            'tags' => [],
        ])->assertForbidden();

        $this->assertDatabaseCount('loans', 0);
    }

    public function test_admin_can_view_all_users(): void
    {
        $admin = User::factory()->admin()->create([
            'first_name' => 'Lab',
            'last_name' => 'Admin',
        ]);
        $student = User::factory()->create([
            'first_name' => 'Alice',
            'last_name' => 'Student',
            'class' => '10A',
        ]);

        $this->authenticate($admin);

        $this->getJson('/api/admin/users?per_page=15')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonStructure([
                'data' => [
                    '*' => ['id', 'name', 'email', 'class', 'is_admin'],
                ],
                'meta',
            ])
            ->assertJsonFragment(['email' => $student->email, 'class' => '10A', 'is_admin' => false])
            ->assertJsonFragment(['name' => 'Lab Admin', 'is_admin' => true]);
    }

    public function test_admin_create_material_records_initial_stock_movement(): void
    {
        $admin = User::factory()->admin()->create();
        $this->authenticate($admin);

        $this->postJson('/api/admin/materials', [
            'name' => 'Logic Analyzer',
            'serial_code' => 'LOG-011',
            'stock' => 3,
        ])->assertCreated()
            ->assertJsonPath('data.name', 'Logic Analyzer')
            ->assertJsonPath('data.stock', 3);

        $this->assertDatabaseHas('materials', ['serial_code' => 'LOG-011', 'stock' => 3]);
        $this->assertDatabaseHas('stock_movements', [
            'user_id' => $admin->id,
            'direction' => 'in',
            'quantity' => 3,
            'reason' => 'initial stock',
        ]);
    }

    public function test_admin_can_update_material_details_and_stock(): void
    {
        $admin = User::factory()->admin()->create();
        $material = Material::factory()->create([
            'name' => 'Old Name',
            'serial_code' => 'UPD-001',
            'stock' => 3,
        ]);

        $this->authenticate($admin);

        $this->putJson('/api/admin/materials/'.$material->id, [
            'name' => 'Updated Name',
            'serial_code' => 'UPD-001',
            'stock' => 5,
        ])->assertOk()
            ->assertJsonPath('data.name', 'Updated Name')
            ->assertJsonPath('data.stock', 5);

        $this->assertDatabaseHas('materials', [
            'id' => $material->id,
            'name' => 'Updated Name',
            'stock' => 5,
        ]);
        $this->assertDatabaseHas('stock_movements', [
            'material_id' => $material->id,
            'user_id' => $admin->id,
            'direction' => 'in',
            'quantity' => 2,
            'reason' => 'stock correction',
        ]);
    }

    public function test_admin_can_delete_material_while_preserving_history(): void
    {
        $admin = User::factory()->admin()->create();
        $material = Material::factory()->create();
        $loan = Loan::factory()->create([
            'user_id' => User::factory()->create()->id,
            'material_id' => $material->id,
        ]);
        StockMovement::factory()->create([
            'material_id' => $material->id,
            'user_id' => $admin->id,
            'loan_id' => $loan->id,
        ]);

        $this->authenticate($admin);

        $this->deleteJson('/api/admin/materials/'.$material->id)->assertNoContent();

        $this->assertSoftDeleted('materials', ['id' => $material->id]);
        $this->assertDatabaseHas('loans', [
            'id' => $loan->id,
            'material_id' => $material->id,
        ]);
        $this->assertDatabaseHas('stock_movements', [
            'material_id' => $material->id,
            'loan_id' => $loan->id,
        ]);

        $this->authenticate(User::factory()->create());

        $this->getJson('/api/materials')
            ->assertOk()
            ->assertJsonMissing(['id' => $material->id]);
    }

    public function test_admin_approval_decreases_stock_and_records_movement(): void
    {
        $admin = User::factory()->admin()->create();
        $material = Material::factory()->create(['stock' => 5]);
        $loan = Loan::factory()->create([
            'user_id' => User::factory()->create()->id,
            'material_id' => $material->id,
            'quantity' => 2,
            'status' => 'pending',
            'is_returned' => false,
        ]);

        $this->authenticate($admin);

        $this->patchJson('/api/admin/loans/'.$loan->id.'/approve')
            ->assertOk()
            ->assertJsonPath('data.status', 'approved')
            ->assertJsonPath('data.quantity', 2)
            ->assertJsonPath('data.is_returned', false)
            ->assertJsonPath('data.material.stock', 3)
            ->assertJsonStructure(['data' => ['approved_at', 'borrowed_at', 'user' => ['class']]]);

        $this->assertSame(3, $material->fresh()->stock);
        $this->assertDatabaseHas('loans', ['id' => $loan->id, 'status' => 'approved']);
        $this->assertDatabaseHas('stock_movements', [
            'material_id' => $material->id,
            'user_id' => $admin->id,
            'loan_id' => $loan->id,
            'direction' => 'out',
            'quantity' => 2,
            'reason' => 'loan approved',
        ]);
    }

    public function test_admin_cannot_approve_when_available_stock_is_insufficient(): void
    {
        $admin = User::factory()->admin()->create();
        $material = Material::factory()->create(['stock' => 1]);
        $loan = Loan::factory()->create([
            'user_id' => User::factory()->create()->id,
            'material_id' => $material->id,
            'quantity' => 2,
            'status' => 'pending',
        ]);

        $this->authenticate($admin);

        $this->patchJson('/api/admin/loans/'.$loan->id.'/approve')
            ->assertUnprocessable()
            ->assertJsonPath('message', 'Insufficient available stock.');

        $this->assertSame(1, $material->fresh()->stock);
        $this->assertDatabaseHas('loans', ['id' => $loan->id, 'status' => 'pending']);
        $this->assertDatabaseCount('stock_movements', 0);
    }

    public function test_admin_rejection_does_not_change_stock(): void
    {
        $admin = User::factory()->admin()->create();
        $material = Material::factory()->create(['stock' => 4]);
        $loan = Loan::factory()->create([
            'user_id' => User::factory()->create()->id,
            'material_id' => $material->id,
            'quantity' => 1,
            'status' => 'pending',
        ]);

        $this->authenticate($admin);

        $this->patchJson('/api/admin/loans/'.$loan->id.'/reject')
            ->assertOk()
            ->assertJsonPath('data.status', 'rejected')
            ->assertJsonStructure(['data' => ['rejected_at']]);

        $this->assertSame(4, $material->fresh()->stock);
        $this->assertDatabaseCount('stock_movements', 0);
    }

    public function test_admin_confirming_return_increases_stock_and_records_movement(): void
    {
        $admin = User::factory()->admin()->create();
        $material = Material::factory()->create(['stock' => 3]);
        $loan = Loan::factory()->create([
            'user_id' => User::factory()->create()->id,
            'material_id' => $material->id,
            'quantity' => 2,
            'status' => 'approved',
            'borrowed_at' => now()->subDay(),
            'is_returned' => false,
        ]);

        $this->authenticate($admin);

        $this->patchJson('/api/admin/loans/'.$loan->id.'/return')
            ->assertOk()
            ->assertJsonPath('data.status', 'returned')
            ->assertJsonPath('data.is_returned', true)
            ->assertJsonPath('data.material.stock', 5)
            ->assertJsonStructure(['data' => ['returned_at']]);

        $this->assertSame(5, $material->fresh()->stock);
        $this->assertDatabaseHas('loans', ['id' => $loan->id, 'status' => 'returned', 'is_returned' => true]);
        $this->assertDatabaseHas('stock_movements', [
            'material_id' => $material->id,
            'user_id' => $admin->id,
            'loan_id' => $loan->id,
            'direction' => 'in',
            'quantity' => 2,
            'reason' => 'loan returned',
        ]);
    }

    public function test_admin_stock_adjustment_prevents_negative_stock_and_logs_movements(): void
    {
        $admin = User::factory()->admin()->create();
        $material = Material::factory()->create(['stock' => 2]);

        $this->authenticate($admin);

        $this->postJson('/api/admin/materials/'.$material->id.'/stock', [
            'direction' => 'out',
            'quantity' => 3,
        ])->assertUnprocessable()->assertJsonPath('message', 'Stock cannot be negative.');

        $this->postJson('/api/admin/materials/'.$material->id.'/stock', [
            'direction' => 'in',
            'quantity' => 4,
            'reason' => 'supplier delivery',
        ])->assertOk()->assertJsonPath('data.stock', 6);

        $this->assertSame(6, $material->fresh()->stock);
        $this->assertDatabaseCount('stock_movements', 1);
        $this->assertDatabaseHas('stock_movements', [
            'material_id' => $material->id,
            'user_id' => $admin->id,
            'direction' => 'in',
            'quantity' => 4,
            'reason' => 'supplier delivery',
        ]);
    }

    public function test_admin_can_list_stock_movements(): void
    {
        $admin = User::factory()->admin()->create();
        $material = Material::factory()->create(['stock' => 1]);
        StockMovement::factory()->create([
            'material_id' => $material->id,
            'user_id' => $admin->id,
        ]);

        $this->authenticate($admin);

        $this->getJson('/api/admin/stock-movements')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonStructure([
                'data' => [
                    '*' => ['id', 'material' => ['id', 'name'], 'user' => ['id', 'name'], 'direction', 'quantity', 'reason', 'created_at'],
                ],
            ]);
    }

    private function authenticate(User $user): void
    {
        Sanctum::actingAs($user, ['*']);
    }
}
