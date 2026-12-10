<?php

namespace Tests\Feature;

use App\Models\Loan;
use App\Models\Tag;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class TagApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_authenticated_user_can_list_tags(): void
    {
        Sanctum::actingAs(User::factory()->create(), ['*']);
        Tag::factory()->count(3)->create();

        $this->getJson('/api/tags')
            ->assertOk()
            ->assertJsonCount(3, 'data')
            ->assertJsonStructure(['data' => ['*' => ['id', 'name']]]);
    }

    public function test_authenticated_user_can_create_a_tag(): void
    {
        Sanctum::actingAs(User::factory()->create(), ['*']);

        $this->postJson('/api/tags', ['name' => 'Electronics'])
            ->assertCreated()
            ->assertJsonPath('data.name', 'Electronics');

        $this->assertDatabaseHas('tags', ['name' => 'Electronics']);
    }

    public function test_tag_name_must_be_unique(): void
    {
        Sanctum::actingAs(User::factory()->create(), ['*']);
        Tag::factory()->create(['name' => 'Safety']);

        $this->postJson('/api/tags', ['name' => 'Safety'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('name');
    }

    public function test_tag_creation_validates_name(): void
    {
        Sanctum::actingAs(User::factory()->create(), ['*']);

        $this->postJson('/api/tags', ['name' => ''])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('name');
    }

    public function test_authenticated_user_can_view_a_tag(): void
    {
        Sanctum::actingAs(User::factory()->create(), ['*']);
        $tag = Tag::factory()->create(['name' => 'Measurement']);

        $this->getJson('/api/tags/'.$tag->id)
            ->assertOk()
            ->assertJsonPath('data.id', $tag->id)
            ->assertJsonPath('data.name', 'Measurement');
    }

    public function test_authenticated_user_can_update_a_tag(): void
    {
        Sanctum::actingAs(User::factory()->create(), ['*']);
        $tag = Tag::factory()->create(['name' => 'Old Name']);
        $otherTag = Tag::factory()->create(['name' => 'Taken Name']);

        $this->putJson('/api/tags/'.$tag->id, ['name' => $tag->name])
            ->assertOk()
            ->assertJsonPath('data.name', 'Old Name');

        $this->putJson('/api/tags/'.$tag->id, ['name' => $otherTag->name])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('name');

        $this->putJson('/api/tags/'.$tag->id, ['name' => 'New Name'])
            ->assertOk()
            ->assertJsonPath('data.name', 'New Name');
    }

    public function test_deleting_a_tag_removes_pivot_associations(): void
    {
        Sanctum::actingAs(User::factory()->create(), ['*']);
        $tag = Tag::factory()->create();
        $loan = Loan::factory()->create();
        $loan->tags()->attach($tag);

        $this->deleteJson('/api/tags/'.$tag->id)->assertNoContent();

        $this->assertDatabaseMissing('tags', ['id' => $tag->id]);
        $this->assertDatabaseMissing('loan_tag', ['tag_id' => $tag->id]);
        $this->assertDatabaseHas('loans', ['id' => $loan->id]);
    }

    public function test_non_existing_tag_returns_not_found(): void
    {
        Sanctum::actingAs(User::factory()->create(), ['*']);

        $this->getJson('/api/tags/999999')->assertNotFound();
    }

    public function test_tag_endpoints_require_authentication(): void
    {
        $this->getJson('/api/tags')->assertUnauthorized();
        $this->postJson('/api/tags', ['name' => 'No Auth'])->assertUnauthorized();
    }
}
