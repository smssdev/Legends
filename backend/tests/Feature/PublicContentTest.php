<?php

namespace Tests\Feature;

use App\Content\Articles;
use App\Content\PublicPages;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Tests\Feature\Concerns\MakesLeagues;
use Tests\Support\OpenApiContract;
use Tests\TestCase;

/**
 * [Sprint 76] The site's public reading (Google AdSense's «محتوى منخفض القيمة»): the articles, «من نحن» and «تواصل
 * معنا», the guide by section, and the league newspapers their owners opened, each written whole into the HTML for
 * the crawlers, and the newspaper closed unless its owner opens it.
 */
class PublicContentTest extends TestCase
{
    use MakesLeagues, RefreshDatabase;

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    public function test_every_article_is_whole_in_both_languages(): void
    {
        $all = Articles::raw();
        $this->assertGreaterThanOrEqual(18, count($all));
        $sections = ['start', 'club', 'squad', 'tactics', 'training', 'market', 'stadium', 'match', 'league'];
        foreach ($all as $slug => $a) {
            $this->assertMatchesRegularExpression('/^[a-z0-9-]{3,80}$/', $slug);
            $this->assertContains($a['topic'], $sections, $slug);
            $this->assertMatchesRegularExpression('/^\d{4}-\d{2}-\d{2}$/', $a['date']);
            foreach (['ar', 'en'] as $l) {
                $this->assertNotSame('', trim($a['title'][$l]), $slug);
                $this->assertNotSame('', trim($a['summary'][$l]), $slug);
                // An article worth reading (Arabic says the same in fewer words than English).
                $this->assertGreaterThanOrEqual($l === 'ar' ? 230 : 300, Articles::words($a, $l), "{$slug} ({$l})");
            }
            // Arabic in the Arabic, none in the English.
            $this->assertMatchesRegularExpression('/\p{Arabic}/u', implode(' ', $a['body']['ar']), $slug);
            $this->assertDoesNotMatchRegularExpression('/\p{Arabic}/u', implode(' ', $a['body']['en']), $slug);
            $this->assertSame(count($a['body']['ar']), count($a['body']['en']), "{$slug}: the two languages paragraph for paragraph");
        }
    }

    public function test_the_api_lists_and_reads_the_articles_and_the_two_pages(): void
    {
        $list = $this->getJson('/api/v1/articles')->assertOk()
            ->assertJsonStructure(['articles' => ['*' => ['slug', 'date', 'topic', 'title', 'summary', 'minutes']]])->json('articles');
        $slug = $list[0]['slug'];
        $this->getJson("/api/v1/articles/{$slug}")->assertOk()
            ->assertJsonStructure(['article' => ['slug', 'title', 'summary', 'body' => ['*' => ['type', 'text']], 'related' => ['*' => ['slug', 'title']]]])
            ->assertJsonCount(3, 'article.related');
        $this->assertSame([], OpenApiContract::check('get', '/articles/{slug}', 200, $this->getJson("/api/v1/articles/{$slug}")->json()));
        $this->getJson('/api/v1/articles/no-such-article')->assertNotFound();
        $en = $this->withHeader('Accept-Language', 'en')->getJson("/api/v1/articles/{$slug}")->assertOk()->json('article.title');
        $this->assertDoesNotMatchRegularExpression('/\p{Arabic}/u', $en);

        config(['game.support.whatsapp' => '201000000000', 'game.contact_email' => 'game@example.com']);
        $this->assertSame([], OpenApiContract::check('get', '/pages/{name}', 200, $this->getJson('/api/v1/pages/about')->assertOk()->assertJsonPath('page.name', 'about')->json()));
        $contact = $this->getJson('/api/v1/pages/contact')->assertOk()->json('page.channels');
        $this->assertSame(['email', 'whatsapp'], array_column($contact, 'kind'));
        $this->assertSame('https://wa.me/201000000000', $contact[1]['url']);
        $this->getJson('/api/v1/pages/admin')->assertNotFound();
    }

    public function test_the_reading_pages_are_whole_html_for_the_crawlers(): void
    {
        $slug = array_key_first(Articles::raw());
        $a = Articles::raw()[$slug];
        $html = $this->get("/articles/{$slug}")->assertOk()->assertHeader('Content-Type', 'text/html; charset=UTF-8')->getContent();
        $this->assertStringContainsString('<title>'.e($a['title']['ar']).' | Game Legend Manager</title>', $html);
        // Every paragraph of the article is in the page itself, not only after the app runs.
        foreach ($a['body']['ar'] as $line) {
            $this->assertStringContainsString(e(preg_replace('/^(## |- )/', '', $line)), $html);
        }
        $this->assertStringContainsString('"@type":"Article"', $html);
        $this->assertStringContainsString('<link rel="canonical" href="'.PublicPages::url("/articles/{$slug}", 'ar').'"', $html);

        $en = $this->get("/articles/{$slug}?lang=en")->assertOk()->getContent();
        $this->assertStringContainsString(e($a['title']['en']), $en);
        $this->assertStringContainsString('hreflang="ar"', $en);

        $this->get('/articles')->assertOk()->assertSee($a['title']['ar']);
        $this->get('/about')->assertOk()->assertSee('من نحن');
        $this->get('/contact')->assertOk()->assertSee('تواصل معنا');
        $this->get('/guide')->assertOk()->assertSee('طريقة اللعب')->assertSee('التكتيك')->assertSee('glm-ssr');
        $this->get('/guide/tactics')->assertOk()->assertSee('<h1>التكتيك</h1>', false)->assertSee('glm-ssr');
        $this->get('/news')->assertOk()->assertSee('noindex');
        $this->get('/guide/nothing')->assertNotFound()->assertSee('noindex');
        $this->get('/articles/no-such-article')->assertNotFound();

        $map = $this->get('/sitemap-content.xml')->assertOk()->getContent();
        $this->assertStringContainsString(PublicPages::url("/articles/{$slug}", 'ar'), $map);
        $this->assertStringContainsString(PublicPages::url('/guide/tactics', 'ar'), $map);
        $this->assertStringContainsString(PublicPages::url('/contact', 'en'), $map);
        $this->assertStringNotContainsString(PublicPages::url('/news', 'ar'), $map);
    }

