<?php

namespace Tests\Feature;

use App\Auth\Username;
use App\Models\User;
use App\Notifications\VerifyEmailNotice;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

/** [X11] The developers' fixed accounts: a configured Gmail, once confirmed, takes its reserved name and the admin panel. */
class OfficialAccountsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['game.account.official_emails' => ['Owner-Sizar' => 'hamza.dev@gmail.com', 'Owner-Suliman' => 'Soliman.Dev@gmail.com']]);
    }

    private function register(string $email, string $username): TestResponse
    {
        return $this->postJson('/api/v1/auth/register', ['name' => 'مطور', 'username' => $username, 'email' => $email,
            'password' => 'secret123', 'password_confirmation' => 'secret123', 'terms' => true, 'device_name' => 'Pixel']);
    }

    public function test_the_developers_gmail_takes_its_name_only_once_confirmed(): void
    {
        Notification::fake();
        // Signed up, not confirmed yet: an ordinary account.
        $this->register('soliman.dev@gmail.com', 'sliman')->assertCreated()
            ->assertJsonPath('user.username', 'sliman')->assertJsonPath('user.official', false);
        $user = User::where('email', 'soliman.dev@gmail.com')->firstOrFail();

        // The link in the email confirms it: the reserved name, the badge and the admin panel.
        $this->get(VerifyEmailNotice::url($user))->assertRedirect();
        $user->refresh();
        $this->assertSame(['owner-suliman', 'admin'], [$user->username, $user->role]);
        $this->assertTrue($user->toAccount()['official']);
    }

    public function test_a_confirmed_developer_signing_in_takes_it_and_others_never_do(): void
    {
        $hamza = User::factory()->create(['email' => 'hamza.dev@gmail.com', 'username' => 'hamza', 'password' => 'secret123']);
        $this->postJson('/api/v1/auth/token', ['email' => 'hamza.dev@gmail.com', 'password' => 'secret123', 'device_name' => 'Pixel'])->assertOk()
            ->assertJsonPath('user.username', 'owner-sizar')->assertJsonPath('user.official', true)->assertJsonPath('user.role', 'admin');

        // Someone else, confirmed, stays as they are.
        $other = User::factory()->create(['email' => 'fan@gmail.com', 'username' => 'fan', 'password' => 'secret123']);
        $this->postJson('/api/v1/auth/token', ['email' => 'fan@gmail.com', 'password' => 'secret123', 'device_name' => 'Pixel'])->assertOk()
            ->assertJsonPath('user.username', 'fan')->assertJsonPath('user.role', 'user');
        $this->assertSame('owner-sizar', $hamza->fresh()->username);
    }

    public function test_no_address_on_the_server_gives_nobody_the_names(): void
    {
        config(['game.account.official_emails' => ['Owner-Sizar' => null, 'Owner-Suliman' => '']]);
        User::factory()->create(['email' => 'x@gmail.com', 'username' => 'xuser', 'password' => 'secret123']);
        $this->postJson('/api/v1/auth/token', ['email' => 'x@gmail.com', 'password' => 'secret123', 'device_name' => 'P'])->assertOk()
            ->assertJsonPath('user.username', 'xuser');
    }

    /** [Sprint 80 A1] The owners' accounts: the whole panel, set from the server, never narrowed by another admin. */
    public function test_the_owners_are_full_admins_no_one_narrows(): void
    {
        $scoped = User::factory()->create(['username' => 'sizar', 'role' => 'admin', 'admin_scope' => 'support']);
        $this->artisan('admin:owner', ['account' => 'sizar', 'name' => 'owner-sizar'])->assertSuccessful();
        $this->assertSame(['owner-sizar', 'admin', null], [$scoped->fresh()->username, $scoped->fresh()->role, $scoped->fresh()->admin_scope]);
        $this->artisan('admin:owner', ['account' => 'sizar', 'name' => 'Owner-Nobody'])->assertFailed();

        $suliman = User::factory()->create(['username' => 'suli', 'role' => 'user']);
        $this->artisan('admin:owner', ['account' => (string) $suliman->id, 'name' => 'Owner-Suliman'])->assertSuccessful();
        $this->assertTrue($suliman->fresh()->toAccount()['official']);

        // Another full admin cannot give either a scope.
        $admin = User::factory()->create(['role' => 'admin']);
        $this->withHeader('Referer', config('app.url'))->actingAs($admin)->putJson("/api/v1/admin/users/{$suliman->id}/scope", ['scope' => 'support'])->assertStatus(409);
        $this->assertNull($suliman->fresh()->admin_scope);
    }

    /** The old name (Owner-Sliman) keeps its badge until its account takes the new one. */
    public function test_the_former_name_is_still_official(): void
    {
        $this->assertTrue(Username::official('owner-sliman'));
        $this->assertTrue(Username::official('Owner-Suliman'));
    }
}
