<?php

namespace Tests\Unit;

use App\Engine\MatchSetup;
use App\League\FormationBook;
use App\League\SheetTips;
use Tests\TestCase;

/** [Sprint 80 B1] The warnings before the lock read the saved sheet by the engine's own rules. */
class SheetTipsTest extends TestCase
{
    private function sheet(string $formation, array $attrs = []): array
    {
        $slots = FormationBook::slots($formation);
        $players = [];
        foreach ($slots as $i => $slot) {
            $players[$i + 1] = ['id' => $i + 1, 'line' => $slot['line'], 'a' => $attrs + ['ovr' => 75, 'pac' => 70, 'dri' => 70, 'pas' => 70, 'phy' => 70, 'sho' => 70]];
        }

        return [['slots' => $slots, 'starters' => array_keys($players)], $players];
    }

    private function tips(array $tactics, string $formation, array $attrs = []): string
    {
        [$sheet, $players] = $this->sheet($formation, $attrs);

        return implode(' ', SheetTips::of($tactics + MatchSetup::DEFAULT_TACTICS, $sheet, $players, config('game.engine')));
    }

    public function test_a_plan_that_clashes_with_the_shape_is_warned(): void
    {
        $this->assertStringContainsString('التمرير مع خمسة مدافعين', $this->tips(['plan' => 'passing'], '5-4-1A'));
        $this->assertStringContainsString('تشكيلتك مبنية لخطتك', $this->tips(['plan' => 'counter'], '5-4-1A'));
        $this->assertStringNotContainsString('تحذير: التمرير', $this->tips(['plan' => 'passing'], '4-4-2A'));
    }

    public function test_players_without_what_the_plan_needs_are_warned(): void
    {
        $this->assertStringContainsString('تعتمد عليهم خطتك', $this->tips(['plan' => 'passing'], '4-4-2A', ['pas' => 60]));
        $this->assertStringNotContainsString('تعتمد عليهم خطتك', $this->tips(['plan' => 'passing'], '4-4-2A', ['pas' => 80]));
    }

    public function test_the_golden_triangle_and_the_trap_line(): void
    {
        $this->assertStringContainsString('الفرق كبير بين الضغط والأسلوب', $this->tips(['pressing' => 90, 'style' => 20], '4-4-2A'));
        $this->assertStringContainsString('بدفاع متراجع تفشل', $this->tips(['trap' => 1, 'pressing' => 30], '4-4-2A'));
        $this->assertStringContainsString('تنجح أكثر', $this->tips(['trap' => 1, 'pressing' => 70, 'style' => 70], '3-5-2'));
    }

    public function test_an_empty_place_is_counted(): void
    {
        [$sheet, $players] = $this->sheet('4-4-2A');
        $sheet['starters'][3] = null;
        $players[2]['unavailable'] = true;
        $tips = SheetTips::of(MatchSetup::DEFAULT_TACTICS, $sheet, $players, config('game.engine'));
        $this->assertStringContainsString('2 مكان', $tips[0]);
    }
}
