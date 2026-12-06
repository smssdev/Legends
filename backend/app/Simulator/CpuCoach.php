<?php

namespace App\Simulator;

use App\Engine\MatchEngine;

/**
 * Simple match-day rules for a team the computer manages (docs/ENGINE.md 7):
 * tired players come off from minute 60, a trailing team pushes from 70 and
 * a leading team protects the lead from 80 (75, the last window, in a match with windows). Its decisions are
 * ordinary orders.
 *
 * [Sprint 80 B4, the simulation comparison section 13] And it reads the match as a coach watching would: the shape
 * the other side defends in, from what it shows (its presses won and its counters, never its hidden tactics), and the
 * plan the engine's own table says beats that shape (engine.matchup_bp, the tactics book's rule); it steps back after
 * conceding counters, and a two-goal lead late on saves its legs.
 */
class CpuCoach
{
    public static function orders(array $state, string $side): array
    {
        $team = $state['teams'][$side];
        $other = $side === 'home' ? 'away' : 'home';
        $minute = $state['out']['minute'][0] ?? 0;
        $diff = $state['score'][$side] - $state['score'][$other];
        $orders = [];

        // [X42] With windows it changes only in them (MatchOrders), so it rests every tired player there at once;
        // without, one now and then.
        $windows = CoachWindows::used($state);
        if ($minute >= 60 && $team['subs_used'] < $team['subs_max'] && ($windows || $state['tick'] % 4 === 0)) {
            $tired = array_filter($team['players'], fn ($p) => $p['on'] && $p['slot_line'] !== 'gk' && $p['fit'] < 6500);
            usort($tired, fn ($a, $b) => $a['fit'] <=> $b['fit']);
            $left = $windows ? $team['subs_max'] - $team['subs_used'] : 1;
            $used = [];
            foreach (array_slice($tired, 0, $left) as $out) {
                $sub = null;
                foreach ($team['players'] as $p) {
                    if (! $p['on'] && $p['out'] === '' && $p['slot'] === null && $p['line'] !== 'gk' && ! in_array($p['id'], $used, true)) {
                        $score = $p['a']['ovr'] + ($p['line'] === $out['slot_line'] ? 20 : 0);
                        if ($sub === null || $score > $sub[0]) {
                            $sub = [$score, $p['id']];
                        }
                    }
                }
                if ($sub) {
                    $used[] = $sub[1];
                    $orders[] = ['type' => 'sub', 'team' => $side, 'out' => $out['id'], 'in' => $sub[1]];
                }
            }
        }

        $t = $team['tactics'];
        $change = [];
        if ($minute >= 70 && $diff < 0 && $t['style'] < 75) {
            $change = ['style' => 80, 'tempo' => 70];
        } elseif ($minute >= ($windows ? 75 : 80) && $diff > 0 && $t['style'] > 35) {
            $change = ['style' => 30, 'tempo' => 35];
            if ($diff >= 2 && $t['pressing'] > 40) {
                $change['pressing'] = 40;
            }
        } elseif ($minute >= 30 && ($windows || $state['tick'] % 10 === 0)) {
            $change = self::reading($state, $side, $other, $diff);
        }
        if ($change) {
            $orders[] = ['type' => 'tactics', 'team' => $side, 'tactics' => $change];
        }

        return $orders;
    }

    /** Plans as the tactics name them, keyed to the engine table's names (as App\League\TacticsBook). */
    private const PLAN_KEYS = ['counter' => 'counter', 'long' => 'long_balls', 'passing' => 'passing', 'wings' => 'wings', 'shots' => 'long_shots'];

    /** Pressing and style that put a side in each shape (MatchEngine::shape: high, mid, low), never far apart. */
    private const SHAPE_TACTICS = [['pressing' => 75, 'style' => 60], ['pressing' => 50, 'style' => 50], ['pressing' => 30, 'style' => 40]];

    /**
     * [Sprint 80 B4] From minute 30: the other side's attack plan is public (Tactics::PUBLIC); when it beats the shape
     * this side defends in, it takes the shape that stops it best (the engine's matchup_bp, as the tactics book reads
     * it). And it steps back after conceding counters while not behind. Only what differs from now, so no order twice.
     */
    private static function reading(array $state, string $side, string $other, int $diff): array
    {
        $t = $state['teams'][$side]['tactics'];
        $row = $state['cfg']['engine']['matchup_bp'][self::PLAN_KEYS[$state['teams'][$other]['tactics']['plan']] ?? ''] ?? null;
        $change = [];
        $now = MatchEngine::shape($t);
        if ($row !== null && (int) $row[$now] > 0) {
            $stop = $now;
            foreach ([0, 1, 2] as $shape) {
                $stop = (int) $row[$shape] < (int) $row[$stop] ? $shape : $stop;
            }
            if ($stop !== $now) {
                $change = self::SHAPE_TACTICS[$stop];
            }
        }
        if (! $change && $diff >= 0 && $state['teams'][$other]['stats']['counters'] >= 3 && $t['style'] > 60) {
            $change = ['style' => 55];
        }

        return array_diff_assoc($change, $t);
    }
}
