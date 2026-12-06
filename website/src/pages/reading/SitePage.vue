<script setup lang="ts">
import { safeUrl } from '../../lib/safeUrl'
// [Sprint 76 W3] «من نحن» and «تواصل معنا» (App\Content\SitePages): who makes the game and how to reach us, the two
// pages Google AdSense looks for. The contact page lists the channels set on the server, each a link.
import { api } from '../../api/client'
import type { components } from '../../api/schema'
import ContentBlocks from '../../components/ContentBlocks.vue'
import PublicFooter from '../../components/PublicFooter.vue'
import PublicHeader from '../../components/PublicHeader.vue'
import AsyncState from '../../components/ui/AsyncState.vue'
import { useReading } from './useReading'

type Page = components['schemas']['SitePage']
const props = defineProps<{ name: 'about' | 'contact' }>()
const NAMES = { email: 'البريد', whatsapp: 'واتساب', telegram: 'تيليجرام' } as const
const { data, error, retry } = useReading<Page>(
  async () => (await api.GET('/pages/{name}', { params: { path: { name: props.name } } })).data?.page,
  (p) => ({ title: p.title, description: p.summary }),
  () => props.name,
  (ssr) => (ssr as { page?: Page })?.page,
)
</script>

<template>
  <div class="min-h-dvh bg-bg">
    <PublicHeader />
    <main class="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-8">
      <AsyncState :loading="!data && !error" :error="error" skeleton="hero" @retry="retry">
        <template v-if="data">
          <h1 class="ui-page-title font-display text-headline">{{ data.title }}</h1>
          <p class="text-body font-bold leading-relaxed">{{ data.summary }}</p>
          <ContentBlocks :blocks="data.body" />
          <ul v-if="data.channels?.length" class="flex flex-wrap gap-3">
            <li v-for="c in data.channels" :key="c.kind">
              <a
                v-if="safeUrl(c.url, ['mailto:', 'tel:'])"
                :href="safeUrl(c.url, ['mailto:', 'tel:']) ?? undefined"
                target="_blank"
                rel="noopener noreferrer"
                class="flex min-h-touch items-center gap-2 rounded-lg border border-text/15 px-4 font-bold hover:border-gold"
                >{{ $t(NAMES[c.kind]) }} · <span dir="ltr">{{ c.value }}</span></a
              >
            </li>
          </ul>
        </template>
      </AsyncState>
    </main>
    <PublicFooter />
  </div>
</template>
