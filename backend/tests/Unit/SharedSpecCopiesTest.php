<?php

namespace Tests\Unit;

use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

/**
 * [Restructure, 2026-12-06] The repository is three folders (backend, website, app), each built on its own, so the files
 * they share are copies: the server's own is the source, website/spec and app/spec carry its copy. This test, run in the
 * repository (where the folders sit side by side), fails the moment a copy falls behind its source, and names the copy
 * to write again. In the server's image (no app/ beside it) the app's copies are skipped.
 */
class SharedSpecCopiesTest extends TestCase
{
    private static function root(): string
    {
        return dirname(__DIR__, 3);
    }

    /** [source in backend/, copy elsewhere] pairs. */
    public static function copies(): array
    {
        return [
            'openapi (website)' => ['backend/docs/api/openapi.yaml', 'website/spec/openapi.yaml'],
            'openapi (app)' => ['backend/docs/api/openapi.yaml', 'app/spec/openapi.yaml'],
            'frame golden (website)' => ['backend/docs/api/frame-golden.json', 'website/spec/frame-golden.json'],
            'frame golden (app)' => ['backend/docs/api/frame-golden.json', 'app/spec/frame-golden.json'],
            'director golden' => ['website/spec/director-golden.json', 'backend/docs/api/director-golden.json'],
            'recorded match' => ['backend/docs/api/samples/liverpool-arsenal-48213.json', 'website/spec/samples/liverpool-arsenal-48213.json'],
            'scenes (sim:golden --write)' => ['backend/docs/api/samples/scenes.json', 'website/spec/samples/scenes.json'],
            'commentary lines' => ['backend/resources/commentary/voice.json', 'website/spec/voice.json'],
            'names: leagues' => ['backend/data/names/leagues.csv', 'website/spec/names/leagues.csv'],
            'names: nations' => ['backend/data/names/nations.csv', 'website/spec/names/nations.csv'],
            'names: clubs' => ['backend/data/names/clubs_manual.csv', 'website/spec/names/clubs_manual.csv'],
            'app routes (WebRouterTest)' => ['website/public/app-routes.json', 'backend/tests/Fixtures/app-routes.json'],
            'tokens (app)' => ['website/spec/tokens.json', 'app/spec/tokens.json'],
            'nav (app)' => ['website/spec/nav.json', 'app/spec/nav.json'],
        ];
    }

    #[DataProvider('copies')]
    public function test_each_copy_matches_its_source(string $source, string $copy): void
    {
        $root = self::root();
        if (! is_file("$root/$source") || ! is_dir(dirname("$root/$copy"))) {
            $this->markTestSkipped("$source or the folder of $copy is not here");
        }
        $this->assertFileExists("$root/$copy");
        $this->assertSame(
            str_replace("\r\n", "\n", (string) file_get_contents("$root/$source")),
            str_replace("\r\n", "\n", (string) file_get_contents("$root/$copy")),
            "$copy is behind $source: copy it again (cp $source $copy)."
        );
    }

    /**
     * The words of the minute's story (App\Simulator\MomentStory) that the website translates (scripts/i18n.mjs reads
     * them from website/spec/story-words.json): the same words, or a new one ships without its English.
     */
    public function test_the_story_words_are_the_servers(): void
    {
        $root = self::root();
        $file = "$root/website/spec/story-words.json";
        if (! is_file($file)) {
            $this->markTestSkipped('no website beside the backend');
        }
        $code = (string) file_get_contents("$root/backend/app/Simulator/MomentStory.php");
        preg_match_all("/'((?:[^'\\\\\\n]|\\\\.)*)'/u", substr($code, (int) strpos($code, 'final class')), $m);
        $words = array_values(array_unique(array_filter(
            array_map(fn ($s) => str_replace(["\\'", '\\\\'], ["'", '\\'], $s), $m[1]),
            fn ($s) => preg_match('/[\x{0600}-\x{06FF}]/u', $s) === 1,
        )));
        $listed = json_decode((string) file_get_contents($file), true);
        sort($words);
        sort($listed);
        $this->assertSame($words, $listed, 'website/spec/story-words.json is behind App\Simulator\MomentStory: write the words again.');
    }

    /** Every club logo the server names (backend/data/names/club_logos.csv) is a file the website serves. */
    public function test_every_named_logo_is_on_the_website(): void
    {
        $root = self::root();
        if (! is_dir("$root/website/public/logos")) {
            $this->markTestSkipped('no website beside the backend');
        }
        $rows = array_map('str_getcsv', array_slice(file("$root/backend/data/names/club_logos.csv", FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES), 1));
        $missing = array_values(array_filter(array_map(fn ($r) => $r[4] ?? '', $rows), fn ($img) => $img !== '' && ! is_file("$root/website/public/logos/$img")));
        $this->assertSame([], array_slice($missing, 0, 10), count($missing).' logo(s) named but not in website/public/logos');
    }
}
