<?php

namespace App\League;

/**
 * The 24 formations a coach picks from [PLAN 2.15; Sprint 80 T1: as the owner's reference sheet], plus up to 3 of
 * the club's own (custom). Same frame as App\Engine\Formations: x is the depth in decimetres towards the
 * opponent's goal (1050), y across the pitch (0 is the far touchline, so right-sided roles sit near 680),
 * and each slot's role gives its line. The engine reads a lineup's slots from here from Sprint 18 on; its
 * own six templates (the simulator's) stay as they are, so no recorded match changes.
 */
class FormationBook
{
    /** Columns across the pitch, right to left, and the depth of each row of a custom formation. */
    public const COLUMNS = [1 => 610, 2 => 470, 3 => 340, 4 => 210, 5 => 70];

    public const ROWS = ['def' => 260, 'dm' => 400, 'am' => 530, 'att' => 650];

    /**
     * The depth band of each line [X5]: a coach drags a player anywhere across the pitch, but only as deep or as high
     * as his line goes (a striker never drops into midfield). Across: from touchline to touchline.
     */
    public const BANDS = ['def' => [180, 350], 'mid' => [360, 580], 'att' => [590, 720]];

    public const ACROSS = [30, 650];

    /** Nearer a touchline than this is a wide role (RB, RM, RW and their left side). */
    public const WIDE = 140;

    /** Players in each line of a custom formation (the goalkeeper apart) [PLAN 2.15]. */
    public const LIMITS = ['def' => [3, 6], 'mid' => [2, 6], 'att' => [1, 5]];

    private const LINE = [
        'GK' => 'gk', 'RB' => 'def', 'LB' => 'def', 'CB' => 'def', 'RWB' => 'def', 'LWB' => 'def',
        'CDM' => 'mid', 'CM' => 'mid', 'CAM' => 'mid', 'RM' => 'mid', 'LM' => 'mid',
        'RW' => 'att', 'LW' => 'att', 'ST' => 'att',
    ];

