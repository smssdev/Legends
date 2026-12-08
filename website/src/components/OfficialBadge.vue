<script setup lang="ts">
// The developers' accounts (Owner-Sizar, Owner-Suliman) wear this next to their name everywhere [X11].
</script>

<template>
  <span
    class="inline-flex items-center gap-1 rounded-pill bg-gold px-2 py-0.5 align-middle text-xs font-bold text-on-gold"
    :title="$t('حساب رسمي من فريق تطوير لعبة المدرب الأسطورة')"
  >
    <svg viewBox="0 0 24 24" class="size-3.5" fill="currentColor" aria-hidden="true">
      <path
        d="M12 2l2.4 2.1 3.2-.3.9 3.1 2.8 1.6-1 3 1 3-2.8 1.6-.9 3.1-3.2-.3L12 22l-2.4-2.1-3.2.3-.9-3.1-2.8-1.6 1-3-1-3 2.8-1.6.9-3.1 3.2.3z"
      />
      <path d="M10.5 15.2l-3-3 1.4-1.4 1.6 1.6 4.6-4.6 1.4 1.4z" fill="var(--color-gold)" />
    </svg>
    {{ $t('رسمي') }}
  </span>
</template>
