<template>
  <!-- [Sprint 81, the simulator] The stadium language: glass cards, the rating badge on every club, the choices from
       .ui-choice, and the match-up bar always in sight with the one gold button (the page used to end below the fold). -->
  <div class="flex flex-col gap-5">
    <div>
      <h1 class="font-display text-3xl font-extrabold">{{ $t('مباراة في المحاكي') }}</h1>
      <p class="mt-1 text-text-muted">{{ $t('اختر ناديين حقيقيين، وحدد من يدير كل فريق، ثم شاهد المباراة وأدرها.') }}</p>
    </div>

    <div role="radiogroup" :aria-label="$t('نوع المباراة')" class="grid grid-cols-2 gap-3">
      <button
        v-for="m in modes"
        :key="m.v"
        type="button"
        role="radio"
        :aria-checked="settings.mode === m.v"
        class="sim-mode glass glow flex min-h-20 flex-col items-start gap-1 rounded-lg p-4 text-start"
        @click="m.v === 'live' ? router.push({ name: 'sim-room-new' }) : (settings.mode = m.v)"
      >
        <span class="flex items-center gap-2 font-display text-lg font-extrabold">
          <Icon :name="m.icon" :size="20" class="sim-mode-icon" />{{ $t(m.label) }}
        </span>
        <span class="text-xs text-text-muted">{{ $t(m.hint) }}</span>
      </button>
    </div>

    <p v-if="error" class="rounded-lg bg-live/15 px-4 py-3 text-sm text-danger">{{ $t(error) }}</p>

    <div class="grid gap-4 md:grid-cols-2">
      <UiCard v-for="side in sides" :key="side" :aria-label="side === 'home' ? $t('الفريق الأول') : $t('الفريق الثاني')">
        <div class="flex items-center justify-between text-sm">
          <span class="font-bold text-gold">{{ side === 'home' ? $t('الفريق 1 · صاحب الأرض') : $t('الفريق 2 · الضيف') }}</span>
        </div>
        <div class="flex gap-2">
          <label class="sr-only" :for="`league-${side}`">{{ $t('الدوري') }}</label>
          <select
            :id="`league-${side}`"
            v-model="pick[side].league"
            class="h-touch min-w-0 flex-1 rounded-md border border-text/10 bg-surface-sunk px-3"
            @change="search(side)"
          >
            <option value="">{{ $t('كل الدوريات') }}</option>
            <option v-for="l in leagues" :key="l.name" :value="l.name">{{ $nm(l.name) }} ({{ l.clubs }})</option>
          </select>
          <label class="sr-only" :for="`q-${side}`">{{ $t('ابحث عن نادٍ') }}</label>
          <input
            :id="`q-${side}`"
            v-model="pick[side].q"
            type="search"
            :placeholder="$t('ابحث عن نادٍ')"
            class="h-touch w-36 rounded-md border border-text/10 bg-surface-sunk px-3"
            @input="search(side)"
          />
        </div>
        <div class="flex max-h-44 flex-col gap-1 overflow-y-auto pe-1">
          <button
            v-for="c in pick[side].results"
            :key="c.id"
            type="button"
            class="sim-club flex min-h-touch items-center gap-3 rounded-md px-2 text-start"
            :aria-pressed="pick[side].club?.id === c.id"
            @click="choose(side, c)"
          >
            <Crest :logo="c.logo" :code="c.code" :primary="clubColors(c).primary" :secondary="clubColors(c).secondary" :size="28" />
            <span class="flex-1 truncate font-semibold">{{ $nm(c.name) }}</span>
            <span class="text-xs text-text-muted">{{ $ln(c.league_name) }}</span>
            <span class="ovr" :class="ovrTier(power(c))">{{ power(c).toFixed(1) }}</span>
          </button>
          <p v-if="!pick[side].results.length && leagues.length" class="py-4 text-center text-sm text-text-muted">
            {{ $t('لا نتائج، جرّب اسماً آخر أو كل الدوريات') }}
          </p>
        </div>

        <div v-if="pick[side].club" class="flex flex-col gap-3 rounded-lg bg-surface-sunk p-3">
          <div class="flex items-center gap-3">
            <Crest
              :logo="pick[side].club!.logo"
              :code="pick[side].club!.code"
              :primary="clubColors(pick[side].club!).primary"
              :secondary="clubColors(pick[side].club!).secondary"
              :size="44"
            />
            <div class="min-w-0 flex-1">
              <div class="truncate font-display text-xl font-extrabold">{{ $nm(pick[side].club!.name) }}</div>
              <div class="text-sm text-text-soft" dir="ltr">{{ pick[side].squad?.formation ?? '…' }}</div>
            </div>
            <span class="ovr" :class="ovrTier(power(pick[side].club!))">{{ power(pick[side].club!).toFixed(1) }}</span>
          </div>
          <div v-if="pick[side].squad" class="grid grid-cols-2 gap-x-3 gap-y-2">
            <div v-for="p in stars(side)" :key="p.id" class="flex min-w-0 items-center gap-2 text-xs">
              <span class="min-w-0 flex-1 truncate text-text-soft" dir="auto">{{ $nm(p.name) }}</span>
              <span class="stat-bar w-12" :class="{ 'is-top': p.ovr >= 85 }"><i :style="{ '--v': p.ovr + '%' }" /></span>
              <b class="w-6 font-numbers text-gold tabular-nums">{{ p.ovr }}</b>
            </div>
          </div>
          <div v-else class="pulse h-10 rounded-md bg-surface" aria-hidden="true" />
        </div>

        <div class="grid grid-cols-2 gap-2">
          <div
            v-if="settings.mode === 'solo'"
            role="radiogroup"
            :aria-label="$t('من يدير {v0}', { v0: side === 'home' ? $t('الفريق الأول') : $t('الفريق الثاني') })"
            class="grid grid-cols-2 gap-1 rounded-md bg-surface-sunk p-1"
          >
            <button
              v-for="c in controls"
              :key="c.v"
              type="button"
              role="radio"
              :aria-checked="pick[side].control === c.v"
              class="ui-choice text-sm"
              @click="pick[side].control = c.v"
            >
              {{ $t(c.label) }}
            </button>
          </div>
          <label class="sr-only" :for="`plan-${side}`">{{ $t('خطة اللعب') }}</label>
          <select :id="`plan-${side}`" v-model="pick[side].plan" class="h-12 rounded-md border border-text/10 bg-surface-sunk px-3 text-sm">
            <option v-for="p in plans" :key="p.v" :value="p.v">{{ $t(p.label) }}</option>
          </select>
        </div>
      </UiCard>
    </div>

    <UiCard :aria-label="$t('إعدادات المباراة')">
      <div class="grid gap-4 md:grid-cols-3">
        <div v-for="g in groups.filter((g) => settings.mode === 'solo' || g.key !== 'speed')" :key="g.key" class="flex flex-col gap-2">
          <span class="text-sm text-text-soft">{{ $t(g.label) }}</span>
          <div role="radiogroup" :aria-label="$t(g.label)" class="flex gap-1 rounded-md bg-surface-sunk p-1">
            <button
              v-for="o in g.options"
              :key="String(o.v)"
              type="button"
              role="radio"
              :aria-checked="settings[g.key] === o.v"
              class="ui-choice flex-1 px-1 text-sm"
              @click="settings[g.key] = o.v"
            >
              {{ $t(o.label) }}
            </button>
          </div>
        </div>
        <div class="flex flex-col gap-2">
          <label for="seed" class="text-sm text-text-soft">{{ $t('البذرة (نفس البذرة = نفس المباراة)') }}</label>
          <div class="flex gap-1">
            <input
              id="seed"
              v-model.number="settings.seed"
              type="number"
              min="1"
              dir="ltr"
              class="h-touch min-w-0 flex-1 rounded-md border border-text/10 bg-surface-sunk px-3 font-numbers text-xl tabular-nums"
            />
            <UiButton variant="quiet" size="sm" @click="settings.seed = Math.floor(Math.random() * 999999) + 1">
              {{ $t('عشوائية') }}
            </UiButton>
          </div>
        </div>
      </div>
    </UiCard>

    <!-- The match-up, always in sight: the two clubs, their strength side by side, and the kick-off. -->
    <div class="sim-bar glass sticky bottom-0 z-10 flex flex-wrap items-center gap-3 rounded-lg p-3" :aria-label="$t('المواجهة')">
      <div class="flex min-w-0 flex-1 items-center gap-2">
        <template v-for="(side, i) in sides" :key="side">
          <span v-if="i === 1" class="sim-vs font-numbers text-xl font-extrabold" aria-hidden="true">VS</span>
          <span class="flex min-w-0 flex-1 items-center gap-2" :class="i === 1 ? 'flex-row-reverse text-end' : ''">
            <Crest
              v-if="pick[side].club"
              :logo="pick[side].club!.logo"
              :code="pick[side].club!.code"
              :primary="clubColors(pick[side].club!).primary"
              :secondary="clubColors(pick[side].club!).secondary"
              :size="32"
            />
            <span class="min-w-0 truncate font-bold">{{ pick[side].club ? $nm(pick[side].club!.name) : '—' }}</span>
          </span>
        </template>
      </div>
      <div v-if="pick.home.club && pick.away.club" class="hidden w-40 flex-col gap-1 sm:flex" :aria-label="$t('القوة')">
        <span class="flex justify-between font-numbers text-sm tabular-nums"
          ><b>{{ power(pick.home.club).toFixed(1) }}</b
          ><small class="text-text-muted">{{ $t('القوة') }}</small
          ><b>{{ power(pick.away.club).toFixed(1) }}</b></span
        >
        <span class="sim-duel" :style="{ '--h': share + '%' }"><i /></span>
      </div>
      <div class="flex items-center gap-3">
        <span v-if="notReady" class="text-sm font-bold text-warning">{{ $t(notReady) }}</span>
        <span v-else class="hidden text-xs text-text-muted lg:inline">{{ $t('حوالي 7 دقائق بسرعة ×1') }}</span>
        <UiButton :disabled="!ready" :loading="busy" @click="start">
          <Icon name="play" :size="18" />{{ busy ? $t('جارٍ التجهيز...') : $t('ابدأ المباراة') }}
        </UiButton>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import Crest from '../components/Crest.vue'
