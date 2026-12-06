<?php

namespace Tests\Unit;

use App\Engine\Formations;
use App\Engine\MatchEngine;
use App\Engine\MatchSetup;
use App\Engine\SeededRandom;
use App\Simulator\CoachWindows;
use App\Simulator\CpuCoach;
use App\Simulator\MomentClock;
use App\Simulator\Runner;
use Tests\TestCase;

class MatchEngineTest extends TestCase
{
    private function squad(int $base, int $ovr): array
    {
        $positions = ['GK', 'GK', 'RB', 'CB', 'CB', 'LB', 'CB', 'CDM', 'CM', 'CM', 'CAM', 'RM', 'LM', 'RW', 'LW', 'ST', 'ST', 'CM'];
        $lines = ['GK' => 'gk', 'RB' => 'def', 'CB' => 'def', 'LB' => 'def', 'CDM' => 'mid', 'CM' => 'mid', 'CAM' => 'mid',
            'RM' => 'mid', 'LM' => 'mid', 'RW' => 'att', 'LW' => 'att', 'ST' => 'att'];

        return array_map(fn ($pos, $i) => [
            'id' => $base + $i, 'name' => "P$i", 'position' => $pos, 'line' => $lines[$pos], 'age' => 20 + $i,
            'overall' => $ovr - intdiv($i, 3), 'pac' => 70, 'sho' => 65, 'pas' => 70, 'dri' => 70, 'def' => 65, 'phy' => 70,
            'gk_diving' => 75, 'gk_handling' => 75, 'gk_positioning' => 75, 'gk_reflexes' => 75,
            'penalties' => 70, 'free_kick' => 65, 'crossing' => 65, 'heading' => 65, 'stamina' => 75, 'aggression' => 60,
        ], $positions, array_keys($positions));
    }

    private function state(int $seed): array
    {
        $cfg = config('game');
        $club = fn ($id) => ['id' => $id, 'name' => "C$id", 'code' => 'C'.$id, 'primary' => '#000000', 'secondary' => '#FFFFFF', 'strength' => 8000];

        return MatchSetup::build(
            ['club' => $club(1), 'squad' => $this->squad(100, 82)],
            ['club' => $club(2), 'squad' => $this->squad(200, 80)],
            ['seed' => $seed],
            ['match' => $cfg['match'], 'engine' => $cfg['engine']],
        );
    }

    public function test_same_seed_gives_the_same_match(): void
    {
        [$a, $ticksA] = Runner::toEnd($this->state(42));
        [$b, $ticksB] = Runner::toEnd($this->state(42));

        $this->assertSame($ticksA, $ticksB);
        $this->assertSame($a['score'], $b['score']);
        $this->assertTrue($a['finished']);
        $this->assertGreaterThanOrEqual(93, count($ticksA));
    }

    /**
     * [Sprint 49] Engine 16 fights for the ball by zone; a match made before (its snapshot without the zone settings)
     * plays as it did, so its replay does not change.
     */
    public function test_the_ball_is_fought_for_by_zone_and_an_older_match_keeps_its_way(): void
    {
        [$now] = Runner::toEnd($this->state(7));
        $this->assertContains($now['zone'] ?? null, ['left', 'centre', 'right']);

        $old = $this->state(7);
        foreach (['zone_scale_cp', 'zone_weights', 'goal_logit', 'injury_tired_bp', 'plan_fit', 'captain_deficit_bp', 'set_piece_guide', 'corner_guide'] as $key) {
            unset($old['cfg']['engine'][$key]);
        }
        [$a, $ticksA] = Runner::toEnd($old);
        [$b, $ticksB] = Runner::toEnd($old);
        $this->assertArrayNotHasKey('zone', $a);
        $this->assertSame($ticksA, $ticksB);
        $this->assertSame($a['score'], $b['score']);
    }

    public function test_a_substitution_applies_at_the_next_minute_and_counts(): void
    {
        $state = Runner::tick($this->state(7));
        $team = $state['teams']['home'];
        $out = $team['players'][5]['id'];
        $in = $team['players'][12]['id'];

        $state = Runner::tick($state, [['type' => 'sub', 'team' => 'home', 'out' => $out, 'in' => $in]]);
        $players = array_column($state['teams']['home']['players'], null, 'id');

        $this->assertFalse($players[$out]['on']);
        $this->assertTrue($players[$in]['on']);
        $this->assertSame(1, $state['teams']['home']['subs_used']);
        $this->assertSame([], $state['out']['rejected']);
    }

    public function test_invalid_orders_are_rejected_and_change_nothing(): void
    {
        $state = Runner::tick($this->state(7), [
            ['type' => 'tactics', 'team' => 'home', 'tactics' => ['pressing' => 150]],
            ['type' => 'formation', 'team' => 'away', 'formation' => '2-2-6'],
        ]);

        $this->assertCount(2, $state['out']['rejected']);
        $this->assertSame(50, $state['teams']['home']['tactics']['pressing']);
    }

