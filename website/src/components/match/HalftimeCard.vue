<template>
  <!-- [Sprint 57 W2] The break over the picture: half-time, a coach's window [X42] or the final whistle, with the score,
       the countdown, the ready button [UP17], and what comes next. [X117] As a scoreboard: the two crests, the score,
       the coach's own result at the whistle, the countdown as a draining bar, and the buttons from the components. -->
  <div v-if="(halftime || finished || windowOn) && !highlighting" dir="rtl" class="break-veil">
    <div class="break-board glass" :class="outcome ? `is-${outcome}` : ''">
      <span class="text-sm font-bold text-gold">{{
        finished ? $t('نهاية المباراة') : windowOn ? $t('فترة توقف · الدقيقة {v0}', { v0: minute[0] }) : $t('الاستراحة')
      }}</span>
      <!-- Each team's goals beside its own crest (home at the inline start), so the order never depends on the language. -->
      <div class="break-score">
        <template v-for="s in ['home', 'away'] as const" :key="s">
          <span class="break-team" :style="{ order: s === 'home' ? 0 : 4 }">
            <Crest
              v-if="view"
              :logo="view.clubs[s].logo"
              :code="view.clubs[s].code"
              :primary="clubColors(view.clubs[s]).primary"
              :secondary="clubColors(view.clubs[s]).secondary"
              :size="52"
            />
            <b class="max-w-full truncate">{{ $nm(player.clubName(s)) }}</b>
          </span>
          <span class="font-numbers text-6xl tabular-nums" :style="{ order: s === 'home' ? 1 : 3 }">{{ score[s] }}</span>
        </template>
        <span class="font-numbers text-4xl text-text-muted" style="order: 2" aria-hidden="true">-</span>
      </div>
      <span v-if="shootout" class="text-sm text-text-soft">{{
        $t('ركلات الترجيح: {v0} - {v1}', { v0: shootout.home, v1: shootout.away })
      }}</span>
      <span v-if="outcome" class="break-result">{{ $t({ win: 'فوز', loss: 'خسارة', draw: 'تعادل' }[outcome]) }}</span>
      <template v-if="!finished && (halftime || windowOn) && halftimeLeft > 0">
        <span class="text-sm text-text-soft"
          >{{ halftime && !windowOn ? $t('الشوط الثاني بعد') : $t('تُستأنف المباراة بعد') }}
          <b class="font-numbers text-lg text-gold tabular-nums">{{ halftimeLeft }}</b>
          {{
            isLive ? (halftime && !windowOn ? $t('ثانية · غيّر خطتك الآن') : $t('ثانية · غيّر خطتك أو أجرِ تبديلاتك الآن')) : $t('ثانية')
          }}</span
        >
        <span class="break-clock" aria-hidden="true"><i :style="{ '--v': drain + '%' }" /></span>
      </template>
    </div>
    <div class="flex flex-wrap justify-center gap-2">
      <UiButton
        v-if="(halftime || windowOn) && isLive && league && mine"
        :variant="iAmReady ? 'quiet' : 'brand'"
        :disabled="iAmReady || readyBusy"
        @click="live.sayReady"
      >
        {{ iAmReady ? $t('مستعد، بانتظار الخصم') : $t('أنا مستعد') }}
      </UiButton>
      <UiButton v-if="(halftime || windowOn) && isLive && mine" @click="emit('coach')">{{ $t('لوحة المدرب') }}</UiButton>
      <UiButton v-if="halftime && !isLive" @click="player.endHalftime">
        <Icon name="whistle" :size="18" />{{ $t('ابدأ الشوط الثاني') }}
      </UiButton>
      <UiButton v-if="finished && !league" :to="{ name: 'sim-report', params: { id }, query: mine ? { side: mine } : {} }">
        <Icon name="chart" :size="18" />{{ $t('تقرير المباراة') }}
      </UiButton>
      <UiButton v-if="finished && league && mine" :to="{ name: 'league-report', params: { id } }">
        <Icon name="chart" :size="18" />{{ $t('تقرير المباراة') }}
      </UiButton>
      <UiButton v-if="finished && keyCount" variant="quiet" @click="player.highlights">
        <Icon name="play" :size="18" />{{ $t('ملخص المباراة · {v0} لقطة', { v0: keyCount }) }}
      </UiButton>
      <UiButton v-if="finished && league" variant="quiet" @click="emit('recap')">
        <Icon name="bolt" :size="18" />{{ $t('الملخص السريع') }}
      </UiButton>
      <UiButton v-if="finished && rerun" variant="quiet" @click="player.watchAgain">{{ $t('شاهدها من جديد') }}</UiButton>
      <UiButton v-if="finished && league" variant="quiet" to="/fixtures">{{ $t('مباريات الدوري') }}</UiButton>
      <UiButton v-if="finished && league" variant="quiet" to="/match">{{ $t('المباراة القادمة') }}</UiButton>
      <UiButton v-if="finished && !league" variant="quiet" to="/sim">{{ $t('مباراة جديدة') }}</UiButton>
    </div>
    <!-- The league's half-time: room kept for an advert (none in v1). -->
    <div
      v-if="halftime && league"
      class="flex h-24 w-full max-w-md items-center justify-center rounded-lg border border-dashed border-text/20 text-xs text-text-muted"
      aria-hidden="true"
    >
      {{ $t('مساحة إعلانية') }}
    </div>
  </div>