    /**
     * [role, x, y], goalkeeper first, then the lines from the back, each right to left.
     * [Sprint 80 T1, the owner's request 2026-12-06] The 24 and their places as the owner's reference sheet (sprints/updates/
     * صور الخطط: positions only, no art). A match already locked keeps its own slots (match_lineups.slots); the names
     * that left the book lead to their nearest (RENAMED), so a saved lineup stays.
     */
    private const BOOK = [
        '4-4-2A' => [['RB', 300, 580], ['CB', 260, 420], ['CB', 260, 260], ['LB', 300, 100], ['RM', 480, 580], ['CM', 450, 420], ['CM', 450, 260], ['LM', 480, 100], ['ST', 660, 460], ['ST', 660, 220]],
        '4-4-2B' => [['RB', 300, 580], ['CB', 260, 420], ['CB', 260, 260], ['LB', 300, 100], ['CM', 460, 500], ['CAM', 540, 340], ['CDM', 410, 340], ['CM', 460, 180], ['ST', 660, 460], ['ST', 660, 220]],
        '4-2-3-1' => [['RB', 300, 580], ['CB', 260, 420], ['CB', 260, 260], ['LB', 300, 100], ['CM', 450, 420], ['CM', 450, 260], ['RM', 490, 620], ['CAM', 540, 340], ['LM', 490, 60], ['ST', 670, 340]],
        '4-3-3A' => [['RB', 300, 580], ['CB', 260, 420], ['CB', 260, 260], ['LB', 300, 100], ['CM', 450, 500], ['CAM', 540, 340], ['CM', 450, 180], ['RW', 640, 500], ['ST', 670, 340], ['LW', 640, 180]],
        '4-3-3B' => [['RB', 300, 580], ['CB', 260, 420], ['CB', 260, 260], ['LB', 300, 100], ['CM', 460, 500], ['CDM', 410, 340], ['CM', 460, 180], ['RW', 640, 500], ['ST', 670, 340], ['LW', 640, 180]],
        '4-5-1' => [['RB', 300, 580], ['CB', 260, 420], ['CB', 260, 260], ['LB', 300, 100], ['RM', 470, 620], ['CM', 480, 500], ['CDM', 420, 340], ['CM', 480, 180], ['LM', 470, 60], ['ST', 660, 340]],
        '4-2-4A' => [['RB', 300, 580], ['CB', 260, 420], ['CB', 260, 260], ['LB', 300, 100], ['CM', 450, 480], ['CM', 450, 200], ['RW', 640, 580], ['ST', 670, 420], ['ST', 670, 260], ['LW', 640, 100]],
        '4-2-4B' => [['RB', 300, 580], ['CB', 260, 420], ['CB', 260, 260], ['LB', 300, 100], ['CDM', 440, 480], ['CDM', 440, 200], ['RW', 650, 500], ['ST', 600, 340], ['ST', 670, 340], ['LW', 650, 180]],
        '3-5-2' => [['CB', 280, 540], ['CB', 260, 340], ['CB', 280, 140], ['RM', 490, 620], ['CDM', 440, 500], ['CM', 490, 340], ['CDM', 440, 180], ['LM', 490, 60], ['ST', 660, 460], ['ST', 660, 220]],
        '3-4-3A' => [['CB', 280, 540], ['CB', 260, 340], ['CB', 280, 140], ['RM', 480, 580], ['CM', 450, 420], ['CM', 450, 260], ['LM', 480, 100], ['RW', 660, 500], ['ST', 650, 340], ['LW', 660, 180]],
        '3-4-3B' => [['CB', 280, 540], ['CB', 260, 340], ['CB', 280, 140], ['CM', 460, 540], ['CAM', 540, 340], ['CDM', 420, 340], ['CM', 460, 140], ['RW', 650, 500], ['ST', 670, 340], ['LW', 650, 180]],
        '3-3-4A' => [['CB', 280, 540], ['CB', 260, 340], ['CB', 280, 140], ['CM', 460, 500], ['CM', 420, 340], ['CM', 460, 180], ['RW', 640, 580], ['ST', 670, 420], ['ST', 670, 260], ['LW', 640, 100]],
        '3-3-4B' => [['CB', 280, 540], ['CB', 260, 340], ['CB', 280, 140], ['CM', 460, 500], ['CDM', 420, 340], ['CM', 460, 180], ['RW', 660, 500], ['ST', 600, 340], ['ST', 670, 340], ['LW', 660, 180]],
        '3-3-2-2' => [['CB', 280, 540], ['CB', 260, 340], ['CB', 280, 140], ['RM', 470, 620], ['CAM', 540, 500], ['CDM', 430, 340], ['CAM', 540, 180], ['LM', 470, 60], ['ST', 660, 460], ['ST', 660, 220]],
        '3-2-5' => [['CB', 280, 540], ['CB', 260, 340], ['CB', 280, 140], ['CDM', 430, 480], ['CDM', 430, 200], ['RW', 670, 630], ['ST', 630, 500], ['ST', 670, 340], ['ST', 630, 180], ['LW', 670, 50]],
        '3-2-3-2' => [['CB', 280, 540], ['CB', 260, 340], ['CB', 280, 140], ['CDM', 440, 480], ['CDM', 440, 200], ['RW', 620, 630], ['ST', 670, 500], ['ST', 610, 340], ['ST', 670, 180], ['LW', 620, 50]],
        '5-3-2' => [['RB', 310, 620], ['CB', 270, 500], ['CB', 250, 340], ['CB', 270, 180], ['LB', 310, 60], ['CM', 460, 500], ['CAM', 540, 340], ['CM', 460, 180], ['ST', 660, 460], ['ST', 660, 220]],
        '5-3-1-1' => [['RB', 310, 620], ['CB', 270, 500], ['CB', 250, 340], ['CB', 270, 180], ['LB', 310, 60], ['CAM', 530, 500], ['CM', 430, 340], ['CAM', 530, 180], ['ST', 600, 340], ['ST', 670, 340]],
        '5-2-3A' => [['RB', 310, 620], ['CB', 270, 500], ['CB', 250, 340], ['CB', 270, 180], ['LB', 310, 60], ['CM', 450, 480], ['CM', 450, 200], ['RW', 640, 500], ['ST', 670, 340], ['LW', 640, 180]],
        '5-2-3B' => [['RB', 310, 620], ['CB', 270, 500], ['CB', 250, 340], ['CB', 270, 180], ['LB', 310, 60], ['CDM', 450, 480], ['CDM', 450, 200], ['RW', 650, 500], ['ST', 660, 340], ['LW', 650, 180]],
        '5-4-1A' => [['RB', 310, 620], ['CB', 270, 500], ['CB', 250, 340], ['CB', 270, 180], ['LB', 310, 60], ['RM', 490, 580], ['CM', 450, 420], ['CM', 450, 260], ['LM', 490, 100], ['ST', 670, 340]],
        '5-4-1B' => [['RB', 310, 620], ['CB', 270, 500], ['CB', 250, 340], ['CB', 270, 180], ['LB', 310, 60], ['CM', 460, 540], ['CAM', 540, 340], ['CDM', 420, 340], ['CM', 460, 140], ['ST', 670, 340]],
        '6-3-1A' => [['RB', 310, 620], ['CB', 270, 500], ['CB', 250, 340], ['CB', 270, 180], ['LB', 310, 60], ['CB', 400, 340], ['CM', 460, 500], ['CAM', 540, 340], ['CM', 460, 180], ['ST', 670, 340]],
        '6-3-1B' => [['RB', 310, 620], ['CB', 270, 500], ['CB', 250, 340], ['CB', 270, 180], ['LB', 310, 60], ['CB', 400, 340], ['CAM', 580, 500], ['CM', 520, 340], ['CAM', 580, 180], ['ST', 670, 340]],
    ];

    /** [Sprint 80 T1] The names before the owner's sheet => their nearest now. */
    public const RENAMED = ['4-2-3-1A' => '4-2-3-1', '4-2-3-1B' => '4-2-3-1', '4-5-1A' => '4-5-1', '4-5-1B' => '4-5-1', '3-5-2A' => '3-5-2',
        '3-5-2B' => '3-5-2', '5-3-2A' => '5-3-2', '5-3-2B' => '5-3-2', '4-3-2-1A' => '4-3-3A', '4-3-2-1B' => '4-3-3B'];