    public function test_cup_draws_are_decided(): void
    {
        foreach (range(1, 30) as $seed) {
            $s = $this->state($seed);
            $s['competition'] = 'cup';
            [$end] = Runner::toEnd($s);
            $h = $end['score']['home'] + ($end['shootout']['home'] ?? 0);
            $a = $end['score']['away'] + ($end['shootout']['away'] ?? 0);
            $this->assertNotSame($h, $a, "seed $seed");
        }
    }

    /** [X99] A shootout ends the moment one side cannot be caught, even between a pair of kicks, and not a kick later. */
    public function test_a_shootout_ends_the_moment_it_is_decided(): void
    {
        $seen = 0;
        foreach (range(1, 120) as $seed) {
            $s = $this->state($seed);
            $s['competition'] = 'cup';
            [, $ticks] = Runner::toEnd($s);
            $kicks = null;
            foreach ($ticks as $out) {
                foreach ($out['events'] as $e) {
                    $kicks = $e['type'] === 'shootout' ? $e['kicks'] : $kicks;
                }
            }
            if ($kicks === null) {
                continue;
            }
            $seen++;
            $score = ['home' => 0, 'away' => 0];
            $taken = ['home' => 0, 'away' => 0];
            foreach ($kicks as $i => $k) {
                $this->assertSame($i % 2 === 0 ? 'home' : 'away', $k['team'], "seed $seed: home kicks first, then in turn");
                $score[$k['team']] += $k['scored'] ? 1 : 0;
                $taken[$k['team']]++;
                $decided = max($taken) <= 5
                    ? $score['away'] > $score['home'] + 5 - $taken['home'] || $score['home'] > $score['away'] + 5 - $taken['away']
                    : $taken['home'] === $taken['away'] && $score['home'] !== $score['away'];
                $decided = $decided || ($taken['home'] === 5 && $taken['away'] === 5 && $score['home'] !== $score['away']);
                $this->assertSame($i === count($kicks) - 1, $decided, "seed $seed: kick $i");
            }
        }
        $this->assertGreaterThan(0, $seen, 'some draws went to penalties');
    }

    /** [X99] An injured outfield player is replaced by an outfield player; the bench keeper stays for the goal. */
    public function test_an_injured_outfield_player_is_not_replaced_by_the_bench_keeper(): void
    {
        $state = $this->state(3);
        $players = &$state['teams']['home']['players'];
        $bench = array_keys(array_filter($players, fn ($p) => ! $p['on']));
        $keeper = null;
        foreach ($bench as $j) {
            if ($players[$j]['line'] === 'gk') {
                $keeper = $j;
                $players[$j]['a']['ovr'] = 99; // the best on the bench by far
            }
        }
        $this->assertNotNull($keeper);
        $striker = array_key_first(array_filter($players, fn ($p) => $p['on'] && $p['slot_line'] === 'att'));
        unset($players);
        $state['teams']['home']['pending_injury'] = $state['teams']['home']['players'][$striker]['id'];
        $state['teams']['home']['players'][$striker]['on'] = false;
        $state['teams']['home']['players'][$striker]['out'] = 'injury';
        $state['teams']['home']['missing']++;
        $state = Runner::tick($state);
        $team = $state['teams']['home'];
        $this->assertFalse($team['players'][$keeper]['on'], 'the bench keeper stays on the bench');
        $in = array_values(array_filter($team['players'], fn ($p) => $p['on'] && $p['slot'] === $state['teams']['home']['players'][$striker]['slot']));
        $this->assertCount(1, $in);
        $this->assertNotSame('gk', $in[0]['line']);
    }

    /** [Sprint 43 B2] Now and then the finisher's own foul takes the goal away after the VAR: the attackers' foul. */
    public function test_the_attackers_own_foul_takes_a_goal_away_now_and_then(): void
    {
        $seen = 0;
        foreach (range(1, 60) as $seed) {
            [, $ticks] = Runner::toEnd($this->state($seed));
            foreach ($ticks as $out) {
                if (MomentClock::varReason($out['events']) === 'foul') {
                    $seen++;
                    $foul = array_values(array_filter($out['events'], fn ($e) => $e['type'] === 'foul' && ($e['attacking'] ?? false)));
                    $attack = array_values(array_filter($out['events'], fn ($e) => $e['type'] === 'attack'));
                    $this->assertNotEmpty($foul);
                    $this->assertSame($attack[0]['team'], $foul[0]['team'], 'the foul is the attackers\'');
                }
            }
        }
        $this->assertGreaterThan(5, $seen);
        $this->assertLessThan(40, $seen);
    }

