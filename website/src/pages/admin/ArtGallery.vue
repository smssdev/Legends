<script setup lang="ts">
// [Sprint 82 A6] The painted broadcast's gallery (/admin/art): every painted picture by its look and mood, to check it
// after a deploy. On the broadcast's own dark (where the match shows it) or on the page (which follows night and day),
// and bigger at a tap. Sprints 83 to 87 add their sections here.
import { computed, ref } from 'vue'
import { MOODS, type Mood } from '../../components/characters/art'
import UiCard from '../../components/ui/UiCard.vue'
import UiDialog from '../../components/ui/UiDialog.vue'
import ArtStages from './ArtStages.vue'
import ArtMoments from './ArtMoments.vue'
import ArtStudio from './ArtStudio.vue'
import { t } from '../../lib/i18n'

const LOOKS = [
  { id: 'c1', name: 'مدرب ببدلة' },
  { id: 'c2', name: 'مدرب بالتراك سوت' },
  { id: 'c3', name: 'مدربة بحجاب' },
  { id: 'c0', name: 'مدرب الكمبيوتر' },
] as const
const MOOD_NAMES: Record<Mood, string> = {
  idle: 'هادئ',
  joy: 'فرحة',
  cheer: 'تشجيع',
  sad: 'حزن',
  angry: 'غضب',
  worried: 'قلق',
  think: 'تفكير',
  surprise: 'دهشة',
  sleep: 'ملل',
}
const on = ref<'broadcast' | 'page'>('broadcast')
const open = ref<{ look: string; mood: Mood } | null>(null)
const src = (look: string, mood: Mood) => `/characters/${look}-${mood}.webp`
const count = computed(() => LOOKS.length * MOODS.length)
</script>

<template>
  <UiCard title="معرض الرسوم">
    <p class="text-sm text-text-muted">{{ $t('المدربون المرسومون: {v0} صورة. اضغط أي صورة لتكبيرها.', { v0: count }) }}</p>
    <div class="art-on" role="radiogroup" :aria-label="$t('الخلفية')">
      <button type="button" role="radio" :aria-checked="on === 'broadcast'" class="ui-choice" @click="on = 'broadcast'">
        {{ $t('على البث') }}
      </button>
      <button type="button" role="radio" :aria-checked="on === 'page'" class="ui-choice" @click="on = 'page'">
        {{ $t('على الصفحة') }}
      </button>
    </div>
    <ArtStages />
    <ArtMoments />
    <ArtStudio />
    <section v-for="l in LOOKS" :key="l.id" class="art-look" :aria-label="$t(l.name)">
      <h3 class="text-title font-bold">
        {{ $t(l.name) }} <small class="font-numbers text-text-muted" dir="ltr">{{ l.id.toUpperCase() }}</small>
      </h3>
      <ul class="art-grid">
        <li v-for="m in MOODS" :key="m">
          <button
            type="button"
            class="art-tile"
            :class="`on-${on}`"
            :aria-label="`${$t(l.name)}: ${$t(MOOD_NAMES[m])}`"
            @click="open = { look: l.id, mood: m }"
          >
            <img :src="src(l.id, m)" alt="" width="340" height="442" loading="lazy" decoding="async" />
            <span class="text-caption">{{ $t(MOOD_NAMES[m]) }}</span>
          </button>
        </li>
      </ul>
    </section>
    <UiDialog :open="!!open" closable :title="open ? `${open.look.toUpperCase()} · ${t(MOOD_NAMES[open.mood])}` : ''" @close="open = null">
      <div v-if="open" class="art-big" :class="`on-${on}`">
        <img :src="src(open.look, open.mood)" alt="" width="340" height="442" />
      </div>
    </UiDialog>
  </UiCard>
</template>

<style scoped>
.art-on {
  display: flex;
  gap: var(--space-xs);
  margin-block: var(--space-md);
}
.art-look {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  margin-block-end: var(--space-lg);
}
.art-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(7.5rem, 1fr));
  gap: var(--space-sm);
}
.art-tile {
  display: flex;
  flex-direction: column;
  align-items: center;
  inline-size: 100%;
  border-radius: var(--radius-md);
  padding: var(--space-xs);
  color: var(--color-text-soft);
}
.art-tile img,
.art-big img {
  display: block;
  inline-size: 100%;
  block-size: auto;
}
.on-broadcast {
  background: var(--color-broadcast-tv);
  color: var(--color-broadcast-soft);
}
.on-page {
  background: var(--color-surface-raised);
}
.art-big {
  border-radius: var(--radius-md);
  padding: var(--space-md);
}
.art-big img {
  max-inline-size: 340px;
  margin-inline: auto;
}
</style>
