<script setup lang="ts">
// [Sprint 85 T4] The painted studio in the gallery: the commentators calm, on their feet at a goal and shocked at a red
// card, as the match draws them over the painted studio (or the drawn studio while its pictures load).
import { onMounted } from 'vue'
import { KITS, setRich, setSmooth } from '../../match/feed/kit'
import { studioFor } from '../../match/feed/paint'
import { studio } from '../../match/feed/stage'

const MOODS = [
  { name: 'هادئ', hype: 0, react: null },
  { name: 'هدف', hype: 1, react: null },
  { name: 'طرد', hype: 0, react: 'red' },
] as const
const hosts: HTMLElement[] = []

function draw() {
  setRich(true)
  setSmooth(false)
  const now = performance.now() / 1000
  MOODS.forEach((m, i) => {
    const view = studio(KITS, 3, false, studioFor('high', draw))
    view.update(now, {
      clock: "63'",
      score: '1 - 2',
      talk: 1,
      hype: m.hype,
      react: m.react ? { key: m.react, seed: 5, t0: now - 1 } : null,
    })
    hosts[i]?.replaceChildren(view.svg)
  })
}
onMounted(draw)
</script>

<template>
  <section class="art-studio" :aria-label="$t('الأستوديو')">
    <h3 class="text-title font-bold">{{ $t('الأستوديو') }}</h3>
    <ul class="art-studio-grid">
      <li v-for="(m, i) in MOODS" :key="i" class="art-studio-item">
        <div :ref="(el) => (hosts[i] = el as HTMLElement)" class="art-studio-pic" />
        <span class="text-caption">{{ $t(m.name) }}</span>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.art-studio {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  margin-block-end: var(--space-lg);
}
.art-studio-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr));
  gap: var(--space-sm);
}
.art-studio-item {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
  color: var(--color-text-soft);
}
.art-studio-pic {
  aspect-ratio: 640 / 340;
  border-radius: var(--radius-md);
  overflow: hidden;
  background: var(--color-broadcast-tv);
}
.art-studio-pic :deep(svg) {
  display: block;
  inline-size: 100%;
  block-size: 100%;
}
</style>
