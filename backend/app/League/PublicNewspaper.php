<?php

namespace App\League;

use App\Models\League;
use App\Support\GameClock;
use Illuminate\Support\Facades\DB;

/**
 * [Sprint 76 B1] The league's newspaper open to everyone, when its owner makes it so (leagues.newspaper_public, off
 * by default; the privacy policy says what shows). Visitors and search engines read the rounds' reports (results,
 * stories, team of the week, the round's player and coach) and the articles the owner published, by the names shown
 * in the game: no account id, no username, no match link, nothing of the tactics. A development league never shows.
 */
class PublicNewspaper
{
    /** The owner opens or closes it, at any time (the league's other settings lock at its start; this does not). */
    public static function set(League $league, bool $public): void
    {
        DB::table('leagues')->where('id', $league->id)->update(['newspaper_public' => $public,
            'newspaper_public_at' => $public ? ($league->newspaper_public_at ?? GameClock::now()) : null, 'updated_at' => GameClock::now()]);
    }

    /** The open newspapers, the most recently written first: each league's name, its game, and its last round. */
    public static function list(int $limit = 60): array
    {
        $leagues = DB::table('leagues')->where('newspaper_public', true)->where('is_dev', false)
            ->orderByDesc('updated_at')->limit($limit)->get(['id', 'name', 'template', 'team_count', 'newspaper_public_at']);

        return $leagues->map(function ($l) {
            $season = DB::table('seasons')->where('league_id', $l->id)->orderByDesc('number')->first(['id', 'number']);
            $round = $season ? (int) DB::table('fixtures')->where('season_id', $season->id)->where('competition', 'league')
                ->where('status', 'finished')->max('round') : 0;

            return ['id' => (int) $l->id, 'name' => $l->name, 'template' => $l->template, 'team_count' => (int) $l->team_count,
                'season' => $season ? (int) $season->number : 1, 'round' => $round,
                'articles' => DB::table('league_articles')->where('league_id', $l->id)->where('status', 'published')->count()];
        })->all();
    }

    /** One open newspaper (null when it is not open): the round's edition and the published articles, by name only. */
    public static function show(League $league, ?int $round = null): ?array
    {
        if (! $league->newspaper_public || $league->is_dev) {
            return null;
        }
        $edition = Newspaper::edition($league, $round);

        return [
            'league' => ['id' => $league->id, 'name' => $league->name, 'template' => $league->template, 'team_count' => (int) $league->team_count],
            'edition' => $edition === null ? null : self::open($edition),
            'articles' => array_map(fn ($a) => ['id' => $a['id'], 'title' => $a['title'], 'body' => $a['body'], 'author' => $a['author']['name'], 'at' => $a['at']],
                Newspaper::articles($league->id)),
        ];
    }

    /** The edition without what belongs to the members: the match links and the coaches' and players' ids. */
    public static function open(array $edition): array
    {
        $drop = function (array $row): array {
            unset($row['match_id'], $row['score'], $row['id']);

            return $row;
        };
        $edition['results'] = array_map($drop, collect($edition['results'])->all());
        $edition['best_matches'] = array_map($drop, $edition['best_matches'] ?? []);
        $edition['team'] = array_map($drop, $edition['team'] ?? []);
        if (! empty($edition['player'])) {
            $edition['player'] = $drop($edition['player']);
        }
        if (! empty($edition['coach'])) {
            unset($edition['coach']['score']);
            $edition['coach']['coach'] = ['name' => $edition['coach']['coach']['name'] ?? ''];
        }
        $edition['stories'] = array_map(fn ($s) => ['kind' => $s['kind'], 'title' => $s['title'], 'text' => $s['text'] ?? ''], $edition['stories'] ?? []);

        return $edition;
    }
}
