<?php

namespace App\League;

/**
 * [Sprint 80 B1, the simulation comparison section 7] The warnings before the lock that read the coach's own sheet: the
 * same rules the engine plays by (MatchEngine::synergy, planFit, gaps, counterPlan and the trap's line), counted on the
 * eleven he saved, so he hears what will cost him before the match and not only in the report after it. Pure: the
 * tactics, the sheet, the players by id and the engine's config in; the sentences (Arabic, __() for English) out.
 */
class SheetTips
{
    /**
     * @param  array  $t  the tactics (Tactics::of)
     * @param  array  $sheet  TeamSheet::current: slots and starters
     * @param  array  $players  id => MatchSetup::player (with 'unavailable')
     * @return list<string>
     */
    public static function of(array $t, array $sheet, array $players, array $eng): array
    {
        return array_column(self::check($t, $sheet, $players, $eng), 'text');
    }

    /** How many of them are warnings (what Readiness counts). */
    public static function warnings(array $t, array $sheet, array $players, array $eng): int
    {
        return count(array_filter(self::check($t, $sheet, $players, $eng), fn ($x) => $x['warn']));
    }

    /** @return list<array{warn: bool, text: string}> */
    private static function check(array $t, array $sheet, array $players, array $eng): array
    {
        $on = [];
        $empty = 0;
        foreach ($sheet['starters'] as $i => $id) {
            $p = $id !== null ? ($players[$id] ?? null) : null;
            if ($p === null || ! empty($p['unavailable'])) {
                $empty++;

                continue;
            }
            $slot = $sheet['slots'][$i] ?? ['line' => $p['line'], 'y' => 340];
            $on[] = $p + ['slot_line' => $slot['line'], 'slot_y' => (int) ($slot['y'] ?? 340)];
        }
        $count = fn (string $line) => count(array_filter($on, fn ($p) => $p['slot_line'] === $line));
        [$d, $m, $a] = [$count('def'), $count('mid'), $count('att')];
        $tips = [];

        if ($empty > 0) {
            $tips[] = self::warn(sprintf(__('في تشكيلتك %d مكان بلا لاعب جاهز: يُملأ تلقائياً عند القفل من الدكة أو من الفريق.'), $empty));
        }

        // The plan and the shape (synergy_bp): the engine's own table.
        $fit = match ($t['plan']) {
            'wings' => $a >= 3 ? 'fit' : ($d === 3 ? 'near' : ($a <= 1 ? 'clash' : null)),
            'passing' => $m === 4 && $a === 2 ? 'fit' : ($d === 3 ? 'near' : ($d >= 5 ? 'clash' : null)),
            'shots' => $m >= 5 ? 'fit' : ($a >= 3 ? 'clash' : null),
            'counter' => $d >= 5 ? 'fit' : null,
            'long' => $a >= 4 ? 'fit' : ($m >= 4 && $a === 2 ? 'clash' : null),
            default => null,
        };
        if ($fit === 'clash') {
            $tips[] = self::warn(match ($t['plan']) {
                'wings' => __('تحذير: اللعب على الأجنحة بمهاجم واحد يتعارض مع تشكيلتك، فتتقدم هجماتك أبطأ. جرّب ثلاثة مهاجمين أو خطة أخرى.'),
                'passing' => __('تحذير: التمرير مع خمسة مدافعين يتعارض مع تشكيلتك. أربعة في الوسط ومهاجمان أنسب له.'),
                'shots' => __('تحذير: التسديد من بعيد بثلاثة مهاجمين يتعارض مع تشكيلتك. خمسة في الوسط أنسب له.'),
                default => __('تحذير: الكرات الطويلة مع وسط مزدحم ومهاجمَين تتعارض مع تشكيلتك. أربعة مهاجمين أنسب لها.'),
            });
        } elseif ($fit === 'fit') {
            $tips[] = ['warn' => false, 'text' => __('تشكيلتك مبنية لخطتك: هجماتك تتقدم أسرع وفرصك أخطر.')];
        }

        // Who the plan leans on (plan_fit): half of them or fewer have what it asks.
        $rule = $eng['plan_fit'][$t['plan']] ?? null;
        if ($rule !== null) {
            $total = 0;
            $met = 0;
            foreach ($on as $p) {
                if (! in_array($p['slot_line'], $rule['lines'], true) || (! empty($rule['wide']) && $p['slot_y'] >= 227 && $p['slot_y'] <= 453)) {
                    continue;
                }
                $total++;
                $ok = true;
                foreach ($rule['need'] as $attr => $min) {
                    $ok = $ok && ($p['a'][$attr] ?? 0) >= (int) $min;
                }
                $met += $ok ? 1 : 0;
            }
            if ($total > 0 && $met * 2 < $total) {
                $tips[] = self::warn(sprintf(__('تحذير: %d فقط من %d لاعبين تعتمد عليهم خطتك عندهم ما تحتاجه، فتخسر من قوة الخطة.'), $met, $total));
            }
        }

        // The golden triangle (gaps): what opens space for the opponent.
        $g = $eng['gaps'];
        if (abs($t['pressing'] - $t['style']) > (int) $g['spread']) {
            $tips[] = self::warn(__('تحذير: الفرق كبير بين الضغط والأسلوب، فتنفتح مساحة بين خطوطك يتقدم منها الخصم.'));
        }
        if ($d >= 5 && $t['pressing'] >= 75 && $t['style'] >= 75) {
            $tips[] = self::warn(__('تحذير: خمسة مدافعين مع ضغط وأسلوب هجوميين يتركون خلفهم مساحات واسعة.'));
        }
        if ($d <= 3 && $t['pressing'] < 40) {
            $tips[] = self::warn(__('تحذير: ثلاثة مدافعين متراجعين بلا ضغط يتركون الأطراف للخصم.'));
        }
        if ($t['plan'] === 'counter' && $t['pressing'] > (int) $eng['counter_press_from']) {
            $tips[] = self::warn(__('تحذير: المرتدات تحتاج مساحة، والضغط العالي يسترجع الكرة حيث لا مساحة، فيضعف المرتد.'));
        }

        // The trap's line.
        if (! empty($t['trap'])) {
            if ($d >= 4 && $t['pressing'] < 50) {
                $tips[] = self::warn(__('تحذير: مصيدة التسلل بدفاع متراجع تفشل أكثر، وفشلها يترك الخصم وحده أمام المرمى.'));
            } elseif ($d <= 3 && $t['pressing'] >= 60) {
                $tips[] = ['warn' => false, 'text' => __('ثلاثة مدافعين عالين مع ضغط: مصيدة التسلل تنجح أكثر.')];
            }
        }

        return $tips;
    }

    private static function warn(string $text): array
    {
        return ['warn' => true, 'text' => $text];
    }
}
