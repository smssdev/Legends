<?php

namespace Tests\Feature;

use App\Models\User;
use App\Support\GameClock;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;
use Tests\Feature\Concerns\MakesLeagues;
use Tests\TestCase;

/** [Sprint 78] The website backend audit's items, each checked against the code before it was fixed. */
class BackendAuditTest extends TestCase
{
    use MakesLeagues, RefreshDatabase;

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    /** 1.3: a new password signs the other devices out; the device that changed it stays in. */
    public function test_a_new_password_ends_the_other_devices_tokens(): void
    {
        $user = User::factory()->create(['password' => 'old-password-123']);
        $phone = $user->createToken('phone')->plainTextToken;
        $user->createToken('tablet');
        $rememberBefore = $user->fresh()->getRememberToken();

        $this->withHeader('Authorization', 'Bearer '.$phone)
            ->putJson('/api/v1/auth/password', ['current_password' => 'old-password-123', 'password' => 'new-password-456'])->assertOk();

        $this->assertSame(['phone'], DB::table('personal_access_tokens')->where('tokenable_id', $user->id)->pluck('name')->all());
        $this->assertNotSame($rememberBefore, $user->fresh()->getRememberToken());
    }

    /** 2.3: the web's channel signing is limited as the app's is. */
    public function test_the_web_broadcasting_auth_is_throttled(): void
    {
        $route = collect(Route::getRoutes()->getRoutes())->first(fn ($r) => $r->uri() === 'broadcasting/auth');
        $this->assertNotNull($route);
        $this->assertNotEmpty(array_filter($route->gatherMiddleware(), fn ($m) => str_starts_with((string) $m, 'throttle:')));
    }

    /** 3.1: the ranking says who is verified and shows a Google account's picture. */
    public function test_the_ranking_carries_verified_and_the_google_picture(): void
    {
        Carbon::setTestNow('2026-10-22 10:00:00');
        $this->template(full: true);
        $a = User::factory()->create(['account_verified_at' => GameClock::now(), 'google_picture' => 'https://lh3.googleusercontent.com/a/x']);
        $this->makeLeague($a);

        $me = $this->actingAs($a)->getJson('/api/v1/rankings/coaches')->assertOk()->json('me.coach');
        $this->assertTrue($me['verified']);
        $this->assertSame('https://lh3.googleusercontent.com/a/x', $me['avatar_url']);
    }

    /** 3.2: an ad that is not there is 404, and a deletion is in the admins' log. */
    public function test_deleting_a_house_ad_is_logged_and_a_missing_one_is_404(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $id = DB::table('house_ads')->insertGetId(['title' => 'إعلان للحذف', 'body' => 'نص', 'created_at' => GameClock::now(), 'updated_at' => GameClock::now()]);
        $this->actingAs($admin)->withHeader('Referer', config('app.url'));

        $this->deleteJson('/api/v1/admin/house-ads/999999')->assertNotFound();
        $this->deleteJson("/api/v1/admin/house-ads/{$id}")->assertOk();
        $this->assertSame('إعلان للحذف', DB::table('admin_log')->where('action', 'house_ad_delete')->value('details'));
    }

    /** 3.3: a player is never put in a national team from the editor, and the editor's leagues are the clubs' own. */
    public function test_the_editor_keeps_players_out_of_national_teams(): void
    {
        Carbon::setTestNow('2026-10-22 10:00:00');
        $this->template(full: true);
        $version = DB::table('master_clubs')->max('data_version');
        $nation = DB::table('master_clubs')->insertGetId(['name' => 'منتخب الاختبار', 'code' => 'TST', 'league_name' => 'المنتخبات', 'source' => 'nation',
            'data_version' => $version, 'strength_cp' => 6000, 'color_primary' => '#112233', 'color_secondary' => '#FFCC00',
            'created_at' => GameClock::now(), 'updated_at' => GameClock::now()]);
        $admin = User::factory()->create(['role' => 'admin']);
        $this->actingAs($admin)->withHeader('Referer', config('app.url'));

        $this->postJson('/api/v1/admin/data/players', ['name' => 'Karim Adel', 'position' => 'ST', 'line' => 'att', 'age' => 20, 'overall' => 66,
            'potential' => 78, 'value' => 900000, 'master_club_id' => $nation])->assertJsonValidationErrors('master_club_id');
        $this->assertNotContains('المنتخبات', array_column($this->getJson('/api/v1/admin/data/leagues')->assertOk()->json('leagues'), 'name'));
    }

    /** 3.4: a league article is a real one (it may be public since Sprint 76). */
    public function test_a_test_article_is_refused(): void
    {
        Carbon::setTestNow('2026-10-22 10:00:00');
        $this->template();
        $owner = User::factory()->create();
        $league = $this->makeLeague($owner);

        $this->actingAs($owner)->postJson("/api/v1/leagues/{$league['id']}/newspaper/articles", ['title' => 'test', 'body' => 'test test test test'])
            ->assertJsonValidationErrors(['title']);
    }
}
