<script setup lang="ts">
// [Sprint 83 S6] The painted stadium in the gallery: each light and weather as the match draws it, the painted picture
// under the code's boards, lines and goal (or the drawn stadium where none is painted yet), to check after a deploy that
// the goal stands on the grass. Drawn with the match's own stage(), one after another (the stage reads global looks).
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { setLight, setRain, setRich, setSmooth } from '../../match/feed/kit'
import { AERIALS, backdropFor, setBackdrop } from '../../match/feed/paint'
import { goalFrame, stage } from '../../match/feed/stage'
import { screenSrc } from '../../lib/screens'

const STAGES = [
  { light: 'night', rain: false, name: 'ليل' },
  { light: 'night', rain: true, name: 'ليل ومطر' },
  { light: 'dusk', rain: false, name: 'غروب' },
  { light: 'dusk', rain: true, name: 'غروب ومطر' },
  { light: 'day', rain: false, name: 'نهار' },
  { light: 'day', rain: true, name: 'نهار ومطر' },
] as const
// [Sprint 86 E6] The stadium from above (kick-off and half-time), each painted light.
const AIR = ['night', 'night-rain', 'dusk', 'dusk-rain', 'day', 'day-rain'].map((k) => ({
  k,
  src: AERIALS[k] ? `/sim/aerial/${k}.webp` : null,
}))
// [Sprint 87 F5] The painted screens outside the match (loading, the three results, the visitor's front, the trophy).
const SCREEN_LIST = (['loading', 'win', 'loss', 'draw', 'landing', 'trophy'] as const).map((k) => ({ k, src: screenSrc(k) }))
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
    <h3 class="text-title font-bold">{{ $t('الملعب من الأعلى') }}</h3>
    <ul class="art-stage-grid">
      <li v-for="a in AIR" :key="a.k" class="art-stage">
        <div class="art-stage-pic">
          <img v-if="a.src" :src="a.src" alt="" class="art-stage-img" loading="lazy" />
        </div>
        <span class="text-caption"
          ><bdi dir="ltr">{{ a.k }}</bdi> · {{ a.src ? '' : $t('لم تُرسم بعد') }}</span
        >
      </li>
    </ul>
    <h3 class="text-title font-bold">{{ $t('الشاشات خارج المباراة') }}</h3>
    <ul class="art-stage-grid">
      <li v-for="a in SCREEN_LIST" :key="a.k" class="art-stage">
        <div class="art-stage-pic">
          <img v-if="a.src" :src="a.src" alt="" class="art-stage-img" loading="lazy" />
        </div>
        <span class="text-caption"
          ><bdi dir="ltr">{{ a.k }}</bdi> · {{ a.src ? '' : $t('لم تُرسم بعد') }}</span
        >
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
.art-stage-img {
  display: block;
  inline-size: 100%;
  block-size: 100%;
  object-fit: cover;
}
.art-stage-pic :deep(svg) {
  display: block;
  inline-size: 100%;
  block-size: 100%;
}
</style>
