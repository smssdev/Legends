<script setup lang="ts">
// [Sprint 76 B1] A league's newspaper opened by its owner: a played round's results and stories, the team of the
// week, and the articles the owner published, by the names shown in the game (GET /news/{league}: no ids, no match
// links, nothing of the tactics). Any played round may be read; closed again, the page is «غير موجودة».
import { computed, ref } from 'vue'
import { ApiError, api } from '../../api/client'
import type { components } from '../../api/schema'
import PublicFooter from '../../components/PublicFooter.vue'
import PublicHeader from '../../components/PublicHeader.vue'
import AdSlot from '../../components/ads/AdSlot.vue'
import AsyncState from '../../components/ui/AsyncState.vue'
import UiCard from '../../components/ui/UiCard.vue'
import UiSelect from '../../components/ui/UiSelect.vue'
import { t } from '../../lib/i18n'
import { useReading } from './useReading'

type Paper = components['schemas']['PublicNewspaper']
type Player = { name: string; club: string; rating?: number }
const props = defineProps<{ id: string }>()
const round = ref<number | null>(null)
const { data, error, missing, retry } = useReading<Paper>(
  async () => {
    let r
    try {
      r = await api.GET('/news/{league}', {
        params: { path: { league: Number(props.id) }, query: round.value ? { round: round.value } : {} },
      })
    } catch (e) {
      // [audit 3.4] The client throws on a 404: «not found», not an error box.
      if (e instanceof ApiError && e.status === 404) return undefined
      throw e
    }
    return r.data
  },
  (p) => ({
    title: t('صحيفة {name}', { name: p.league.name }),
    description: t('أخبار دوري {name} على {template}: نتائج الجولات وقصصها وفريق الأسبوع ومقالات المدربين.', {
      name: p.league.name,
      template: p.league.template,
    }),
  }),
  () => [props.id, round.value],
  (ssr) => (round.value === null ? (ssr as Paper) : undefined),
)
const team = computed(() => ((data.value?.edition as { team?: Player[] } | null)?.team ?? []) as Player[])
const rounds = computed(() =>
  [...(data.value?.edition?.rounds ?? [])].reverse().map((r) => ({ value: String(r), label: t('الجولة {n}', { n: r }) })),
)
</script>

<template>
  <div class="min-h-dvh bg-bg">
    <PublicHeader />
    <main class="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-8">
      <RouterLink to="/news" class="flex min-h-touch items-center self-start text-caption font-bold text-text-muted">{{
        $t('صحف الدوريات')
      }}</RouterLink>
      <AsyncState
        :loading="!data && !error && !missing"
        :error="error"
        :empty="missing"
        skeleton="hero"
        empty-icon="news"
        empty-title="هذه الصحيفة ليست مفتوحة للجميع"
        :empty-cta="{ label: 'صحف الدوريات', to: '/news' }"
        @retry="retry"
      >
        <template v-if="data">
          <header class="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 class="ui-page-title font-display text-headline">{{ $t('صحيفة {name}', { name: data.league.name }) }}</h1>
              <p class="text-caption text-text-muted">{{ data.league.template }}</p>
            </div>
            <UiSelect
              v-if="rounds.length > 1"
              :model-value="String(round ?? data.edition?.round ?? '')"
              :options="rounds"
              label="الجولة"
              @update:model-value="(v: string) => (round = Number(v) || null)"
            />
          </header>
          <p v-if="!data.edition" class="text-body text-text-muted">{{ $t('لم تُلعب أي جولة بعد.') }}</p>
          <template v-else>
            <UiCard :title="t('نتائج الجولة {n}', { n: data.edition.round })">
              <ul class="flex flex-col gap-1.5">
                <li v-for="(r, i) in data.edition.results" :key="i" class="flex items-center justify-between gap-3 text-body">
                  <span class="min-w-0 flex-1 truncate">{{ r.home }}</span>
                  <b class="font-numbers" dir="ltr">{{ r.home_goals }} - {{ r.away_goals }}</b>
                  <span class="min-w-0 flex-1 truncate text-end">{{ r.away }}</span>
                </li>
              </ul>
            </UiCard>
            <article v-for="(s, i) in data.edition.stories" :key="i" class="flex flex-col gap-1">
              <h2 class="font-display text-title text-gold">{{ s.title }}</h2>
              <p v-if="s.text" class="text-body leading-relaxed text-text-soft">{{ s.text }}</p>
            </article>
            <UiCard v-if="team.length" title="فريق الأسبوع">
              <ul class="grid gap-1 md:grid-cols-2">
                <li v-for="p in team" :key="p.name + p.club" class="text-body">
                  <b>{{ p.name }}</b> <span class="text-text-muted">· {{ p.club }}</span>
                </li>
              </ul>
            </UiCard>
          </template>
          <AdSlot />
          <section v-if="data.articles.length" class="flex flex-col gap-4" aria-labelledby="paper-articles">
            <h2 id="paper-articles" class="font-display text-title">{{ $t('مقالات المدربين') }}</h2>
            <UiCard v-for="a in data.articles" :key="a.id">
              <h3 class="font-display text-title">{{ a.title }}</h3>
              <p class="text-caption text-text-muted">{{ $t('بقلم {name}', { name: a.author }) }}</p>
              <p class="whitespace-pre-line text-body leading-relaxed">{{ a.body }}</p>
            </UiCard>
          </section>
        </template>
      </AsyncState>
    </main>
    <PublicFooter />
  </div>
</template>