import Icon from '../components/Icon.vue'
import UiButton from '../components/ui/UiButton.vue'
import UiCard from '../components/ui/UiCard.vue'
import { ovrTier } from '../lib/format'
import { clubColors, seats, sim, type Club, type Side } from '../api/sim'

const router = useRouter()
const sides: Side[] = ['home', 'away']
const leagues = ref<{ name: string; clubs: number }[]>([])
const error = ref('')
const busy = ref(false)
const controls = [
  { v: 'me', label: 'أنا' },
  { v: 'cpu', label: 'الحاسوب' },
] as const
const plans = [
  { v: 'passing', label: 'تمريرات' },
  { v: 'wings', label: 'الأجنحة' },
  { v: 'counter', label: 'هجوم مرتد' },
  { v: 'long', label: 'كرات طويلة' },
  { v: 'shots', label: 'تسديد من بعيد' },
]
const blank = () => ({
  league: '',
  q: '',
  results: [] as Club[],
  club: null as Club | null,
  squad: null as any,
  control: 'cpu' as 'me' | 'cpu',
  plan: 'passing',
})
const pick = reactive({ home: { ...blank(), control: 'me' as 'me' | 'cpu' }, away: blank() })
const settings = reactive<Record<string, any>>({
  mode: 'solo',
  referee: 2,
  competition: 'league',
  venue: 'home',
  speed: 1,
  seed: Math.floor(Math.random() * 999999) + 1,
})
const modes = [
  { v: 'solo', label: 'ضد الحاسوب', hint: 'على هذا الجهاز، مع السرعة والإيقاف والتخطي', icon: 'stadium' },
  { v: 'live', label: 'ضد صديق', hint: 'غرفة: تكتب اسمك وتختار فريقك، وصديقك كذلك من جهازه', icon: 'friendly' },
] as const
const groups = [
  {
    key: 'referee',
    label: 'الحكم',
    options: [
      { v: 0, label: 'متساهل جداً' },
      { v: 1, label: 'متساهل' },
      { v: 2, label: 'متوسط' },
      { v: 3, label: 'صارم' },
      { v: 4, label: 'صارم جداً' },
    ],
  },
  {
    key: 'competition',
    label: 'المسابقة',
    options: [
      { v: 'league', label: 'دوري' },
      { v: 'cup', label: 'كأس' },
    ],
  },
  {
    key: 'venue',
    label: 'الملعب',
    options: [
      { v: 'home', label: 'أرض الفريق 1' },
      { v: 'neutral', label: 'محايد' },
    ],
  },
  {
    key: 'speed',
    label: 'السرعة',
    options: [
      { v: 1, label: '×1' },
      { v: 2, label: '×2' },
      { v: 4, label: '×4' },
    ],
  },
]
const ready = computed(() => pick.home.club && pick.away.club && pick.home.club.id !== pick.away.club.id)
const notReady = computed(() =>
  !pick.home.club || !pick.away.club
    ? 'اختر نادياً لكل فريق من القائمتين.'
    : pick.home.club.id === pick.away.club.id
      ? 'اختر ناديين مختلفين.'
      : '',
)

