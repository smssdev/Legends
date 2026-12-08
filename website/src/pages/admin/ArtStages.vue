<script setup lang="ts">
// [Sprint 83 S6] The painted stadium in the gallery: each light and weather as the match draws it, the painted picture
// under the code's boards, lines and goal (or the drawn stadium where none is painted yet), to check after a deploy that
// the goal stands on the grass. Drawn with the match's own stage(), one after another (the stage reads global looks).
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { setLight, setRain, setRich, setSmooth } from '../../match/feed/kit'
import { backdropFor, setBackdrop } from '../../match/feed/paint'
import { goalFrame, stage } from '../../match/feed/stage'

const STAGES = [
  { light: 'night', rain: false, name: 'ليل' },
  { light: 'night', rain: true, name: 'ليل ومطر' },
  { light: 'dusk', rain: false, name: 'غروب' },
  { light: 'dusk', rain: true, name: 'غروب ومطر' },
  { light: 'day', rain: false, name: 'نهار' },
  { light: 'day', rain: true, name: 'نهار ومطر' },
] as const
const hosts: HTMLElement[] = []
const files = ref<(string | null)[]>([])

onMounted(async () => {
  setRich(true)
  setSmooth(false)
  for (const [i, s] of STAGES.entries()) {
    const b = backdropFor(s.light, s.rain, 'high')
    await setBackdrop(b)
    setLight(s.light)
    setRain(s.rain)
    const svg = stage('home')
    goalFrame(svg)
    hosts[i]?.replaceChildren(svg)
    files.value[i] = b?.src.split('/').pop() ?? null
  }
})
onBeforeUnmount(() => {
  void setBackdrop(null)
  setRain(false)
  setLight('night')
})
</script>

<template>
  <section class="art-stages" :aria-label="$t('الملعب المرسوم')">
    <h3 class="text-title font-bold">{{ $t('الملعب المرسوم') }}</h3>
    <ul class="art-stage-grid">
      <li v-for="(s, i) in STAGES" :key="i" class="art-stage">
        <div :ref="(el) => (hosts[i] = el as HTMLElement)" class="art-stage-pic" />
        <span class="text-caption">
          {{ $t(s.name) }} ·
          <bdi dir="ltr">{{ files[i] ?? $t('مرسوم بالكود') }}</bdi>
        </span>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.art-stages {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  margin-block-end: var(--space-lg);
}
.art-stage-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr));
  gap: var(--space-sm);
}
.art-stage {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
  color: var(--color-text-soft);
}
.art-stage-pic {
  aspect-ratio: 640 / 340;
  border-radius: var(--radius-md);
  overflow: hidden;
  background: var(--color-broadcast-tv);
}
.art-stage-pic :deep(svg) {
  display: block;
  inline-size: 100%;
  block-size: 100%;
}
</style>