</template>

<script setup lang="ts">
import Icon from '../Icon.vue'
import Crest from '../Crest.vue'
import UiButton from '../ui/UiButton.vue'
import { computed, ref, watch } from 'vue'
import { outcomeOf } from '../../lib/screens'
import { clubColors, type Side } from '../../api/sim'
import type { MatchPlayer } from '../../match/useMatchPlayer'
import type { LiveMatch } from '../../match/useLiveMatch'

const props = defineProps<{ player: MatchPlayer; live: LiveMatch; league: boolean; id: string; mine: Side | null; keyCount: number }>()
const emit = defineEmits<{ coach: []; recap: [] }>()
const { view, halftime, finished, windowOn, highlighting, minute, score, shootout, halftimeLeft, rerun, live: isLive } = props.player
const { iAmReady, readyBusy } = props.live
/** The coach's own result at the whistle (none for a spectator), as the server's score and shoot-out say. */
const outcome = computed(() => (finished.value ? outcomeOf(score.value, shootout.value, props.mine) : null))
// The countdown as a bar draining from full: its length from the seconds left when the break began.
const startLeft = ref(0)
watch(
  [() => halftime.value || windowOn.value, halftimeLeft],
  ([on, left]) => (startLeft.value = on ? Math.max(startLeft.value, left) : 0),
  { immediate: true },
)
const drain = computed(() => (startLeft.value ? Math.max(0, Math.min(100, (halftimeLeft.value / startLeft.value) * 100)) : 0))
</script>

<style scoped>
.break-veil {
  position: absolute;
  inset: 0;
  z-index: 20;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: safe center;
  gap: var(--space-md);
  overflow-y: auto;
  padding: var(--space-md);
  text-align: center;
  background: color-mix(in srgb, var(--color-bg-deep) 85%, transparent);
}
.break-board {
  display: flex;
  width: min(100%, 34rem);
  flex-direction: column;
  align-items: center;
  gap: var(--space-sm);
  padding: var(--space-md) var(--space-lg);
  border-radius: var(--radius-lg);
}
.break-score {
  display: grid;
  width: 100%;
  grid-template-columns: minmax(0, 1fr) auto auto auto minmax(0, 1fr);
  align-items: center;
  gap: var(--space-md);
}
.break-team {
  display: flex;
  min-width: 0;
  flex-direction: column;
  align-items: center;
  gap: var(--space-xs);
}
.break-result {
  padding: 2px var(--space-md);
  border-radius: var(--radius-pill);
  font-weight: 700;
  color: var(--color-text-soft);
  background: color-mix(in srgb, var(--color-text) 10%, transparent);
}
.is-win {
  box-shadow: 0 0 var(--glow-blur) color-mix(in srgb, var(--color-brand) var(--glow-alpha), transparent);
}
.is-win .break-result {
  color: var(--color-on-gold);
  background: var(--color-gold);
}
.is-loss .break-result {
  color: var(--color-danger);
  background: color-mix(in srgb, var(--color-live) 18%, transparent);
}
.break-clock {
  display: block;
  width: 100%;
  height: 4px;
  overflow: hidden;
  border-radius: var(--radius-pill);
  background: color-mix(in srgb, var(--color-text) 10%, transparent);
}
.break-clock > i {
  display: block;
  width: var(--v);
  height: 100%;
  margin-inline-start: 0;
  background: var(--color-gold);
  transition: width 1s linear;
}
@media (max-height: 480px) {
  .break-veil {
    gap: var(--space-sm);
  }
  .break-board {
    padding: var(--space-sm) var(--space-md);
  }
  .break-board .text-6xl {
    font-size: var(--text-display);
  }
}
@media (prefers-reduced-motion: reduce) {
  .break-clock > i {
    transition: none;
  }
}
</style>