    /** The built index.html carries the home page's words in #app (web/scripts/seo.mjs): the page's own replace them. */
    public function test_the_page_takes_the_place_of_the_builds_own_words(): void
    {
        $dir = sys_get_temp_dir().'/glm-public-'.uniqid();
        mkdir($dir);
        file_put_contents("{$dir}/index.html", '<!doctype html><html lang="ar" dir="rtl"><head><!-- seo: home --><title>Home</title><!-- /seo --></head>'
            .'<body><div id="app"><main class="seo-static"><h1>الصفحة الرئيسية</h1><p>وصف</p></main></div><script type="module" src="/a.js"></script></body></html>');
        $this->app->usePublicPath($dir);
        try {
            $html = $this->get('/about')->assertOk()->getContent();
            $this->assertStringNotContainsString('الصفحة الرئيسية', $html);
            $this->assertStringNotContainsString('<title>Home</title>', $html);
            $this->assertStringContainsString('<div id="app"><main class="seo-static seo-read"><h1>من نحن</h1>', $html);
            $this->assertStringContainsString('<script type="module" src="/a.js"></script>', $html);
        } finally {
            unlink("{$dir}/index.html");
            rmdir($dir);
        }
    }

    public function test_the_newspaper_is_public_only_by_its_owners_choice_and_without_ids(): void
    {
        Carbon::setTestNow('2026-10-22 10:00:00');
        $this->template();
        $owner = User::factory()->create(['name' => 'صاحب الدوري']);
        $league = $this->makeLeague($owner);
        $coach = $this->approvedCoach($owner, $league);
        $this->actingAs($coach)->postJson("/api/v1/leagues/{$league['id']}/clubs/{$this->botClub($league['id'])}/claim")->assertCreated();
        $season = DB::table('seasons')->where('league_id', $league['id'])->value('id');
        foreach (DB::table('fixtures')->where('season_id', $season)->where('competition', 'league')->where('round', 1)->where('is_bye', false)->get() as $f) {
            DB::table('fixtures')->where('id', $f->id)->update(['status' => 'finished', 'home_goals' => 4, 'away_goals' => 0]);
        }
        $url = "/api/v1/leagues/{$league['id']}/newspaper";

        // Closed by default: not listed, not readable, no page.
        $this->getJson('/api/v1/news')->assertOk()->assertJsonCount(0, 'newspapers');
        $this->getJson("/api/v1/news/{$league['id']}")->assertNotFound();
        $this->get("/news/{$league['id']}")->assertNotFound();

        // Only the owner opens it.
        $this->actingAs($coach)->putJson("{$url}/public", ['public' => true])->assertForbidden();
        $this->actingAs($owner)->getJson($url)->assertJsonPath('public', false);
        $this->putJson("{$url}/public", ['public' => true])->assertOk()->assertJsonPath('public', true);

        $this->app['auth']->forgetGuards();
        $list = $this->getJson('/api/v1/news')->assertOk()->assertJsonPath('newspapers.0.id', $league['id'])->json('newspapers.0');
        $this->assertSame(1, $list['round']);
        $paper = $this->getJson("/api/v1/news/{$league['id']}")->assertOk()
            ->assertJsonStructure(['league' => ['id', 'name'], 'edition' => ['round', 'results' => ['*' => ['home', 'away', 'home_goals', 'away_goals']], 'stories'], 'articles'])->json();
        $this->assertSame([], OpenApiContract::check('get', '/news/{league}', 200, $paper));
        $json = json_encode($paper);
        $this->assertStringNotContainsString('match_id', $json);
        $this->assertStringNotContainsString('"user_id"', $json);
        $this->assertStringNotContainsString('username', $json);
        foreach (['pressing', 'tempo', 'style', 'tactics'] as $secret) {
            $this->assertStringNotContainsString('"'.$secret.'"', $json);
        }
        $html = $this->get("/news/{$league['id']}")->assertOk()->getContent();
        $this->assertStringContainsString(e($paper['edition']['results'][0]['home']), $html);
        $this->assertStringContainsString(PublicPages::url("/news/{$league['id']}", 'ar'), $this->get('/sitemap-content.xml')->getContent());

        // Closed again: gone.
        $this->actingAs($owner)->putJson("{$url}/public", ['public' => false])->assertOk()->assertJsonPath('public', false);
        $this->app['auth']->forgetGuards();
        $this->getJson("/api/v1/news/{$league['id']}")->assertNotFound();
        $this->getJson('/api/v1/news')->assertJsonCount(0, 'newspapers');
    }
}
