<script setup lang="ts">
// [UP16] The tactics' own icons (the owner's spec 10): one drawing per choice, in a 32 box, with its colour; the
// chosen one glows. Drawn here, ours alone (redrawn in Sprint 80 T3).
defineProps<{ name: string; active?: boolean }>()

type Art = { color: string; d: string; fill?: string; pitch?: boolean; dash?: string }

// [Sprint 80 T3, the owner's request 2026-12-06: the icons did not say their tactic] Redrawn so each shows what it
// does: the team's choices on a small pitch (our goal at the foot, attacking upwards), the players as dots and their
// movement as arrows; the passes and the tackles as the ball's path and the boot. Ours alone.
const dot = (x: number, y: number, r = 2) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`
const dots = (...xy: [number, number][]) => xy.map(([x, y]) => dot(x, y)).join('')
const ring = (x: number, y: number, r = 2.6) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`

const ART: Record<string, Art> = {
  // The mentality: where the team stands, and which way it leans.
  all_out: {
    color: 'var(--color-live)',
    pitch: true,
    d: 'M16 9l-4 4M16 9l4 4M16 14l-4 4M16 14l4 4',
    fill: dots([9, 6], [16, 5], [23, 6], [9, 12], [23, 12]),
  },
  attacking: {
    color: 'var(--color-warning)',
    pitch: true,
    d: 'M16 12l-4 4M16 12l4 4',
    fill: dots([9, 9], [16, 8], [23, 9], [12, 20], [20, 20]),
  },
  balanced: {
    color: 'var(--color-line-def)',
    pitch: true,
    d: 'M27 10v12M25 12l2-2 2 2M25 20l2 2 2-2',
    fill: dots([8, 16], [13, 16], [18, 16], [11, 10], [11, 22]),
  },
  defensive: {
    color: 'var(--color-line-def)',
    pitch: true,
    d: 'M16 13v6M13 16l3 3 3-3',
    fill: dots([8, 23], [13, 24], [19, 24], [24, 23], [16, 20]),
  },
  park_bus: {
    color: 'var(--color-text-muted)',
    pitch: true,
    d: 'M12 29v-2h8v2',
    fill: dots([7, 24], [11, 24], [15, 24], [19, 24], [23, 24], [27, 24]),
  },
  // The plan (when the passing card shows it).
  counter: { color: 'var(--color-gold)', pitch: true, d: 'M10 24C10 14 22 14 22 7M19 8l3-2 1 4', fill: dots([10, 24]) + dot(22, 6, 1.6) },
  wings: {
    color: 'var(--color-brand-light)',
    pitch: true,
    d: 'M8 24V9M24 24V9M6 11l2-3 2 3M22 11l2-3 2 3',
    fill: dots([16, 18]),
  },
  shots: { color: 'var(--color-live)', pitch: true, d: 'M16 22L16 7M13 10l3-4 3 4M12 3h8', fill: dots([16, 23]) },
  tiki_taka: {
    color: 'var(--color-brand-light)',
    pitch: true,
    d: 'M10 22l6-6 6 6M16 16l0-8',
    fill: dots([10, 22], [16, 16], [22, 22], [16, 8]),
  },
  long_balls: {
    color: 'var(--color-warning)',
    pitch: true,
    d: 'M9 25C9 8 23 8 23 7',
    dash: '2 2.4',
    fill: dots([9, 25]) + dot(23, 6, 1.8),
  },
  // The passing: the ball's path between players.
  short: { color: 'var(--color-brand-light)', d: 'M8 23l6-5M17 16l6-4', fill: dots([6, 25], [15, 17], [25, 10]) },
  through: { color: 'var(--color-gold)', d: 'M6 26L24 8M18 8h6v6M10 10l4 4M14 10l-4 4M19 19l4 4M23 19l-4 4', fill: dots([5, 27]) },
  long: { color: 'var(--color-warning)', d: 'M5 27C8 4 24 4 27 25', dash: '2.4 2.4', fill: dots([5, 27], [27, 25]) },
  direct: { color: 'var(--color-live)', d: 'M6 16h18M19 11l5 5-5 5M4 11h6M4 21h6', fill: dot(27, 16, 2.2) },
  // The lines: what each line does (the player's dot and his run).
  att_only: { color: 'var(--color-live)', pitch: true, d: 'M16 12V5M13 8l3-3 3 3', fill: dots([16, 13]) },
  att_support: { color: 'var(--color-warning)', pitch: true, d: 'M16 8c-5 2-5 7-1 9M13 14l2 3 3-1', fill: dots([16, 7]) },
  att_back: { color: 'var(--color-line-def)', pitch: true, d: 'M16 9v14M13 20l3 3 3-3', fill: dots([16, 7]) },
  mid_stay: { color: 'var(--color-brand-light)', pitch: true, d: ring(16, 16, 5), fill: dots([16, 16]) },
  mid_push: { color: 'var(--color-warning)', pitch: true, d: 'M16 14V6M13 9l3-3 3 3', fill: dots([16, 17]) },
  mid_def: { color: 'var(--color-line-def)', pitch: true, d: 'M16 18v6M13 21l3 3 3-3', fill: dots([16, 15]) },
  def_stay: { color: 'var(--color-line-def)', pitch: true, d: 'M6 23h20', fill: dots([8, 23], [13, 23], [19, 23], [24, 23]) },
  def_fullbacks: {
    color: 'var(--color-brand-light)',
    pitch: true,
    d: 'M7 21V10M25 21V10M5 12l2-2 2 2M23 12l2-2 2 2',
    fill: dots([7, 23], [13, 24], [19, 24], [25, 23]),
  },
  def_mid: {
    color: 'var(--color-warning)',
    pitch: true,
    d: 'M16 21v-9M13 15l3-3 3 3',
    fill: dots([8, 24], [13, 24], [19, 24], [24, 24], [16, 22]),
  },
  // The pressing: how high the team meets the ball (the opponent's ball as a ring).
  press_low: { color: 'var(--color-line-def)', pitch: true, d: ring(16, 8), fill: dots([9, 23], [14, 22], [18, 22], [23, 23]) },
  press_mid: { color: 'var(--color-gold)', pitch: true, d: ring(16, 8), fill: dots([9, 16], [14, 15], [18, 15], [23, 16]) },
  press_high: {
    color: 'var(--color-live)',
    pitch: true,
    d: ring(16, 8) + 'M11 12l2-2M21 12l-2-2M16 13v-2',
    fill: dots([10, 13], [22, 13], [16, 14], [12, 5], [20, 5]),
  },
  // The tackling: the boot's force on the ball.
  tackle_0: { color: 'var(--color-success)', d: 'M5 20h9l4-3', fill: dot(23, 19, 3.4) },
  tackle_1: { color: 'var(--color-brand-light)', d: 'M4 21h10l5-4M8 17v4', fill: dot(23, 18, 3.4) },
  tackle_2: { color: 'var(--color-gold)', d: 'M3 22h11l6-5M7 18v4M25 10l2-3M28 15h3M26 21l2 2', fill: dot(22, 17, 3.4) },
  tackle_3: {
    color: 'var(--color-live)',
    d: 'M3 23h11l7-6M7 19v4M24 8l2-4M28 13l3-1M27 20l3 2M20 9l-1-4',
    fill: dot(22, 16, 3.4),
  },
  // The marking and the trap.
  zone: {
    color: 'var(--color-line-def)',
    pitch: true,
    d: 'M5 11h22M5 21h22M12 3v26M20 3v26',
    fill: dots([8, 7], [16, 16], [24, 25], [24, 7], [8, 25]),
  },
  man: {
    color: 'var(--color-warning)',
    pitch: true,
    d: ring(10, 10) + ring(22, 10) + 'M10 13v3M22 13v3',
    fill: dots([10, 18], [22, 18]),
  },
  trap_on: {
    color: 'var(--color-success)',
    pitch: true,
    d: 'M7 21h18M16 21v-6M13 18l3-3 3 3M27 6v8',
    fill: dots([8, 22], [13, 22], [19, 22], [24, 22]) + 'M27 6h4l-1 2 1 2h-4z',
  },
  trap_off: {
    color: 'var(--color-text-muted)',
    pitch: true,
    d: 'M7 21h18M27 6v8M24 5l7 9',
    fill: dots([8, 22], [13, 22], [19, 22], [24, 22]),
  },
}
</script>

