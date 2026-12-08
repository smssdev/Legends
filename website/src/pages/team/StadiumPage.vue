<script setup lang="ts">
// The stadium (Sprint 29 W1, PLAN 2.9), per the WebStadium and MobileStadium drafts: the facts on top, then the
// three sections with their 3 × 5 parts (done gold, building green), each stage's effect, and the next part's
// start with its price. One part at a time; the countdown runs on the server's clock.
import SpendNote from '../../components/ui/SpendNote.vue'
import UiButton from '../../components/ui/UiButton.vue'
import TicketPrices from '../../components/TicketPrices.vue'
import { uuid } from '../../lib/uuid'
import AdReward from '../../components/ads/AdReward.vue'
import { intlLocale } from '../../lib/i18n'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { api, asApiError } from '../../api/client'
import type { components } from '../../api/schema'
import PriceTag from '../../components/ui/PriceTag.vue'
import { act, busy as isBusy } from '../../lib/action'
import { t } from '../../lib/i18n'
import { count, money } from '../../lib/format'
import { useWallet } from '../../stores/wallet'
import { currentLeague } from '../../lib/currentLeague'

type View = components['schemas']['StadiumView']
type Section = View['sections'][number]
// The "?" texts [X19].
const leagueId = ref<number | null>(null)
const v = ref<View | null>(null)
const loaded = ref(false)
const error = ref('')
const now = ref(Date.now())
let skew = 0
let tick = 0
const INFO: Record<string, { title: string; effect: string; icon: string }> = {
  seats: { title: 'التذاكر والمقاعد', effect: 'مقاعد أكثر ودخل أعلى من كل مباراة على أرضك', icon: 'M4 18V9l8-5 8 5v9M8 18v-5h8v5M4 18h16' },
  pitch: {
    title: 'أرضية الملعب',
    effect: 'فوق ميزة الأرض الأساسية لكل مباراة على أرضك',
    icon: 'M3 6h18v12H3zM12 6v12M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5',
  },
  training: { title: 'منشأة التدريب', effect: 'حتى +10% لكل مرحلة في سرعة كل جلسة تدريب', icon: 'M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12' },
}
const pct = (bp: number) => `+${(bp / 100).toLocaleString(intlLocale(), { maximumFractionDigits: 1 })}%`
function effect(s: Section, stage: number) {
  // Seats: the extra tickets of a home match; pitch: the extra home advantage; training: the most a session speeds up.
  if (s.section === 'seats') return `+${count(s.effects[stage]! - s.effects[0]!)}`
  return pct(s.effects[stage]!)
}
const left = computed(() => {
  if (!v.value?.building) return ''
  const sec = Math.max(0, Math.floor((new Date(v.value.building.ends_at).getTime() - now.value) / 1000))
  return [Math.floor(sec / 3600), Math.floor((sec % 3600) / 60), sec % 60].map((n) => String(n).padStart(2, '0')).join(':')
})
// Part n of a section (0..14): done, building, or empty.
function part(s: Section, n: number) {
  if (n < s.done) return 'bg-gold seg-on'
  if (v.value?.building?.section === s.section && n === s.done) return 'bg-success animate-pulse seg-build'
  return 'bg-text/10'
}

async function load() {
  try {
    leagueId.value ??= await currentLeague()
    if (leagueId.value) {
      const { data } = await api.GET('/leagues/{league}/stadium', { params: { path: { league: leagueId.value } } })
      v.value = data!
      skew = new Date(data!.now).getTime() - Date.now()
      now.value = Date.now() + skew
    }
  } catch (e) {
    error.value = asApiError(e).message
  }
  loaded.value = true
}

// [X87] Through lib/action: only the pressed button waits, the result in a toast, coins asked once from 10 up.
const start = (s: Section) =>
  act(
    `start:${s.section}`,
    () =>
      api.POST('/leagues/{league}/stadium', {
        params: { path: { league: leagueId.value! } },
        body: { section: s.section, idempotency_key: uuid() },
      }),
    {
      success: t('بدأ الجزء {v0} من المرحلة {v1} في {v2}.', { v0: s.next!.part, v1: s.next!.stage, v2: t(INFO[s.section]!.title) }),
      onError: (m) => (error.value = m),
    },
  ).then((r) => {
    if (r?.data) v.value = r.data
  })

