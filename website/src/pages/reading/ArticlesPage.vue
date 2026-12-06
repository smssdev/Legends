<script setup lang="ts">
// [Sprint 76 W2] «المقالات»: the site's original articles on coaching and the game's mechanics, newest first, open to
// everyone (Google AdSense asks for real reading). The server writes the same list into the HTML for the crawlers.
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

type Card = components['schemas']['ArticleCard']
const { data, error, retry } = useReading<Card[]>(
  async () => (await api.GET('/articles')).data?.articles,
  () => ({
    title: t('المقالات'),
    description: t('مقالات أصلية عن إدارة فرق كرة القدم: التشكيلة والتكتيك والتدريب والسوق والمالية، وكيف تعمل في اللعبة.'),
  }),
  undefined,
  (ssr) => (ssr as { articles?: Card[] })?.articles,
)
const list = computed(() => data.value ?? [])
</script>

<template>
  <div class="min-h-dvh bg-bg">
    <PublicHeader />
    <main class="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-8">
      <header class="flex flex-col gap-2">
        <h1 class="ui-page-title font-display text-headline">{{ $t('المقالات') }}</h1>
        <p class="max-w-2xl text-body leading-relaxed text-text-soft">
          {{ $t('مقالات أصلية عن إدارة فرق كرة القدم: التشكيلة والتكتيك والتدريب والسوق والمالية، وكيف تعمل في اللعبة.') }}
        </p>
      </header>
      <AsyncState :loading="!data && !error" :error="error" skeleton="card" :rows="4" @retry="retry">
        <div class="grid gap-4 md:grid-cols-2">
          <template v-for="(a, i) in list" :key="a.slug">
            <UiCard>
              <RouterLink :to="`/articles/${a.slug}`" class="flex min-h-touch flex-col gap-2">
                <h2 class="font-display text-title">{{ a.title }}</h2>
                <p class="text-body leading-relaxed text-text-soft">{{ a.summary }}</p>
                <span class="text-caption text-text-muted">{{ $t('وقت القراءة {n} د', { n: a.minutes }) }}</span>
              </RouterLink>
            </UiCard>
            <AdSlot v-if="i % 6 === 5 && i < list.length - 1" class="md:col-span-2" />
          </template>
        </div>
      </AsyncState>
    </main>
    <PublicFooter />
  </div>
</template>
