<script setup lang="ts">
// [Sprint 80 U1, the owner's request 2026-12-06] The screens stay short: a long explanation lives in the Assistant
// Coach's guide (App\Assistant\Guide), and the screen keeps this chip, which opens him on that question.
import Icon from './Icon.vue'
import { useBot } from '../stores/bot'

const props = defineProps<{ q: string; label?: string }>()
const bot = useBot()
</script>

<template>
  <button type="button" class="ask-coach" @click="bot.explain($t(props.q))">
    <Icon name="bot" :size="16" />{{ $t(props.label ?? 'اشرح لي') }}
  </button>
</template>

<style scoped>
.ask-coach {
  display: inline-flex;
  min-height: var(--spacing-touch);
  align-items: center;
  gap: var(--space-xs);
  padding-inline: var(--space-sm);
  border-radius: 999px;
  font-size: var(--text-caption);
  font-weight: 700;
  color: var(--ink-brand-light);
}
.ask-coach:hover {
  background: color-mix(in srgb, var(--color-brand) 14%, transparent);
}
</style>