    /** A formation's name today (an old one leads to its nearest). */
    public static function current(string $name): string
    {
        return self::RENAMED[$name] ?? $name;
    }

    public static function names(): array
    {
        return array_keys(self::BOOK);
    }

    public static function has(string $name): bool
    {
        return isset(self::BOOK[$name]);
    }

    /** "4-3-3A" shows as "4-3-3 A" (and "4-5-1" as itself). */
    public static function label(string $name): string
    {
        return preg_replace('/(\d)([AB])$/', '$1 $2', $name);
    }

    /** @return list<array{role: string, line: string, x: int, y: int}> eleven slots, the goalkeeper first */
    public static function slots(string $name): array
    {
        return array_map(fn ($s) => ['role' => $s[0], 'line' => self::LINE[$s[0]], 'x' => $s[1], 'y' => $s[2]],
            array_merge([['GK', 50, 340]], self::BOOK[$name]));
    }

    /** Players per line: ['def' => 4, 'mid' => 3, 'att' => 3]. */
    public static function lines(array $slots): array
    {
        $count = ['def' => 0, 'mid' => 0, 'att' => 0];
        foreach ($slots as $s) {
            if ($s['line'] !== 'gk') {
                $count[$s['line']]++;
            }
        }

        return $count;
    }

    /**
     * A custom formation's slots from its ten outfield cells ([row, column]): the row gives the line (the
     * midfield has two rows, defensive and attacking) and the column the side, so the role follows.
     */
    public static function custom(array $cells): array
    {
        $slots = [['role' => 'GK', 'line' => 'gk', 'x' => 50, 'y' => 340]];
        foreach ($cells as [$row, $col]) {
            $edge = $col === 1 ? 'R' : ($col === 5 ? 'L' : null);
            $role = match ($row) {
                'def' => $edge ? $edge.'B' : 'CB',
                'dm' => $edge ? $edge.'M' : 'CDM',
                'am' => $edge ? $edge.'M' : 'CAM',
                'att' => $edge ? $edge.'W' : 'ST',
            };
            $slots[] = ['role' => $role, 'line' => self::LINE[$role], 'x' => self::ROWS[$row], 'y' => self::COLUMNS[$col]];
        }

        return $slots;
    }

    /** The role a place gives within its line: wide or central, and in midfield how deep [X5]. */
    public static function roleAt(string $line, int $x, int $y): string
    {
        $edge = $y >= self::ACROSS[1] + self::ACROSS[0] - self::WIDE ? 'R' : ($y <= self::WIDE ? 'L' : null);

        return match ($line) {
            'def' => $edge ? $edge.($x >= 300 ? 'WB' : 'B') : 'CB',
            'mid' => $edge ? $edge.'M' : ($x < 430 ? 'CDM' : ($x >= 520 ? 'CAM' : 'CM')),
            default => $edge ? $edge.'W' : 'ST',
        };
    }

    /**
     * The slots with the coach's own places [X5]: ten [x, y] for the outfield (the keeper stays in goal), each inside
     * its line's band. A moved slot takes the role its new place gives; one left where it was keeps its own.
     *
     * @throws \InvalidArgumentException with the Arabic reason
     */
    public static function moved(array $slots, array $positions): array
    {
        if (count($positions) !== count($slots) - 1) {
            throw new \InvalidArgumentException('أماكن اللاعبين عشرة، والحارس ثابت في مرماه.');
        }
        $names = ['def' => 'الدفاع', 'mid' => 'الوسط', 'att' => 'الهجوم'];
        foreach (array_values($positions) as $i => $at) {
            $slot = &$slots[$i + 1];
            [$x, $y] = [(int) ($at[0] ?? -1), (int) ($at[1] ?? -1)];
            [$from, $to] = self::BANDS[$slot['line']];
            if ($x < $from || $x > $to || $y < self::ACROSS[0] || $y > self::ACROSS[1]) {
                throw new \InvalidArgumentException("لاعب {$names[$slot['line']]} يتحرك داخل منطقة خطه فقط.");
            }
            if ($x !== $slot['x'] || $y !== $slot['y']) {
                $slot = ['role' => self::roleAt($slot['line'], $x, $y), 'line' => $slot['line'], 'x' => $x, 'y' => $y];
            }
            unset($slot);
        }

        return $slots;
    }

    /** The first rule a custom formation breaks, in Arabic, or null when it is fine. */
    public static function invalid(array $slots): ?string
    {
        $names = ['def' => 'الدفاع', 'mid' => 'الوسط', 'att' => 'الهجوم'];
        foreach (self::lines($slots) as $line => $n) {
            [$min, $max] = self::LIMITS[$line];
            if ($n < $min || $n > $max) {
                return "{$names[$line]} من {$min} إلى {$max} لاعبين، وفي تشكيلتك {$n}.";
            }
        }

        return null;
    }
}
