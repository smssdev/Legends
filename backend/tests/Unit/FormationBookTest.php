<?php

namespace Tests\Unit;

use App\League\FormationBook;
use PHPUnit\Framework\TestCase;

/** [Sprint 80 T1] The 24 formations of the owner's sheet: eleven each, on the pitch, the old names leading to the new. */
class FormationBookTest extends TestCase
{
    public function test_the_book_holds_the_owners_24(): void
    {
        $this->assertCount(24, FormationBook::names());
        foreach (['4-4-2A', '4-2-3-1', '3-2-5', '3-2-3-2', '4-3-3A', '4-3-3B', '4-5-1', '4-4-2B', '3-4-3A', '3-3-4B', '3-3-4A', '4-2-4B',
            '4-2-4A', '3-4-3B', '3-3-2-2', '5-3-1-1', '5-3-2', '5-2-3B', '5-2-3A', '6-3-1B', '6-3-1A', '5-4-1B', '3-5-2', '5-4-1A'] as $name) {
            $this->assertTrue(FormationBook::has($name), $name);
        }
    }

    public function test_each_is_eleven_on_the_pitch_with_its_back_line(): void
    {
        foreach (FormationBook::names() as $name) {
            $slots = FormationBook::slots($name);
            $this->assertCount(11, $slots, $name);
            $this->assertSame('gk', $slots[0]['line']);
            $places = array_map(fn ($s) => $s['x'].':'.$s['y'], $slots);
            $this->assertSame($places, array_unique($places), "$name: two slots in one place");
            foreach ($slots as $s) {
                $this->assertTrue($s['x'] > 0 && $s['x'] < 1050 && $s['y'] >= 30 && $s['y'] <= 650, "$name: {$s['role']} off the pitch");
            }
            // The first figure of the name is the back line (the 6-3-1s: five and a sixth stepping up).
            $this->assertSame((int) $name[0], FormationBook::lines($slots)['def'], $name);
        }
    }

    public function test_the_old_names_lead_to_their_nearest(): void
    {
        foreach (FormationBook::RENAMED as $old => $new) {
            $this->assertFalse(FormationBook::has($old), $old);
            $this->assertTrue(FormationBook::has($new), $new);
        }
        $this->assertSame('4-2-3-1', FormationBook::current('4-2-3-1A'));
        $this->assertSame('4-4-2A', FormationBook::current('4-4-2A'));
        $this->assertSame('4-5-1', FormationBook::label('4-5-1'));
        $this->assertSame('4-3-3 A', FormationBook::label('4-3-3A'));
    }
}