    /** [Sprint 48 B2] Two men down, the shootout is still even: the side with more leaves its extra takers out. */
    public function test_a_shootout_is_taken_from_equal_numbers(): void
    {
        $seen = 0;
        foreach (range(1, 60) as $seed) {
            $s = $this->state($seed);
            $s['competition'] = 'cup';
            foreach ([0, 1] as $n) {
                $i = array_key_first(array_filter($s['teams']['home']['players'], fn ($p) => $p['on'] && $p['slot_line'] === 'def'));
                $s['teams']['home']['players'][$i]['on'] = false;
                $s['teams']['home']['players'][$i]['out'] = 'red';
                $s['teams']['home']['missing']++;
            }
            $s['period'] = 5;
            $out = Runner::tick($s)['out'];
            $kicks = array_values(array_filter($out['events'], fn ($e) => $e['type'] === 'shootout'))[0]['kicks'];
            $by = ['home' => [], 'away' => []];
            foreach ($kicks as $k) {
                $by[$k['team']][] = $k['taker'];
            }
            $this->assertLessThanOrEqual(9, count(array_unique($by['away'])), "seed $seed: the away side kicks from nine, as the home side");
            if (count($by['away']) > 9) {
                $seen++;
                $this->assertSame($by['away'][0], $by['away'][9], "seed $seed: the tenth kick goes back to the first taker");
            }
        }
    }

    /** [Sprint 48 B4] Under seven players on the pitch the match ends: 3-0 to the other side. */
    public function test_a_match_ends_when_a_side_is_under_seven(): void
    {
        $s = Runner::tick($this->state(11));
        $off = array_slice(array_keys(array_filter($s['teams']['away']['players'], fn ($p) => $p['on'] && $p['slot_line'] !== 'gk')), 0, 5);
        foreach ($off as $i) {
            $s['teams']['away']['players'][$i]['on'] = false;
            $s['teams']['away']['players'][$i]['out'] = 'red';
            $s['teams']['away']['missing']++;
        }
        $s = Runner::tick($s);
        $this->assertTrue($s['finished']);
        $this->assertSame(['home' => 3, 'away' => 0], $s['score']);
        $this->assertContains('abandoned', array_column($s['out']['events'], 'type'));
    }

    /** [Sprint 48 B4] Seven is enough: the match goes on. */
    public function test_a_side_of_seven_plays_on(): void
    {
        $s = Runner::tick($this->state(11));
        $off = array_slice(array_keys(array_filter($s['teams']['away']['players'], fn ($p) => $p['on'] && $p['slot_line'] !== 'gk')), 0, 4);
        foreach ($off as $i) {
            $s['teams']['away']['players'][$i]['on'] = false;
            $s['teams']['away']['players'][$i]['out'] = 'red';
            $s['teams']['away']['missing']++;
        }
        $this->assertFalse(Runner::tick($s)['finished']);
    }

    /** [engine 17, exits_fix] A sub after a formation change gave the leaving player's place to another takes the place left free. */
    public function test_a_sub_takes_the_place_left_free(): void
    {
        $s = Runner::tick($this->state(7));
        $players = &$s['teams']['home']['players'];
        $on = array_keys(array_filter($players, fn ($p) => $p['on'] && $p['slot_line'] !== 'gk'));
        [$a, $b] = [$on[0], $on[1]];
        $free = $players[$b]['slot'];
        $players[$b]['slot'] = $players[$a]['slot']; // two on one place: the shape changed under them
        $in = array_key_first(array_filter($players, fn ($p) => ! $p['on'] && $p['out'] === '' && $p['line'] !== 'gk'));
        $out = $players[$a]['id'];
        $inId = $players[$in]['id'];
        unset($players);

        $next = Runner::tick($s, [['type' => 'sub', 'team' => 'home', 'out' => $out, 'in' => $inId]]);
        $after = array_column($next['teams']['home']['players'], null, 'id');
        $this->assertSame($free, $after[$inId]['slot']);

        // An older match (no exits_fix) plays as it did: the leaving player's place.
        unset($s['cfg']['engine']['exits_fix']);
        $old = array_column(Runner::tick($s, [['type' => 'sub', 'team' => 'home', 'out' => $out, 'in' => $inId]])['teams']['home']['players'], null, 'id');
        $this->assertSame($after[$out]['slot'], $old[$inId]['slot']);
    }

