<script setup lang="ts">
// The splash screen [UP4]: GLM's emblem breathes while signed-in/root sessions connect (/bootstrap),
// while public reading pages open immediately without blocking visitors or search crawlers.
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { loaderSrc } from '../lib/i18n'
import { ApiError } from '../api/client'
import { boot, rebootSession } from '../lib/session'

const emit = defineEmits<{ done: [] }>()
const route = useRoute()
const READING_RE =
  /^\/(?:guide(?:\/|$)|articles(?:\/|$)|about\/?$|contact\/?$|privacy\/?$|terms\/?$|download\/?$|news(?:\/|$)|login\/?$|register\/?$)/

const bootEl = typeof document === 'undefined' ? null : document.getElementById('boot')
const overBoot = ref(!!bootEl)
function dropBoot(fade: boolean) {
  if (!bootEl) return
  overBoot.value = false
  if (!fade) return void bootEl.remove()
  bootEl.classList.add('is-gone')
  setTimeout(() => bootEl.remove(), 400)
}
const state = ref<'checking' | 'failed' | 'leaving'>('checking')
const MIN_MS = 650

function isPublicPage(): boolean {
  const path = typeof location !== 'undefined' ? location.pathname : route.path
  return Boolean(route.meta.reading) || READING_RE.test(path)
}

async function check() {
  if (isPublicPage()) {
    dropBoot(false)
    state.value = 'leaving'
    void boot().catch(() => {})
    emit('done')
    return
  }

  state.value = 'checking'
  const started = performance.now()
  let ok = false
  try {
    await Promise.race([boot(), new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 5000))])
    ok = true
  } catch (e) {
    ok = e instanceof ApiError && e.status > 0 && e.status < 500
    // [audit 3.4] A slow answer is still coming: the shared /bootstrap is not cut and asked again.
    if (!ok && !(e instanceof Error && e.message === 'timeout')) rebootSession()
  }
  const rest = MIN_MS - (performance.now() - started)
  if (rest > 0) await new Promise((r) => setTimeout(r, rest))
  // Never trap public pages (e.g. guest landing page /) behind a blocking error screen when bootstrap fails.
  if (!ok && route.meta.auth) {
    dropBoot(false)
    state.value = 'failed'
    return
  }
  dropBoot(true)
  state.value = 'leaving'
  setTimeout(() => emit('done'), 250)
}
onMounted(check)
</script>

<template>
  <div class="splash" :class="[state === 'leaving' ? 'is-leaving' : '', overBoot ? 'over-boot' : '']" role="status" aria-live="polite">
    <img
      v-if="!overBoot"
      :src="loaderSrc"
      alt="Game Legend Manager"
      class="splash-mark"
      :class="state === 'checking' ? 'is-turning' : ''"
      fetchpriority="high"
    />
    <template v-if="state === 'failed'">
      <p class="max-w-xs text-center text-sm leading-relaxed text-text-soft">
        {{ $t('تعذر الاتصال بالخادم، يرجى التحقق من اتصالك بالإنترنت') }}
      </p>
      <button type="button" class="h-touch rounded-lg bg-gold px-6 font-bold text-on-gold" @click="check">
        {{ $t('إعادة المحاولة') }}
      </button>
    </template>
    <span v-else class="sr-only">{{ $t('جارٍ الاتصال بالخادم...') }}</span>
  </div>
</template>

<style scoped>
.splash {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1.25rem;
  padding: 1rem;
  background: radial-gradient(
    circle at 50% 40%,
    color-mix(in srgb, var(--color-brand) 30%, var(--color-bg-deep)),
    var(--color-bg-deep) 70%
  );
  transition:
    opacity 0.25s ease,
    transform 0.25s ease;
}
.splash.is-leaving {
  opacity: 0;
  transform: scale(1.04);
  pointer-events: none;
}
.splash.over-boot {
  background: transparent;
}
.splash-mark {
  width: min(11rem, 45vw);
  height: auto;
}
.splash-mark.is-turning {
  animation: pulse 1.6s ease-in-out infinite;
}
@keyframes pulse {
  0%,
  100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.04);
  }
}
@media (prefers-reduced-motion: reduce) {
  .splash-mark.is-turning {
    animation: none;
  }
}
</style>
