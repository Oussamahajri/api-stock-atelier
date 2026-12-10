<?php

namespace Tests\Feature;

use App\Models\Loan;
use App\Models\Tag;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class LoanApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_list_only_their_loans_with_tags_and_pagination(): void
    {
        $user = User::factory()->create();
        $this->authenticate($user);

        $tags = Tag::factory()->count(2)->create();
        $ownLoans = Loan::factory()->count(2)->for($user)->create();

        foreach ($ownLoans as $loan) {
            $loan->tags()->attach($tags);
        }

        Loan::factory()->count(2)->create();

        $response = $this->getJson('/api/loans?per_page=1');

        $response->assertOk()
            ->assertJsonStructure([
                'data' => [
                    '*' => ['id', 'item_name', 'serial_code', 'quantity', 'due_date', 'is_returned', 'user' => ['id', 'name'], 'tags' => ['*' => ['id', 'name']]],
                ],
                'links',
                'meta',
            ])
            ->assertJsonCount(1, 'data');

        $this->assertSame(2, $response->json('meta.total'));
    }

    public function test_loans_can_be_searched_and_filtered(): void
    {
        $user = User::factory()->create();
        $this->authenticate($user);

        Loan::factory()->for($user)->create([
            'item_name' => 'Laptop Dell',
            'serial_code' => 'SEARCH-001',
            'is_returned' => false,
        ]);
        Loan::factory()->for($user)->create([
            'item_name' => 'Drill Set',
            'serial_code' => 'SEARCH-002',
            'is_returned' => true,
        ]);

        $this->getJson('/api/loans?search=Laptop&is_returned=false')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.item_name', 'Laptop Dell');
    }

    public function test_user_can_create_a_loan_with_tags(): void
    {
        $user = User::factory()->create();
        $this->authenticate($user);
        $tags = Tag::factory()->count(2)->create();

        $response = $this->postJson('/api/loans', [
            'item_name' => 'Oscilloscope',
            'serial_code' => 'NEW-001',
            'quantity' => 3,
            'due_date' => now()->addDays(10)->toDateString(),
            'is_returned' => false,
            'tags' => $tags->pluck('id')->all(),
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.serial_code', 'NEW-001')
            ->assertJsonPath('data.user.id', $user->id)
            ->assertJsonCount(2, 'data.tags');

        $loanId = $response->json('data.id');
        $this->assertDatabaseHas('loans', ['id' => $loanId, 'user_id' => $user->id]);

        foreach ($tags as $tag) {
            $this->assertDatabaseHas('loan_tag', ['loan_id' => $loanId, 'tag_id' => $tag->id]);
        }
    }

    public function test_loan_creation_rejects_duplicate_serial_code(): void
    {
        $user = User::factory()->create();
        $this->authenticate($user);

        Loan::factory()->create(['serial_code' => 'DUP-001']);

        $this->postJson('/api/loans', [
            'item_name' => 'Duplicate Item',
            'serial_code' => 'DUP-001',
            'quantity' => 1,
            'due_date' => now()->addDays(7)->toDateString(),
        ])->assertUnprocessable()->assertJsonValidationErrors('serial_code');
    }

    public function test_loan_creation_rejects_invalid_data_and_tags(): void
    {
        $user = User::factory()->create();
        $this->authenticate($user);

        $this->postJson('/api/loans', [
            'item_name' => '',
            'serial_code' => 'BAD-001',
            'quantity' => 0,
            'due_date' => 'not-a-date',
            'tags' => [999999],
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['item_name', 'quantity', 'due_date', 'tags.0']);
    }

    public function test_user_can_view_their_loan(): void
    {
        $user = User::factory()->create();
        $this->authenticate($user);

        $loan = Loan::factory()->for($user)->create();
        $loan->tags()->attach(Tag::factory()->create());

        $this->getJson('/api/loans/'.$loan->id)
            ->assertOk()
            ->assertJsonPath('data.id', $loan->id)
            ->assertJsonPath('data.due_date', $loan->due_date->toDateString())
            ->assertJsonStructure(['data' => ['id', 'user' => ['id', 'name'], 'tags' => ['*' => ['id', 'name']]]]);
    }

    public function test_user_cannot_view_another_users_loan(): void
    {
        $this->authenticate(User::factory()->create());
        $otherLoan = Loan::factory()->create();

        $this->getJson('/api/loans/'.$otherLoan->id)->assertForbidden();
    }

    public function test_user_can_update_loan_and_sync_tags(): void
    {
        $user = User::factory()->create();
        $this->authenticate($user);

        $oldTag = Tag::factory()->create();
        $newTag = Tag::factory()->create();
        $loan = Loan::factory()->for($user)->create(['serial_code' => 'UPD-001']);
        $loan->tags()->attach($oldTag);

        $response = $this->putJson('/api/loans/'.$loan->id, [
            'item_name' => 'Updated Item',
            'serial_code' => 'UPD-001',
            'quantity' => 7,
            'due_date' => now()->addDays(20)->toDateString(),
            'tags' => [$newTag->id],
        ]);

        $response->assertOk()
            ->assertJsonPath('data.item_name', 'Updated Item')
            ->assertJsonPath('data.quantity', 7)
            ->assertJsonCount(1, 'data.tags')
            ->assertJsonPath('data.tags.0.id', $newTag->id);

        $this->assertDatabaseMissing('loan_tag', ['loan_id' => $loan->id, 'tag_id' => $oldTag->id]);
        $this->assertDatabaseHas('loan_tag', ['loan_id' => $loan->id, 'tag_id' => $newTag->id]);
    }

    public function test_update_ignores_current_loan_when_checking_serial_code(): void
    {
        $user = User::factory()->create();
        $this->authenticate($user);
        $loan = Loan::factory()->for($user)->create(['serial_code' => 'KEEP-001']);
        $tag = Tag::factory()->create();
        $loan->tags()->attach($tag);

        $this->putJson('/api/loans/'.$loan->id, ['serial_code' => 'KEEP-001'])
            ->assertOk()
            ->assertJsonPath('data.serial_code', 'KEEP-001')
            ->assertJsonCount(1, 'data.tags');
    }

    public function test_user_cannot_update_another_users_loan(): void
    {
        $this->authenticate(User::factory()->create());
        $otherLoan = Loan::factory()->create();

        $this->putJson('/api/loans/'.$otherLoan->id, ['item_name' => 'Hacked'])
            ->assertForbidden();
    }

    public function test_user_can_delete_their_loan(): void
    {
        $user = User::factory()->create();
        $this->authenticate($user);
        $loan = Loan::factory()->for($user)->create();

        $this->deleteJson('/api/loans/'.$loan->id)->assertNoContent();

        $this->assertDatabaseMissing('loans', ['id' => $loan->id]);
    }

    public function test_user_cannot_delete_another_users_loan(): void
    {
        $this->authenticate(User::factory()->create());
        $otherLoan = Loan::factory()->create();

        $this->deleteJson('/api/loans/'.$otherLoan->id)->assertForbidden();
        $this->assertDatabaseHas('loans', ['id' => $otherLoan->id]);
    }

    public function test_user_can_mark_a_loan_as_returned(): void
    {
        $user = User::factory()->create();
        $this->authenticate($user);
        $loan = Loan::factory()->for($user)->active()->create();

        $this->patchJson('/api/loans/'.$loan->id.'/return')
            ->assertOk()
            ->assertJsonPath('data.is_returned', true);

        $this->assertDatabaseHas('loans', ['id' => $loan->id, 'is_returned' => true]);
    }

    public function test_returning_an_already_returned_loan_fails(): void
    {
        $user = User::factory()->create();
        $this->authenticate($user);
        $loan = Loan::factory()->for($user)->returned()->create();

        $this->patchJson('/api/loans/'.$loan->id.'/return')
            ->assertUnprocessable()
            ->assertJsonPath('message', 'This loan has already been returned.');
    }

    public function test_non_existing_loan_returns_not_found(): void
    {
        $this->authenticate(User::factory()->create());

        $this->getJson('/api/loans/999999')->assertNotFound();
        $this->deleteJson('/api/loans/999999')->assertNotFound();
    }

    private function authenticate(User $user): void
    {
        Sanctum::actingAs($user, ['*']);
    }
}