/** A club's strength on the rating scale (85.0), as the list and the match-up bar show it. */
const power = (c: Club) => (c.strength_cp ?? 0) / 100
/** The home side's share of the two strengths, for the duel bar (50 when either is missing). */
const share = computed(() => {
  const h = pick.home.club ? power(pick.home.club) : 0
  const a = pick.away.club ? power(pick.away.club) : 0
  return h + a ? Math.round((h / (h + a)) * 100) : 50
})

const timers: Record<Side, number> = { home: 0, away: 0 }
async function load(side: Side) {
  try {
    pick[side].results = await sim.clubs({ q: pick[side].q, league: pick[side].league })
  } catch (e: any) {
    error.value = e.message
  }
}
function search(side: Side) {
  clearTimeout(timers[side])
  timers[side] = window.setTimeout(() => load(side), 200)
}

async function choose(side: Side, club: Club) {
  pick[side].club = club
  pick[side].squad = null
  try {
    pick[side].squad = await sim.squad(club.id)
  } catch (e: any) {
    error.value = e.message
  }
}

function stars(side: Side) {
  const s = pick[side].squad
  if (!s) return []
  return s.players
    .filter((p: any) => s.starters.includes(p.id))
    .sort((a: any, b: any) => b.ovr - a.ovr)
    .slice(0, 4)
}

