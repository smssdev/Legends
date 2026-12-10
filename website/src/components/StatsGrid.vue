<template>
  <!-- [Sprint 89 V3] As many columns as its own width holds (three in a drawer were too narrow: the labels ran into the
       numbers), the label between them never wrapping into them. -->
  <div class="stats-grid grid gap-x-6 gap-y-3">
    <div v-for="row in rows" :key="row.label" class="flex min-w-0 flex-col gap-1.5">
      <div class="flex items-baseline justify-between gap-2 text-sm">
        <span class="font-numbers text-lg tabular-nums" :class="lead(row, 'h')">{{ row.h }}</span>
        <span class="min-w-0 truncate text-center text-text-muted">{{ $t(row.label) }}</span>
        <span class="font-numbers text-lg tabular-nums" :class="lead(row, 'a')">{{ row.a }}</span>
      </div>
      <!-- [Sprint 81, the simulator] Who had more reads at a glance: the larger side lit (emerald where more is better,
           the text colour for fouls, offsides and cards), the smaller dimmed. Kit colours were both white for some clubs. -->
      <div class="flex h-1.5 gap-1">
        <div class="stats-bar" :class="more(row, 'h') ? (row.good ? 'is-good' : 'is-more') : ''" :style="{ flex: Math.max(row.h, 0.2) }" />
        <div class="stats-bar" :class="more(row, 'a') ? (row.good ? 'is-good' : 'is-more') : ''" :style="{ flex: Math.max(row.a, 0.2) }" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

// homeColor stays in the props (the callers pass it) though the bars no longer take a kit colour.
const props = defineProps<{ home: Record<string, number>; away: Record<string, number>; homeColor: string }>()
type Row = { label: string; h: number; a: number; good: boolean }
/** Whether this side had more of the stat (neither on a tie). */
const more = (r: Row, s: 'h' | 'a') => (s === 'h' ? r.h > r.a : r.a > r.h)
/** The number's look: lit for the side with more, soft for the side with less, plain on a tie. */
const lead = (r: Row, s: 'h' | 'a') =>
  more(r, s) ? (r.good ? 'font-bold text-brand-light' : 'font-bold') : more(r, s === 'h' ? 'a' : 'h') ? 'text-text-soft' : ''
const rows = computed<Row[]>(() => {
  const att = (props.home.attacks || 0) + (props.away.attacks || 0)
  return [
    {
      label: 'الاستحواذ %',
      good: true,
      h: att ? Math.round((100 * props.home.attacks) / att) : 50,
      a: att ? Math.round((100 * props.away.attacks) / att) : 50,
    },
    { label: 'تسديدات', good: true, h: props.home.shots, a: props.away.shots },
    { label: 'على المرمى', good: true, h: props.home.on_target, a: props.away.on_target },
    { label: 'فرص محققة', good: true, h: props.home.big_chances, a: props.away.big_chances },
    { label: 'بناء مقطوع', good: true, h: props.home.presses_won, a: props.away.presses_won },
    { label: 'ركنيات', good: true, h: props.home.corners, a: props.away.corners },
    { label: 'أخطاء', good: false, h: props.home.fouls, a: props.away.fouls },
    { label: 'تسلل', good: false, h: props.home.offsides, a: props.away.offsides },
    { label: 'بطاقات', good: false, h: props.home.yellow + props.home.red, a: props.away.yellow + props.away.red },
  ]
})
</script>

<style scoped>
.stats-bar {
  border-radius: var(--radius-pill);
  background: color-mix(in srgb, var(--color-text) 22%, transparent);
}
.stats-bar.is-good {
  background: var(--color-brand);
}
.stats-bar.is-more {
  background: var(--color-text);
}
.stats-grid {
  grid-template-columns: repeat(auto-fill, minmax(9.5rem, 1fr));
}
</style>
