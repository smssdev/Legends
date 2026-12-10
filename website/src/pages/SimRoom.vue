<template>
  <!-- [X117] The room in the stadium language: glass cards, the rating badge on every club, the chosen club lit emerald,
       and the host's wait as a match-up with an empty seat across. -->
  <main class="mx-auto flex min-h-dvh max-w-xl flex-col gap-5 px-4 py-5">
    <header class="flex items-center gap-3">
      <RouterLink to="/sim" class="flex items-center gap-2">
        <BrandMark />
      </RouterLink>
      <span class="rounded-pill bg-gold/15 px-3 py-1 text-sm font-bold text-gold">{{ $t('مباراة مع صديق') }}</span>
    </header>

    <p v-if="error" class="rounded-lg bg-live/15 px-4 py-3 text-sm text-danger">{{ $t(error) }}</p>

    <!-- The host waits: share the link, the match starts when the friend joins. -->
    <UiCard v-if="room && isHost" class="items-center text-center">
      <div class="room-duel" aria-hidden="true">
        <Crest
          :logo="room.host.club.logo"
          :code="room.host.club.code"
          :primary="clubColors(room.host.club).primary"
          :secondary="clubColors(room.host.club).secondary"
          :size="64"
        />
        <span class="room-vs font-numbers">VS</span>
        <span class="room-seat"><Icon name="friendly" :size="28" /></span>
      </div>
      <div>
        <div class="font-display text-2xl font-extrabold">{{ $nm(room.host.name) }} · {{ $nm(room.host.club.name) }}</div>
        <p class="mt-1 text-sm text-text-muted">{{ $t('أرسل الرابط لصديقك. حين يكتب اسمه ويختار فريقه تبدأ المباراة عندكما معاً.') }}</p>
      </div>
      <div class="flex w-full gap-2">
        <input
          :value="link"
          readonly
          dir="ltr"
          :aria-label="$t('رابط الغرفة')"
          class="h-touch min-w-0 flex-1 rounded-md border border-text/10 bg-surface-sunk px-3 text-xs"
          @focus="($event.target as HTMLInputElement).select()"
        />
        <UiButton :success="copied" @click="share"><Icon name="share" :size="18" />{{ copied ? $t('نُسخ') : $t('مشاركة') }}</UiButton>
      </div>
      <span class="flex items-center gap-2 text-sm text-text-soft" role="status"
        ><span class="room-wait" aria-hidden="true" />{{ $t('بانتظار صديقك...') }}</span
      >
    </UiCard>

    <!-- A full room on a device that did not join. -->
    <UiCard v-else-if="room && room.guest" class="items-center text-center">
      <div class="font-display text-xl font-extrabold">{{ $t('الغرفة ممتلئة') }}</div>
      <p class="text-sm text-text-muted">
        {{ $t('{v0} و{v1} يلعبان الآن. افتح غرفة جديدة لتلعب.', { v0: $nm(room.host.name), v1: $nm(room.guest.name) }) }}
      </p>
      <UiButton :to="{ name: 'sim-room-new' }">{{ $t('غرفة جديدة') }}</UiButton>
    </UiCard>

    <!-- Open a room (host) or join one (guest): a name and a club. -->
    <template v-else-if="!props.code || room">
      <div v-if="room" class="room-invite glass flex items-center gap-3 rounded-lg p-4">
        <Crest
          :logo="room.host.club.logo"
          :code="room.host.club.code"
          :primary="clubColors(room.host.club).primary"
          :secondary="clubColors(room.host.club).secondary"
          :size="48"
        />
        <div>
          <b class="font-display text-lg">{{ $nm(room.host.name) }}</b> {{ $t('يتحداك بفريق') }} <b>{{ $nm(room.host.club.name) }}</b>{{
            $t('. اكتب اسمك واختر فريقك.')
          }}
        </div>
      </div>
      <div v-else>
        <h1 class="font-display text-3xl font-extrabold">{{ $t('العب مع صديق') }}</h1>
        <p class="mt-1 text-text-muted">{{ $t('اكتب اسمك واختر فريقك، ثم أرسل الرابط لصديقك.') }}</p>
      </div>

      <label class="flex flex-col gap-1.5">
        <span class="text-sm font-bold">{{ $t('اسمك') }}</span>
        <input
          v-model="name"
          maxlength="24"
          autocomplete="nickname"
          class="h-touch rounded-md border border-text/10 bg-surface px-3 text-lg"
          :placeholder="$t('مثلاً: سليمان')"
        />
      </label>

      <UiCard :aria-label="$t('اختر فريقك')">
        <label class="sr-only" for="q">{{ $t('ابحث عن نادٍ') }}</label>
        <input
          id="q"
          v-model="q"
          type="search"
          :placeholder="$t('ابحث عن نادٍ: ريال، ليفربول، الهلال...')"
          class="h-touch rounded-md border border-text/10 bg-surface-sunk px-3"
          @input="search"
        />
        <div class="flex max-h-72 flex-col gap-1 overflow-y-auto pe-1">
          <button
            v-for="c in results.filter((c) => c.id !== room?.host.club.id)"
            :key="c.id"
            type="button"
            class="room-club flex min-h-touch items-center gap-3 rounded-md px-2 text-start"
            :aria-pressed="club?.id === c.id"
            @click="club = c"
          >
            <Crest :logo="c.logo" :code="c.code" :primary="clubColors(c).primary" :secondary="clubColors(c).secondary" :size="28" />
            <span class="flex-1 truncate font-semibold">{{ $nm(c.name) }}</span>
            <span class="text-xs text-text-muted">{{ $ln(c.league_name) }}</span>
            <span class="ovr" :class="ovrTier((c.strength_cp ?? 0) / 100)">{{ ((c.strength_cp ?? 0) / 100).toFixed(1) }}</span>
          </button>
          <p v-if="!results.length" class="py-4 text-center text-sm text-text-muted">
            {{ $t('لا نتائج، جرّب اسماً آخر أو كل الدوريات') }}
          </p>
        </div>
      </UiCard>

      <div class="room-go sticky bottom-3 flex flex-col gap-1">
        <UiButton block :disabled="!ready" :loading="busy" @click="go">
          {{ room ? $t('ادخل المباراة') : $t('افتح الغرفة') }}
        </UiButton>
        <p v-if="!ready" class="text-center text-xs text-text-muted">
          {{ name.trim().length < 2 ? $t('اكتب اسمك (حرفان على الأقل)') : $t('اختر فريقك') }}
        </p>
      </div>
    </template>
  </main>
