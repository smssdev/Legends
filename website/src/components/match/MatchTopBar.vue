<template>
  <!-- [Sprint 56 W7, Sprint 57 W2] The thin bar over the match: the way back, the live state (or the simulator's pace),
       and ⚙ (the view's settings). The score shows once, on the picture. -->
  <header class="match-top">
    <RouterLink :to="league ? '/match' : '/sim'" class="flex items-center gap-2">
      <BrandMark size="sm" />
    </RouterLink>
    <span v-if="!league" class="match-seed rounded-pill bg-gold/15 px-3 py-1 text-xs font-bold text-gold"
      >{{ $t('المحاكي · بذرة') }} <span class="font-numbers">{{ seed }}</span></span
    >
    <span v-if="rerun" class="rounded-pill bg-gold/15 px-3 py-1 text-xs font-bold text-gold">{{ $t('إعادة المباراة كاملة') }}</span>
    <div class="flex-1" />
    <template v-if="isLive">
      <!-- [Sprint 53 W2] The dot says how the minutes arrive: pushed (it beats), or asked for while the channel comes back. -->
      <span class="flex h-touch items-center gap-2 rounded-md bg-live/15 px-3 text-sm font-bold text-danger"
        ><span
          class="size-2 rounded-full"
          :class="league && !connected ? 'bg-warning' : 'bg-live'"
          :title="dotLabel"
          role="img"
          :aria-label="dotLabel"
        />{{ $t('مباشر · {v0}', { v0: mineName ? $t('تدير ') + mineName : $t('مشاهدة') }) }}</span
      >
      <button v-if="live.friendLink.value" type="button" class="h-touch rounded-md bg-surface px-3 text-sm" @click="live.share">
        {{ copied ? $t('نُسخ الرابط') : $t('رابط الصديق') }}
      </button>
    </template>
    <!-- [X117] The simulator's pace as a game HUD: play, the three speeds and the two skips, with their keys on a
         computer (Space, 1 2 4, the full stop for the moment). On a narrow phone the skips keep their icons and names. -->
    <div v-else class="match-pace" role="group" :aria-label="$t('سرعة المحاكاة')">
      <button
        type="button"
        class="match-play"
        :class="{ on: playing }"
        :aria-label="playing ? $t('إيقاف مؤقت') : $t('تشغيل')"
        :aria-keyshortcuts="'Space'"
        :title="(playing ? $t('إيقاف مؤقت') : $t('تشغيل')) + ' (Space)'"
        @click="player.togglePlay"
      >
        <Icon :name="playing ? 'pause' : 'play'" :size="18" />
      </button>
      <button
        v-for="s in [1, 2, 4]"
        :key="s"
        type="button"
        class="ui-choice min-w-11 px-2 font-numbers text-lg"
        :aria-pressed="speed === s"
        :aria-keyshortcuts="String(s)"
        :title="`×${s} (${s})`"
        dir="ltr"
        @click="speed = s"
      >
        ×{{ s }}
      </button>
      <button
        type="button"
        class="match-skip"
        :disabled="finished"
        :aria-label="$t('تخطَّ اللقطة')"
        aria-keyshortcuts="."
        :title="$t('تخطَّ اللقطة') + ' (.)'"
        @click="player.skipMoment"
      >
        <Icon name="skip" :size="18" /><span>{{ $t('تخطَّ اللقطة') }}</span>
      </button>
      <button
        type="button"
        class="match-skip"
        :disabled="skipping || finished"
        :aria-label="$t('تخطَّ للنهاية')"
        :title="$t('تخطَّ للنهاية')"
        @click="player.skip"
      >
        <Icon name="fast_forward" :size="18" /><span>{{ skipping ? '...' : $t('تخطَّ للنهاية') }}</span>
      </button>
    </div>
    <!-- [X113] The two views, the coach's to switch at any time: the cartoon, or the Unity scene (once it is on the server). -->
    <div v-if="viewing.unityBuild.value" class="flex items-center gap-1" role="group" :aria-label="$t('طريقة العرض')">
      <button
        v-for="v in VIEWS"
        :key="v.id"
        type="button"
        class="ui-choice px-3 text-sm"
        :aria-pressed="viewing.chosenView.value === v.id"
        @click="viewing.chosenView.value !== v.id && viewing.save({ match_view: v.id }).catch(() => {})"
      >
        {{ $t(v.name) }}
      </button>
    </div>
    <button type="button" class="match-btn" :aria-label="$t('إعدادات العرض')" :aria-expanded="settingsOpen" @click="emit('settings')">
      <Icon name="settings" :size="18" />
    </button>
  </header>
</template>

<script setup lang="ts">
import Icon from '../Icon.vue'
import { computed, onBeforeUnmount, onMounted } from 'vue'
import { t } from '../../lib/i18n'
import type { MatchPlayer } from '../../match/useMatchPlayer'
import type { LiveMatch } from '../../match/useLiveMatch'
import { useViewing } from '../../match/viewing'

const props = defineProps<{
  player: MatchPlayer
  live: LiveMatch
  league: boolean
  seed?: number
  mineName: string
  settingsOpen: boolean
}>()
const emit = defineEmits<{ settings: [] }>()
const viewing = useViewing()
const VIEWS = [
  { id: 'cartoon', name: 'كرتوني' },
  { id: 'unity', name: 'ثلاثي الأبعاد' },
] as const
const { playing, speed, finished, skipping, rerun, live: isLive } = props.player
const { copied } = props.live
const connected = props.live.sync.connected
// The simulator's keys on a computer (never while typing, never with a modifier, never in a live match).
function onKey(e: KeyboardEvent) {
  if (isLive.value || e.ctrlKey || e.metaKey || e.altKey) return
  const el = e.target as HTMLElement | null
  if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(el.tagName))) return
  if (e.key === ' ') {
    e.preventDefault()
    props.player.togglePlay()
  } else if (['1', '2', '4'].includes(e.key)) speed.value = Number(e.key)
  else if (e.key === '.' && !finished.value) props.player.skipMoment()
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
const dotLabel = computed(() =>
  props.league ? (connected.value ? t('متصل بالبث المباشر') : t('نعيد الاتصال بالبث... المباراة مستمرة')) : undefined,
)
</script>

<style scoped>
.match-top {
  position: relative;
  z-index: 45;
  display: flex;
  min-height: 2.75rem;
  align-items: center;
  gap: var(--space-sm);
  padding: 2px var(--space-sm);
  background: color-mix(in srgb, var(--color-broadcast-tv) 92%, transparent);
}
/* The HUD's lit edge, as on the game's own bar (AppShell). */
.match-top::after {
  content: '';
  position: absolute;
  inset-inline: 20%;
  bottom: 0;
  height: 1px;
  background: linear-gradient(90deg, transparent, var(--color-brand), transparent);
  opacity: 0.7;
  pointer-events: none;
}
.match-pace {
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  border: 1px solid var(--glass-edge);
  border-radius: var(--radius-lg);
  background: var(--glass-fill);
}
.match-pace .ui-choice {
  min-height: 2.5rem;
}
.match-play {
  display: grid;
  width: var(--spacing-touch);
  height: var(--spacing-touch);
  place-items: center;
  border-radius: var(--radius-md);
  color: var(--color-text);
  background: var(--color-surface-raised);
}
/* Playing: the button lit emerald (the pitch is running). */
.match-play.on {
  color: var(--color-brand-light);
  box-shadow:
    inset 0 0 0 1px var(--color-brand),
    0 0 var(--glow-blur) color-mix(in srgb, var(--color-brand) var(--glow-alpha), transparent);
}
.match-skip {
  display: inline-flex;
  min-height: 2.5rem;
  align-items: center;
  gap: var(--space-xs);
  padding-inline: var(--space-sm);
  border-radius: var(--radius-md);
  font-size: var(--text-caption);
  color: var(--color-text-soft);
}
.match-skip:hover:not(:disabled) {
  color: var(--color-text);
  background: var(--color-surface-raised);
}
.match-skip:disabled {
  opacity: 0.4;
}
@media (max-width: 720px) {
  .match-skip span {
    display: none;
  }
}
.match-top :deep(.brand-words) {
  white-space: nowrap;
}
@media (max-width: 900px) {
  .match-top :deep(.brand-words),
  .match-seed {
    display: none !important;
  }
}
.match-top :deep(button) {
  white-space: nowrap;
}
.match-btn {
  display: grid;
  width: var(--spacing-touch);
  height: var(--spacing-touch);
  place-items: center;
  border-radius: var(--radius-lg);
  font-size: var(--text-title);
  background: color-mix(in srgb, var(--color-text) 10%, transparent);
}
</style>
