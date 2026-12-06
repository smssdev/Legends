<script setup lang="ts">
// [Sprint 76 W4] One section of «طريقة اللعب» as its own page (/guide/tactics...): a title and an address for each
// part of the game, for the readers who search for it and for Google. The words are the guide's (GET /guide), the
// same the Assistant Coach answers from; the whole guide stays on /guide.
import { computed } from 'vue'
import { api } from '../../api/client'
import type { components } from '../../api/schema'
import PublicFooter from '../../components/PublicFooter.vue'
import PublicHeader from '../../components/PublicHeader.vue'
import AdSlot from '../../components/ads/AdSlot.vue'
import AsyncState from '../../components/ui/AsyncState.vue'
import UiCard from '../../components/ui/UiCard.vue'
import { t } from '../../lib/i18n'
import { useReading } from './useReading'

type Section = components['schemas']['GuideSection']
const props = defineProps<{ section: string }>()
const { data, error, retry } = useReading<Section[]>(
  async () => (await api.GET('/guide')).data?.sections,
  (all) => {
    const s = all.find((x) => x.id === props.section)
    return { title: t('طريقة اللعب: {s}', { s: s?.title ?? '' }), description: s?.topics[0]?.a.slice(0, 155) ?? '' }
  },
  () => props.section,
  (ssr) => (ssr as { sections?: Section[] })?.sections,
)
const section = computed(() => data.value?.find((s) => s.id === props.section) ?? null)
const others = computed(() => data.value?.filter((s) => s.id !== props.section) ?? [])
</script>

<template>
  <div class="min-h-dvh bg-bg">
    <PublicHeader />
    <main class="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-8">
      <RouterLink to="/guide" class="flex min-h-touch items-center self-start text-caption font-bold text-text-muted">{{
        $t('طريقة اللعب')
      }}</RouterLink>
      <AsyncState
        :loading="!data && !error"
        :error="error"
        :empty="!!data && !section"
        skeleton="card"
        empty-title="القسم غير موجود"
        :empty-cta="{ label: 'طريقة اللعب', to: '/guide' }"
        @retry="retry"
      >
        <template v-if="section">
          <h1 class="ui-page-title font-display text-headline">{{ section.title }}</h1>
          <article v-for="x in section.topics" :id="x.id" :key="x.id" class="flex flex-col gap-1.5">
            <h2 class="font-display text-title text-gold">{{ x.q }}</h2>
            <p class="whitespace-pre-line text-body leading-loose text-text-soft">{{ x.a }}</p>
          </article>
          <AdSlot />
          <UiCard title="أقسام الدليل">
            <ul class="flex flex-wrap gap-2">
              <li v-for="o in others" :key="o.id">
                <RouterLink
                  :to="`/guide/${o.id}`"
                  class="flex min-h-touch items-center rounded-pill bg-surface-raised px-4 text-caption font-bold"
                  >{{ o.title }}</RouterLink
                >
              </li>
            </ul>
          </UiCard>
        </template>
      </AsyncState>
    </main>
    <PublicFooter />
  </div>
</template>