</template>

<script setup lang="ts">
// A match between two friends (docs/MATCH_VIEW.md 8): the host opens a room with
// a name and a club and shares the link; the friend opens it, writes a name and
// picks another club, and the live match starts on both screens.
import { storage } from '../lib/storage'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import Crest from '../components/Crest.vue'
import Icon from '../components/Icon.vue'
import UiButton from '../components/ui/UiButton.vue'
import UiCard from '../components/ui/UiCard.vue'
import { ovrTier } from '../lib/format'
// The room is outside the game's frame, so it brings the stadium classes (.ovr) itself.
import '../styles/stadium.css'
import { clubColors, seats, sim, type Club, type Room } from '../api/sim'

// [Sprint 66 T2] The room's code from the link (named apart from the room itself, below).
const props = defineProps<{ code?: string }>()
const router = useRouter()
const room = ref<Room | null>(null)
const name = ref(read('name') ?? '')
const q = ref('')
const results = ref<Club[]>([])
const club = ref<Club | null>(null)
const busy = ref(false)
const error = ref('')
const copied = ref(false)
let timer = 0

// Which seat this device has in which room: kept in the browser, so a refresh keeps the seat.
const seat = computed(() => (props.code ? read(`room.${props.code}`) : null))
const isHost = computed(() => seat.value === 'host')
const ready = computed(() => name.value.trim().length >= 2 && !!club.value)
const link = computed(() => `${location.origin}/sim/room/${props.code}`)