    /** [engine 17, exits_fix] The keeper sent off: the best keeper left on the pitch counts in goal. */
    public function test_a_keeper_sent_off_leaves_one_in_goal(): void
    {
        $s = $this->state(5);
        $keeper = array_key_first(array_filter($s['teams']['home']['players'], fn ($p) => $p['on'] && $p['slot_line'] === 'gk'));
        $engine = (new \ReflectionClass(MatchEngine::class))->newInstanceWithoutConstructor();
        $ref = new \ReflectionClass($engine);
        foreach (['s' => $s, 'rng' => SeededRandom::forTick(5, 1), 'cfg' => $s['cfg']['match'], 'eng' => $s['cfg']['engine']] as $k => $v) {
            $ref->getProperty($k)->setValue($engine, $v);
        }
        $ref->getMethod('card')->invoke($engine, 'home', $s['teams']['home']['players'][$keeper]['id'], 'red');
        $team = $ref->getProperty('s')->getValue($engine)['teams']['home'];
        $inGoal = array_filter($team['players'], fn ($p) => $p['on'] && $p['slot_line'] === 'gk');
        $this->assertCount(1, $inGoal);
        $this->assertFalse($team['players'][$keeper]['on']);
    }

    /** [Sprint 80, audit engine 7] A sheet with empty places (fewer than eleven fit at the lock) plays short, not crashes. */
    public function test_a_sheet_with_empty_places_plays_short(): void
    {
        $cfg = config('game');
        $club = fn ($id) => ['id' => $id, 'name' => "C$id", 'code' => 'C'.$id, 'primary' => '#000000', 'secondary' => '#FFFFFF', 'strength' => 8000];
        $squad = $this->squad(100, 82);
        $sheet = ['club' => $club(1), 'squad' => $squad, 'formation' => '4-4-2', 'slots' => Formations::slots('4-4-2'),
            'starters' => [100, 102, 103, 104, 105, null, null, null, null, null, null], 'bench' => [null]];
        $s = MatchSetup::build($sheet, ['club' => $club(2), 'squad' => $this->squad(200, 80)], ['seed' => 9],
            ['match' => $cfg['match'], 'engine' => $cfg['engine']]);
        $this->assertSame(6, $s['teams']['home']['missing']);
        $this->assertCount(5, $s['teams']['home']['players']);
        $s = Runner::tick($s);
        $this->assertTrue($s['finished']);
        $this->assertSame(['home' => 0, 'away' => 3], $s['score']);
    }

    /** [Sprint 80 B3] The simulator plays the league's 24 formations too; the auto-pick still weighs its six. */
    public function test_the_simulator_plays_the_24_formations(): void
    {
        $this->assertCount(6, Formations::names());
        $this->assertGreaterThanOrEqual(24, count(Formations::all()));
        $cfg = config('game');
        $club = fn ($id) => ['id' => $id, 'name' => "C$id", 'code' => 'C'.$id, 'primary' => '#000000', 'secondary' => '#FFFFFF', 'strength' => 8000];
        $s = MatchSetup::build(['club' => $club(1), 'squad' => $this->squad(100, 82), 'formation' => '3-4-3A'],
            ['club' => $club(2), 'squad' => $this->squad(200, 80)], ['seed' => 4], ['match' => $cfg['match'], 'engine' => $cfg['engine']]);
        $this->assertSame('3-4-3A', $s['teams']['home']['formation']);
        $this->assertSame(3, count(array_filter($s['teams']['home']['players'], fn ($p) => $p['on'] && $p['slot_line'] === 'def')));
        $s = Runner::tick($s, [['type' => 'formation', 'team' => 'home', 'formation' => '5-4-1A']]);
        $this->assertSame([], $s['out']['rejected']);
        $this->assertSame(5, count(array_filter($s['teams']['home']['players'], fn ($p) => $p['on'] && $p['slot_line'] === 'def')));
        [$end] = Runner::toEnd($s);
        $this->assertTrue($end['finished']);
    }

    /** [Sprint 80 B4] The CPU coach reads the other side's public plan and takes the shape the engine's table says stops it. */
    public function test_the_cpu_coach_answers_the_public_plan_with_the_shape_that_stops_it(): void
    {
        $s = $this->state(3);
        $s['tick'] = 30;
        $s['out'] = ['minute' => [30, 0], 'events' => []];
        $s['teams']['away']['tactics']['plan'] = 'counter';
        $s['teams']['home']['tactics'] = ['pressing' => 80, 'style' => 60] + $s['teams']['home']['tactics'];
        $windows = CoachWindows::used($s);
        $orders = CpuCoach::orders($s, 'home');
        $this->assertSame([['type' => 'tactics', 'team' => 'home', 'tactics' => ['pressing' => 30, 'style' => 40]]], $orders, $windows ? 'windows' : 'no windows');
        $this->assertSame(2, MatchEngine::shape(array_merge($s['teams']['home']['tactics'], $orders[0]['tactics'])));

        // Already in the shape that stops it: nothing.
        $s['teams']['home']['tactics'] = ['pressing' => 30, 'style' => 40] + $s['teams']['home']['tactics'];
        $this->assertSame([], CpuCoach::orders($s, 'home'));
    }
}
