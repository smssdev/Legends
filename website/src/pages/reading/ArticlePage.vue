<script setup lang="ts">
// [Sprint 76 W2] One article: its title, date and reading time, its body, an ad after it (not in it), and three others
// of the same topic first. The server writes the same words into the HTML for the crawlers (App\Content\PublicPages).
import { ApiError, api } from '../../api/client'
import type { components } from '../../api/schema'
import ContentBlocks from '../../components/ContentBlocks.vue'
import PublicFooter from '../../components/PublicFooter.vue'
import PublicHeader from '../../components/PublicHeader.vue'
import AdSlot from '../../components/ads/AdSlot.vue'
import AsyncState from '../../components/ui/AsyncState.vue'
import UiButton from '../../components/ui/UiButton.vue'
import UiCard from '../../components/ui/UiCard.vue'
import { useAuth } from '../../stores/auth'
import { useReading } from './useReading'

type Article = components['schemas']['Article']
const props = defineProps<{ slug: string }>()
const auth = useAuth()
const { data, error, missing, retry } = useReading<Article>(
  async () => {
    let r
    try {
      r = await api.GET('/articles/{slug}', { params: { path: { slug: props.slug } } })
    } catch (e) {
      // [audit 3.4] The client throws on a 404: «not found», not an error box.
      if (e instanceof ApiError && e.status === 404) return undefined
      throw e
    }
    return r.data?.article
  },
  (a) => ({ title: a.title, description: a.summary }),
  () => props.slug,
  (ssr) => (ssr as { article?: Article })?.article,
)
</script>

<template>
  <div class="min-h-dvh bg-bg">
    <PublicHeader />
    <main class="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-8">
      <RouterLink to="/articles" class="flex min-h-touch items-center self-start text-caption font-bold text-text-muted">{{
        $t('كل المقالات')
      }}</RouterLink>
      <AsyncState
        :loading="!data && !error && !missing"
        :error="error"
        :empty="missing"
        skeleton="hero"
        empty-title="المقال غير موجود"
        :empty-cta="{ label: 'كل المقالات', to: '/articles' }"
        @retry="retry"
      >
        <article v-if="data" class="flex flex-col gap-4">
          <h1 class="ui-page-title font-display text-headline">{{ data.title }}</h1>
          <p class="text-caption text-text-muted">
            <time class="font-numbers" dir="ltr" :datetime="data.date">{{ data.date }}</time>
            · {{ $t('وقت القراءة {n} د', { n: data.minutes }) }}
          </p>
          <p class="text-body font-bold leading-relaxed">{{ data.summary }}</p>
          <ContentBlocks :blocks="data.body" />
        </article>
        <AdSlot />
        <section v-if="data?.related.length" class="flex flex-col gap-3" aria-labelledby="related">
          <h2 id="related" class="font-display text-title">{{ $t('اقرأ أيضاً') }}</h2>
          <div class="grid gap-3 md:grid-cols-3">
            <UiCard v-for="r in data.related" :key="r.slug">
              <RouterLink :to="`/articles/${r.slug}`" class="flex min-h-touch flex-col gap-1">
                <b>{{ r.title }}</b>
                <span class="text-caption text-text-muted">{{ $t('وقت القراءة {n} د', { n: r.minutes }) }}</span>
              </RouterLink>
            </UiCard>
          </div>
        </section>
        <UiCard v-if="!auth.user" class="items-center text-center">
          <b class="font-display text-title">{{ $t('جاهز لتجرب بنفسك؟') }}</b>
          <UiButton to="/register">{{ $t('ابدأ مجاناً') }}</UiButton>
        </UiCard>
      </AsyncState>
    </main>
    <PublicFooter />
  </div>
</template>
