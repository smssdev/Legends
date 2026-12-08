<?php

namespace App\League;

use App\Models\Club;

/**
 * [Sprint 80 B2, the simulation comparison section 12] One number for "am I ready for the next match", 0 to 100, from
 * five parts the board already knows: the eleven fit to play, their fitness, the tactics against the sheet (SheetTips'
 * warnings), a sheet of his own rather than the automatic one, and the training slots in use. Each part says how much
 * of its share it has, so the board can name what is missing. Nothing here changes a match.
 */
class Readiness
{
    public const PARTS = ['lineup' => 35, 'fitness' => 25, 'tactics' => 20, 'own' => 10, 'training' => 10];

    /** @return array{score: int, parts: list<array{key: string, score: int, max: int}>} */
    public static function of(Club $club, array $sheet, array $pending): array
    {
        $squad = collect(TeamSheet::squad($club))->keyBy('id')->all();
        $fit = 0;
        $fitness = [];
        foreach ($sheet['starters'] as $id) {
            $p = $id !== null ? ($squad[$id] ?? null) : null;
            if ($p !== null && ! $p['unavailable']) {
                $fit++;
                $fitness[] = (int) $p['fitness'];
            }
        }
        $avg = $fitness ? intdiv(array_sum($fitness), count($fitness)) : 0;
        $warnings = SheetTips::warnings(Tactics::of($club), $sheet, $squad, config('game.engine'));
        $max = self::PARTS;
        $got = [
            'lineup' => intdiv($max['lineup'] * min(11, $fit), 11),
            // Full from 90% on, nothing at 60% or under.
            'fitness' => intdiv($max['fitness'] * max(0, min(30, $avg - 60)), 30),
            'tactics' => max(0, $max['tactics'] - 5 * $warnings),
            'own' => empty($sheet['auto']) ? $max['own'] : 0,
            'training' => collect($pending)->contains('kind', 'training_empty') ? 0 : $max['training'],
        ];

        return ['score' => array_sum($got), 'parts' => array_map(fn ($k) => ['key' => $k, 'score' => $got[$k], 'max' => $max[$k]], array_keys($max))];
    }
}
