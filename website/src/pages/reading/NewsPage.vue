<script setup lang="ts">
// [Sprint 76 B1] «صحف الدوريات»: the newspapers their leagues' owners opened to everyone, each with its game, its
// last round and its articles. A league stays off this list until its owner opens its newspaper (NewspaperPage).
import { api } from '../../api/client'
import type { components } from '../../api/schema'
import PublicFooter from '../../components/PublicFooter.vue'
import PublicHeader from '../../components/PublicHeader.vue'
import AsyncState from '../../components/ui/AsyncState.vue'
import UiCard from '../../components/ui/UiCard.vue'
import { t } from '../../lib/i18n'
import { useReading } from './useReading'

type Card = components['schemas']['PublicNewspaperCard']
const { data, error, retry } = useReading<Card[]>(
  async () => (await api.GET('/news')).data?.newspapers,
  () => ({
    title: t('صحف الدوريات'),
    description: t('صحف الدوريات التي فتحها أصحابها للجميع: نتائج كل جولة وأبرز قصصها وفريق الأسبوع ومقالات المدربين.'),
  }),
  undefined,
  (ssr) => (ssr as { newspapers?: Card[] })?.newspapers,
)
</script>

<template>
  <div class="min-h-dvh bg-bg">
    <PublicHeader />
    <main class="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-8">
      <header class="flex flex-col gap-2">
        <h1 class="ui-page-title font-display text-headline">{{ $t('صحف الدوريات') }}</h1>
        <p class="max-w-2xl text-body leading-relaxed text-text-soft">
          {{ $t('صحف الدوريات التي فتحها أصحابها للجميع: نتائج كل جولة وأبرز قصصها وفريق الأسبوع ومقالات المدربين.') }}
        </p>
      </header>
      <AsyncState
        :loading="!data && !error"
        :error="error"
        :empty="data?.length === 0"
        skeleton="row"
        :rows="4"
        empty-icon="news"
        empty-title="لا صحيفة مفتوحة بعد"
        empty-text="صاحب كل دوري يفتح صحيفته للجميع من صفحة الصحيفة في دوريه."
        @retry="retry"
      >
        <div class="grid gap-3 md:grid-cols-2">
          <UiCard v-for="n in data" :key="n.id">
            <RouterLink :to="`/news/${n.id}`" class="flex min-h-touch flex-col gap-1">
              <b class="font-display text-title">{{ n.name }}</b>
              <span class="text-caption text-text-muted">
                {{ n.template }} · {{ $t('الموسم {s}، الجولة {r}', { s: n.season, r: n.round }) }} ·
                {{ $t('{n} مقالاً', { n: n.articles }) }}
              </span>
            </RouterLink>
          </UiCard>
        </div>
      </AsyncState>
    </main>
    <PublicFooter />
  </div>
</template>
