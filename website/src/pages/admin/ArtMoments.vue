<script setup lang="ts">
// [Sprint 84 P5] The painted big moments in the gallery: each moment in its two versions, as the match shows it (the
// match's own panel(), standing at its middle), for the home side or mirrored for the away side. A version not painted
// yet says so (the match keeps its drawn cutaway there).
import { onMounted, ref, watch } from 'vue'
import { panel } from '../../match/feed/clips/panel'
import { MOMENTS, loadMoment, momentFor } from '../../match/feed/paint'

const LIST = [
  { id: 'M01', name: 'الهدف في الشباك', cut: 'crowd', scene: 'goal', tick: 0 },
  { id: 'M02', name: 'الاحتفال', cut: 'crowd', scene: 'goal', tick: 1 },
  { id: 'M03', name: 'التصدي', cut: 'coachReact', scene: 'save', tick: 0 },
  { id: 'M04', name: 'فوق العارضة', cut: 'meltdown', scene: 'miss', tick: 0 },
  { id: 'M06', name: 'ركلة جزاء', cut: 'coachReact', scene: 'penalty', tick: 0 },
  { id: 'M12', name: 'الطرد', cut: 'brawl', scene: 'card', tick: 0 },
  { id: 'M14', name: 'الفار', cut: 'coachReact', scene: 'var', tick: 0 },
  { id: 'M24', name: 'المصافحة', cut: 'handshake', scene: 'whistle', tick: 0 },
] as const
const side = ref<'home' | 'away'>('home')
const hosts: Record<string, HTMLElement> = {}

async function draw() {
  for (const m of LIST)
    for (const v of ['a', 'b'] as const) {
      const host = hosts[m.id + v]
      if (!host) continue
      // The version's own seed (even: a, odd: b), with only that version painted, so the other cannot stand in.
      const only = MOMENTS[m.id + v] ? { [m.id + v]: MOMENTS[m.id + v]! } : {}
      const pick = momentFor(
        { name: m.cut, data: { side: side.value, mood: 'angry' } },
        { scene: m.scene, side: side.value, goal: true },
        v === 'a' ? 0 : 1,
        m.tick,
        'high',
        only,
      )
      if (!pick) {
        host.replaceChildren()
        continue
      }
      await loadMoment(pick.src)
      const sc = panel(pick, side.value, 2.6)
      sc.update(1.3)
      host.replaceChildren(sc.svg)
    }
}
onMounted(draw)
watch(side, draw)
</script>

<template>
  <section class="art-moments" :aria-label="$t('اللحظات الكبرى')">
    <h3 class="text-title font-bold">{{ $t('اللحظات الكبرى') }}</h3>
    <div class="art-moments-side" role="radiogroup" :aria-label="$t('الفريق')">
      <button type="button" role="radio" :aria-checked="side === 'home'" class="ui-choice" @click="side = 'home'">
        {{ $t('صاحب الأرض') }}
      </button>
      <button type="button" role="radio" :aria-checked="side === 'away'" class="ui-choice" @click="side = 'away'">
        {{ $t('الضيف') }}
      </button>
    </div>
    <ul class="art-moment-grid">
      <template v-for="m in LIST" :key="m.id">
        <li v-for="v in ['a', 'b']" :key="m.id + v" class="art-moment">
          <div :ref="(el) => (hosts[m.id + v] = el as HTMLElement)" class="art-moment-pic">
            <span v-if="!MOMENTS[m.id + v]" class="art-moment-none text-caption">{{ $t('لم تُرسم بعد') }}</span>
          </div>
          <span class="text-caption">
            {{ $t(m.name) }} · <bdi dir="ltr">{{ m.id + v }}</bdi>
          </span>
        </li>
      </template>
    </ul>
  </section>
</template>

<style scoped>
.art-moments {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  margin-block-end: var(--space-lg);
}
.art-moments-side {
  display: flex;
  gap: var(--space-xs);
}
.art-moment-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr));
  gap: var(--space-sm);
}
.art-moment {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
  color: var(--color-text-soft);
}
.art-moment-pic {
  display: grid;
  place-items: center;
  aspect-ratio: 640 / 340;
  border-radius: var(--radius-md);
  overflow: hidden;
  background: var(--color-broadcast-tv);
  color: var(--color-broadcast-soft);
}
.art-moment-pic :deep(svg) {
  display: block;
  inline-size: 100%;
  block-size: 100%;
}
</style>
