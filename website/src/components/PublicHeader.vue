<script setup lang="ts">
// [X59] The top of the public pages (the guide, articles, about, contact, legal): brand home, core content navigation, language switch, and sign-in.
import BrandMark from './BrandMark.vue'
import LanguageSwitch from './LanguageSwitch.vue'
import { useAuth } from '../stores/auth'

const auth = useAuth()
</script>

<template>
  <header class="sticky top-0 z-10 border-b border-text/10 bg-bg/95 backdrop-blur">
    <div class="mx-auto flex max-w-5xl flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2">
      <RouterLink to="/" class="flex min-h-touch min-w-0 shrink items-center overflow-hidden" :aria-label="$t('الرئيسية')"
        ><BrandMark size="sm"
      /></RouterLink>
      <span class="flex-1" />
      <nav class="flex items-center gap-2 text-xs font-bold sm:gap-3 sm:text-sm" :aria-label="$t('روابط سريعة')">
        <RouterLink to="/guide" class="flex min-h-touch items-center whitespace-nowrap px-1.5 hover:text-gold">{{
          $t('طريقة اللعب')
        }}</RouterLink>
        <RouterLink to="/articles" class="flex min-h-touch items-center whitespace-nowrap px-1.5 hover:text-gold">{{
          $t('المقالات')
        }}</RouterLink>
        <RouterLink to="/about" class="hidden min-h-touch items-center whitespace-nowrap px-1.5 hover:text-gold sm:flex">{{
          $t('من نحن')
        }}</RouterLink>
      </nav>
      <LanguageSwitch />
      <RouterLink v-if="!auth.user" to="/login" class="flex h-touch shrink-0 items-center rounded-lg bg-gold px-4 font-bold text-on-gold">{{
        $t('دخول')
      }}</RouterLink>
    </div>
  </header>
</template>
