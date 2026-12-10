<script setup lang="ts">
// [Sprint 84 P5, Sprint 86 E6] The painted big moments in the gallery: each moment in its versions, as the match shows it
// (the match's own panel(), standing at its middle), for the home side or mirrored for the away side. A version not painted
// yet says so (the match keeps its drawn cutaway there).
import { onMounted, ref, watch } from 'vue'
import { panel } from '../../match/feed/clips/panel'
import { MOMENTS, loadMoment, momentById } from '../../match/feed/paint'

const LIST = [
  { id: 'M01', name: 'الهدف في الشباك', v: ['a', 'b'] },
  { id: 'M02', name: 'الاحتفال', v: ['a', 'b'] },
  { id: 'M03', name: 'التصدي', v: ['a', 'b'] },
  { id: 'M04', name: 'فوق العارضة', v: ['a', 'b'] },
  { id: 'M06', name: 'ركلة جزاء', v: ['a', 'b'] },
  { id: 'M12', name: 'الطرد', v: ['a', 'b'] },
  { id: 'M14', name: 'الفار', v: ['a', 'b'] },
  { id: 'M24', name: 'المصافحة', v: ['a', 'b'] },
  // [Sprint 86] The stands (night and day), the tunnel, the replay from inside the net and the server's tricks.
  { id: 'S01', name: 'فرحة الجماهير', v: ['n', 'd'] },
  { id: 'S02', name: 'إلى غرف الملابس', v: [''] },
  { id: 'N01', name: 'إعادة · زاوية أخرى', v: [''] },
  { id: 'G01', name: 'انقطاع الكهرباء!', v: [''] },
  { id: 'G02', name: 'مقصية!', v: [''] },
  { id: 'G03', name: 'تمريرة دون نظر!', v: [''] },
  { id: 'G04', name: 'كوبري!', v: [''] },
  { id: 'G05', name: 'تصدٍّ مزدوج!', v: [''] },
  { id: 'G06', name: 'المدرب غاضب!', v: [''] },
] as const
const side = ref<'home' | 'away'>('home')
const hosts: Record<string, HTMLElement> = {}

async function draw() {
  for (const m of LIST)
    for (const v of m.v) {
      const host = hosts[m.id + v]
      if (!host) continue
      const pick = momentById(m.id + v, side.value)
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
        <li v-for="v in m.v" :key="m.id + v" class="art-moment">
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
