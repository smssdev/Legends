<script setup lang="ts">
// [X59] The top of the public pages (the guide, the privacy policy, the terms): the brand home, the guide, the
// language, and the way in for a visitor. [Sprint 76] The articles beside the guide; on a phone held upright the brand
// gives way (min-w-0) so the way in stays on the screen.
import BrandMark from './BrandMark.vue'
import LanguageSwitch from './LanguageSwitch.vue'
import { useAuth } from '../stores/auth'

const auth = useAuth()
</script>

<template>
  <header class="sticky top-0 z-10 border-b border-text/10 bg-bg/95 backdrop-blur">
    <div class="mx-auto flex max-w-5xl items-center gap-3 px-4 py-2">
      <RouterLink to="/" class="flex min-h-touch min-w-0 shrink items-center overflow-hidden" :aria-label="$t('الرئيسية')"
        ><BrandMark size="sm"
      /></RouterLink>
      <span class="flex-1" />
      <RouterLink to="/guide" class="hidden min-h-touch items-center px-2 text-sm font-bold sm:flex">{{ $t('طريقة اللعب') }}</RouterLink>
      <RouterLink to="/articles" class="hidden min-h-touch items-center px-2 text-sm font-bold sm:flex">{{ $t('المقالات') }}</RouterLink>
      <LanguageSwitch />
      <RouterLink v-if="!auth.user" to="/login" class="flex h-touch shrink-0 items-center rounded-lg bg-gold px-4 font-bold text-on-gold">{{
        $t('دخول')
      }}</RouterLink>
    </div>
  </header>
</template>
