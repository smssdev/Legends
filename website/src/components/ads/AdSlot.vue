<script setup lang="ts">
// [X57] One Google AdSense display unit, in a calm place of a screen (never in a match, nor beside its buttons, as
// Google's policy asks): nothing at all until the owner's account and unit are set on the server.
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { adsense, fill, type AdSenseConfig } from '../../lib/adsense'

const cfg = ref<AdSenseConfig | null>(null)
// [audit 3.1] A screen left while the script loads places no unit.
let gone = false
onBeforeUnmount(() => (gone = true))
onMounted(async () => {
  const c = await adsense()
  if (gone || !c?.slot) return
  cfg.value = c
  await nextTick()
  if (!gone) fill()
})
</script>

<template>
  <aside v-if="cfg?.slot" class="ad-slot flex flex-col gap-1" :aria-label="$t('إعلان')">
    <span class="text-[10px] uppercase tracking-wide text-text-muted">{{ $t('إعلان') }}</span>
    <ins
      class="adsbygoogle block min-h-[90px] w-full"
      :data-ad-client="cfg.client"
      :data-ad-slot="cfg.slot"
      data-ad-format="auto"
      data-full-width-responsive="true"
      :data-adtest="cfg.test ? 'on' : undefined"
    />
  </aside>
</template>
