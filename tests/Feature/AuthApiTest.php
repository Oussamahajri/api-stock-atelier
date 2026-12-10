<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AuthApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_register_without_being_authenticated_or_receiving_a_token(): void
    {
        $response = $this->postJson('/api/register', [
            'name' => 'New Student',
            'email' => 'new.student@example.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ]);

        $response->assertCreated()
            ->assertExactJson([
                'message' => 'Account created successfully. Please sign in.',
            ]);

        $user = User::where('email', 'new.student@example.com')->firstOrFail();

        $this->assertFalse($user->is_admin);
        $this->assertTrue(Hash::check('password123', $user->password));
        $this->assertDatabaseCount('personal_access_tokens', 0);
        $this->assertFalse(Auth::check());

        $this->postJson('/api/login', [
            'email' => 'new.student@example.com',
            'password' => 'password123',
        ])->assertOk()
            ->assertJsonStructure(['message', 'user' => ['id', 'name'], 'token', 'token_type'])
            ->assertJsonPath('user.id', $user->id);
    }

    public function test_registration_with_profile_fields_creates_a_normal_user_without_a_token(): void
    {
        $this->postJson('/api/register', [
            'first_name' => 'Grace',
            'last_name' => 'Hopper',
            'class' => '12A',
            'email' => 'grace@example.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ])->assertCreated()
            ->assertExactJson([
                'message' => 'Account created successfully. Please sign in.',
            ]);

        $this->assertDatabaseHas('users', [
            'email' => 'grace@example.com',
            'name' => 'Grace Hopper',
            'class' => '12A',
            'is_admin' => false,
        ]);
        $this->assertDatabaseCount('personal_access_tokens', 0);
        $this->assertFalse(Auth::check());
    }

    public function test_registration_cannot_create_an_admin_account(): void
    {
        $this->postJson('/api/register', [
            'name' => 'Fake Admin',
            'email' => 'fake.admin@example.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'is_admin' => true,
        ])->assertUnprocessable()
            ->assertJsonValidationErrors('is_admin');

        $this->assertDatabaseCount('users', 0);
        $this->assertDatabaseCount('personal_access_tokens', 0);
    }

    public function test_registration_validates_required_fields(): void
    {
        $this->postJson('/api/register', [
            'name' => '',
            'email' => 'not-an-email',
            'password' => 'short',
            'password_confirmation' => 'different',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['name', 'email', 'password']);
    }

    public function test_user_can_login_with_valid_credentials(): void
    {
        $user = User::factory()->create([
            'email' => 'login@example.com',
            'password' => 'password123',
        ]);

        $this->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'password123',
        ])->assertOk()
            ->assertJsonStructure(['message', 'user' => ['id', 'name'], 'token', 'token_type'])
            ->assertJsonPath('user.id', $user->id);
    }

    public function test_login_rejects_invalid_credentials(): void
    {
        $user = User::factory()->create(['password' => 'password123']);

        $this->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'wrong-password',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors('email');
    }

    public function test_logout_revokes_the_current_token(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('test-device')->plainTextToken;

        $this->withHeader('Authorization', 'Bearer '.$token)
            ->postJson('/api/logout')
            ->assertOk()
            ->assertJsonPath('message', 'Logged out successfully.');

        $this->assertDatabaseCount('personal_access_tokens', 0);

        Auth::forgetGuards();

        $this->getJson('/api/loans')->assertUnauthorized();
    }

    public function test_private_endpoints_require_authentication(): void
    {
        $this->getJson('/api/loans')->assertUnauthorized();
        $this->getJson('/api/tags')->assertUnauthorized();
        $this->postJson('/api/logout')->assertUnauthorized();
    }

    public function test_private_endpoints_return_json_unauthorized_without_json_headers(): void
    {
        $this->get('/api/loans')
            ->assertUnauthorized()
            ->assertHeader('Content-Type', 'application/json')
            ->assertHeaderMissing('Location')
            ->assertExactJson(['message' => 'Unauthenticated.']);
    }
}