// Finish the part now for coins [Sprint 34].
const wallet = useWallet()
const finish = () =>
  act('finish', () => api.POST('/leagues/{league}/stadium/finish', { params: { path: { league: leagueId.value! } } }), {
    success: t('اكتمل الجزء الآن.'),
    coins: wallet.price('finish_stadium_per_stage') * (v.value?.building?.stage ?? 1),
    onError: (m) => (error.value = m),
  }).then((r) => {
    if (r) {
      void load()
      wallet.load()
    }
  })

onMounted(() => {
  load()
  tick = window.setInterval(() => {
    now.value = Date.now() + skew
    if (v.value?.building && new Date(v.value.building.ends_at).getTime() <= now.value - 2000) load()
  }, 1000)
})
onBeforeUnmount(() => clearInterval(tick))
</script>

<template>
  <div class="flex flex-col gap-4">
    <header class="flex flex-wrap items-end gap-3">
      <div class="flex-1">
        <span class="flex flex-wrap items-center gap-1"
          ><h1 class="font-display text-3xl font-extrabold">{{ $t('الملعب') }}</h1></span
        >
      </div>
      <!-- [X85] The club's money is on the top bar, for this slot's club only. -->
    </header>
    <p v-if="error" class="rounded-lg bg-live/15 px-4 py-3 text-sm text-danger" role="alert">{{ $t(error) }}</p>
    <p v-if="!loaded" class="text-text-muted">{{ $t('جارٍ التحميل...') }}</p>
    <p v-else-if="!leagueId" class="rounded-xl ui-card p-6 text-text-muted">
      {{ $t('ليس لديك فريق بعد.') }} <RouterLink :to="{ name: 'leagues' }" class="font-bold text-gold">{{ $t('دورياتي') }}</RouterLink>
    </p>

    <template v-else-if="v">
      <section :aria-label="$t('الملعب الآن')" class="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div class="rounded-xl ui-card p-3">
          <span class="block text-xs text-text-muted">{{ $t('السعة') }}</span><b class="font-numbers text-2xl" dir="ltr">{{
            count(v.facts.capacity)
          }}</b>
        </div>
        <div class="rounded-xl ui-card p-3">
          <span class="block text-xs text-text-muted">{{ $t('ميزة الأرض') }}</span><b
            class="font-numbers text-2xl text-success"
            dir="ltr"
            >{{ pct(v.facts.home_bp) }}</b
          >
        </div>
        <div class="rounded-xl ui-card p-3">
          <span class="block text-xs text-text-muted">{{ $t('دخل التذاكر للمباراة') }}</span><b class="font-numbers text-2xl" dir="ltr">{{
            money(v.facts.tickets_per_match)
          }}</b>
        </div>
        <div class="rounded-xl ui-card p-3">
          <span class="block text-xs text-text-muted">{{ $t('الأجزاء المكتملة') }}</span><b
            class="font-numbers text-2xl text-gold"
            dir="ltr"
            >{{ v.facts.parts_done }} / {{ v.parts_total }}</b
          >
        </div>
      </section>
      <!-- [X61] The ticket price, here as in the finance screen. -->
      <section :aria-label="$t('التذاكر')" class="rounded-xl ui-card p-4">
        <TicketPrices
          :league-id="leagueId"
          :tickets="v.facts.tickets"
          @changed="
            (t) => {
              v!.facts.tickets = t
              v!.facts.tickets_per_match = t.per_match
            }
          "
        />
      </section>

      <section
        v-if="v.building"
        :aria-label="$t('يُبنى الآن')"
        class="flex flex-wrap items-center gap-3 rounded-xl border border-success/40 ui-card p-4"
      >
        <span class="flex-1"
          ><b class="block">{{ $t('يُبنى الآن: {v0}', { v0: INFO[v.building.section]!.title }) }}</b>
          <span class="text-sm text-text-muted">{{
            $t('الجزء {v0} من 5 في المرحلة {v1}', { v0: v.building.part, v1: v.building.stage })
          }}</span></span
        >
        <span class="text-end"
          ><span class="block text-xs text-text-muted">{{ $t('يكتمل بعد') }}</span
          ><b class="font-numbers text-2xl text-success" dir="ltr">{{ left }}</b></span
        >
        <button
          v-if="wallet.open(leagueId)"
          type="button"
          class="flex h-touch items-center gap-1 rounded-md bg-gold/15 px-3 text-sm font-bold text-gold"
          :disabled="isBusy('finish')"
          @click="finish"
        >
          {{ $t('أنهِ الآن ·') }} <PriceTag :amount="wallet.price('finish_stadium_per_stage') * v.building.stage" currency="coins" />
        </button>
        <!-- [Sprint 20 S4] A game ad cuts the part's time. -->
        <AdReward v-if="leagueId" :league-id="leagueId" item="stadium" :ads="v.building.ads" @done="load" />
      </section>

      <section :aria-label="$t('أقسام الملعب')" class="grid gap-3 lg:grid-cols-3">
        <article
          v-for="s in v.sections"
          :key="s.section"
          class="flex flex-col gap-3 rounded-xl ui-card p-4"
          :class="v.building?.section === s.section ? 'border border-success/50' : ''"
        >
          <div class="flex items-start gap-3">
            <span class="grid size-10 shrink-0 place-items-center rounded-lg bg-gold/15 text-gold">
              <svg
                viewBox="0 0 24 24"
                class="size-6"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path :d="INFO[s.section]!.icon" />
              </svg>
            </span>
            <span
              ><b class="block font-display text-lg">{{ $t(INFO[s.section]!.title) }}</b
              ><span class="text-sm text-text-muted">{{ $t(INFO[s.section]!.effect) }}</span></span
            >
          </div>
          <div v-for="st in [1, 2, 3]" :key="st" class="flex items-center gap-3">
            <span class="w-16 text-xs text-text-muted">{{ $t('المرحلة {v0}', { v0: st }) }}</span>
            <span
              class="flex flex-1 gap-1"
              role="img"
              :aria-label="$t('المرحلة {v0}: {v1} من 5', { v0: st, v1: Math.max(0, Math.min(5, s.done - (st - 1) * 5)) })"
            >
              <span v-for="p in 5" :key="p" class="h-2.5 flex-1 rounded-full" :class="part(s, (st - 1) * 5 + p - 1)" />
            </span>
            <span class="w-20 text-end font-numbers text-sm" :class="s.stage >= st ? 'text-gold' : 'text-text-muted'" dir="ltr">{{
              effect(s, st)
            }}</span>
          </div>
          <p class="text-sm text-text-muted">{{ $t('{v0} من 3 مراحل · {v1} من 15 جزءاً', { v0: s.stage, v1: s.done }) }}</p>
          <UiButton
            variant="brand"
            v-if="s.next"
            class="mt-auto"
            :disabled="isBusy(`start:${s.section}`) || !!v.building || s.next.cost > v.balance"
            @click="start(s)"
          >
            {{ $t('ابدأ الجزء التالي ·') }} <span class="font-numbers" dir="ltr">{{ money(s.next.cost) }}</span></UiButton
          >
          <SpendNote v-if="s.next?.quote" :quote="s.next.quote" />
          <p v-else class="mt-auto rounded-md bg-gold/15 py-3 text-center font-bold text-gold">{{ $t('القسم مكتمل') }}</p>
        </article>
      </section>
    </template>
  </div>
</template>

<style scoped>
/* [Sprint 81] A stage's built parts light up like the stand's floodlights; the part being built glows emerald. */
.seg-on {
  box-shadow: 0 0 8px color-mix(in srgb, var(--color-gold) 70%, transparent);
}
.seg-build {
  box-shadow: 0 0 10px var(--color-brand-light);
}
</style>