function read(k: string) {
  try {
    return storage.get(k)
  } catch {
    return null
  }
}
function write(k: string, v: string) {
  try {
    storage.set(k, v)
  } catch {}
}

let searchTimer = 0
function search() {
  clearTimeout(searchTimer)
  searchTimer = window.setTimeout(async () => {
    try {
      results.value = await sim.clubs({ q: q.value })
    } catch (e: any) {
      error.value = e.message
    }
  }, 200)
}

async function go() {
  busy.value = true
  error.value = ''
  write('name', name.value.trim())
  try {
    if (!room.value) {
      const r = await sim.openRoom(name.value.trim(), club.value!.id)
      write(`room.${r.id}`, 'host')
      write(`roomseat.${r.id}`, r.seat!)
      await router.replace({ name: 'sim-room', params: { room: r.id } })
    } else {
      const r = await sim.joinRoom(room.value.id, name.value.trim(), club.value!.id)
      write(`room.${r.id}`, 'guest')
      seats.set(r.match_id!, r.seat!)
      await router.replace({ name: 'sim-match', params: { id: r.match_id! } })
    }
  } catch (e: any) {
    error.value = e.message
  } finally {
    busy.value = false
  }
}

async function load() {
  clearTimeout(timer)
  if (!props.code) {
    room.value = null
    return
  }
  try {
    room.value = await sim.room(props.code)
    // Both go to the match once it exists, each with his own seat: the host manages home, the guest away.
    if (room.value.match_id && seat.value) {
      const mine = read(`roomseat.${props.code}`)
      if (seat.value === 'host' && mine && !seats.get(room.value.match_id)) seats.set(room.value.match_id, mine)
      return router.replace({ name: 'sim-match', params: { id: room.value.match_id } })
    }
    if (isHost.value) timer = window.setTimeout(load, 1500)
  } catch (e: any) {
    error.value = e.message
  }
}

async function share() {
  try {
    if (navigator.share) await navigator.share({ title: 'Legends', text: `${name.value} يتحداك في Legends`, url: link.value })
    else await navigator.clipboard.writeText(link.value)
    copied.value = true
    window.setTimeout(() => (copied.value = false), 2000)
  } catch {
    /* the share sheet was closed */
  }
}

watch(() => props.code, load)
onMounted(() => {
  load()
  search()
})
onBeforeUnmount(() => clearTimeout(timer))
</script>

<style scoped>
.room-duel {
  display: flex;
  align-items: center;
  gap: var(--space-lg);
}
.room-vs {
  font-size: var(--text-display);
  font-style: italic;
  font-weight: 800;
  color: var(--ink-gold);
}
/* The friend's seat, empty until he joins: a dashed crest-sized ring breathing. */
.room-seat {
  display: grid;
  width: 64px;
  height: 64px;
  place-items: center;
  border: 2px dashed color-mix(in srgb, var(--color-text) 35%, transparent);
  border-radius: 50%;
  color: var(--color-text-muted);
  animation: room-breathe 1.6s ease-in-out infinite;
}
.room-wait {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--color-brand);
  animation: room-breathe 1.2s ease-in-out infinite;
}
@keyframes room-breathe {
  50% {
    opacity: 0.45;
    transform: scale(0.92);
  }
}
.room-invite {
  border: 1px solid color-mix(in srgb, var(--color-gold) 40%, transparent);
}
.room-club:hover {
  background: var(--color-surface-raised);
}
.room-club[aria-pressed='true'] {
  background: color-mix(in srgb, var(--color-brand) 14%, transparent);
  box-shadow: inset 0 0 0 1px var(--color-brand);
}
.room-go {
  padding: var(--space-sm);
  border-radius: var(--radius-lg);
  background: color-mix(in srgb, var(--color-bg) 85%, transparent);
}
@media (prefers-reduced-motion: reduce) {
  .room-seat,
  .room-wait {
    animation: none;
  }
}
</style>
