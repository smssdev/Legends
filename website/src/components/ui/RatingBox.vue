<script setup lang="ts">
// A rating in its box (design: 91 / 90 / 85). [Sprint 81 R3] The overall rating's badge of the collectible cards
// (.ovr in style.css): gold from 85, silver from 75, bronze under.
defineProps<{ value: number; size?: 'md' | 'lg' }>()
</script>

<template>
  <span
    class="ovr shrink-0"
    :class="[size === 'lg' ? 'size-16 text-3xl' : 'size-12 text-2xl', value >= 85 ? 'ovr-gold' : value >= 75 ? '' : 'ovr-bronze']"
    >{{ value }}</span
  >
</template>