async function start() {
  busy.value = true
  error.value = ''
  try {
    const match = await sim.create({
      home_id: pick.home.club!.id,
      away_id: pick.away.club!.id,
      seed: settings.seed,
      referee: settings.referee,
      competition: settings.competition,
      venue: settings.venue,
      mode: settings.mode,
      control: { home: pick.home.control, away: pick.away.control },
      home: { tactics: { plan: pick.home.plan } },
      away: { tactics: { plan: pick.away.plan } },
    })
    // A live match: this device holds home; the away seat goes in the friend's link.
    if (match.seats) {
      seats.set(match.id, match.seats.home)
      seats.set(`${match.id}.friend`, match.seats.away)
    }
    router.push({ name: 'sim-match', params: { id: match.id }, query: settings.mode === 'live' ? {} : { speed: settings.speed } })
  } catch (e: any) {
    error.value = e.message
    busy.value = false
  }
}

onMounted(async () => {
  try {
    leagues.value = await sim.leagues()
    if (!leagues.value.length) error.value = 'لا توجد أندية في قاعدة البيانات. شغّل من مجلد backend: php artisan data:import'
    pick.home.league = leagues.value[0]?.name ?? ''
    pick.away.league = pick.home.league
    await Promise.all([load('home'), load('away')])
    // Start with the league's two strongest clubs so the match can begin at once.
    const [a, b] = pick.home.results
    await Promise.all([a && choose('home', a), b && choose('away', b)])
  } catch (e: any) {
    error.value = 'تعذر الاتصال بالـ API. شغّل composer dev من مجلد backend.'
  }
})
</script>

<style scoped>
.sim-mode {
  border: 2px solid transparent;
}
.sim-mode[aria-checked='true'] {
  border-color: var(--color-brand);
  box-shadow: 0 0 var(--glow-blur) color-mix(in srgb, var(--color-brand) var(--glow-alpha), transparent);
}
.sim-mode-icon {
  color: var(--color-text-muted);
}
.sim-mode[aria-checked='true'] .sim-mode-icon {
  color: var(--color-brand-light);
}
.sim-club:hover {
  background: var(--color-surface-raised);
}
.sim-club[aria-pressed='true'] {
  background: color-mix(in srgb, var(--color-brand) 14%, transparent);
  box-shadow: inset 0 0 0 1px var(--color-brand);
}
.sim-vs {
  font-style: italic;
  color: var(--ink-gold);
}
.sim-bar {
  box-shadow: var(--shadow-overlay);
}
/* The two strengths as one bar: home from the inline start, away the rest. */
.sim-duel {
  display: block;
  height: 6px;
  overflow: hidden;
  border-radius: var(--radius-pill);
  background: var(--color-live);
}
.sim-duel > i {
  display: block;
  width: var(--h);
  height: 100%;
  background: var(--color-brand);
  transition: width var(--duration-slow) var(--ease-soft);
}
</style>