<template>
  <svg viewBox="0 0 32 32" class="tactic-icon" :class="{ active }" :style="{ '--c': (ART[name] ?? ART.balanced).color }" aria-hidden="true">
    <!-- The small pitch: its touchlines, halfway line and our goal at the foot. -->
    <path
      v-if="(ART[name] ?? ART.balanced).pitch"
      d="M4 2h24v28H4zM4 16h24M12 30v-3h8v3"
      fill="none"
      stroke="currentColor"
      stroke-width="1"
      opacity="0.35"
    />
    <path v-if="ART[name]?.fill" :d="ART[name].fill" fill="currentColor" />
    <path
      :d="(ART[name] ?? ART.balanced).d"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      :stroke-dasharray="ART[name]?.dash || undefined"
    />
  </svg>
</template>

<style scoped>
.tactic-icon {
  width: 2rem;
  height: 2rem;
  color: var(--color-text-muted);
  transition:
    color 0.2s,
    transform 0.2s;
  flex: none;
}
.tactic-icon.active {
  color: var(--c);
  filter: drop-shadow(0 0 6px color-mix(in srgb, var(--c) 65%, transparent));
  transform: scale(1.06);
}
/* [X56] On paper the bright accents (the mint, the gold) take some of the ink, so the icon keeps its contrast. */
:global(html.light .tactic-icon.active) {
  color: color-mix(in srgb, var(--c) 72%, var(--color-text));
  filter: none;
}
</style>
