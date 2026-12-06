<script setup lang="ts">
// [Sprint 76] An article's or a page's body from the server (App\Content\Articles::blocks): headings, paragraphs and
// list items, the items of a run drawn as one list. The same words the server writes into the HTML for the crawlers.
import { computed } from 'vue'

type Block = { type: 'h' | 'p' | 'li'; text: string }
const props = defineProps<{ blocks: Block[] }>()
const groups = computed(() => {
  const out: { type: 'h' | 'p' | 'ul'; text?: string; items?: string[] }[] = []
  for (const b of props.blocks) {
    const last = out[out.length - 1]
    if (b.type === 'li') last?.type === 'ul' ? last.items!.push(b.text) : out.push({ type: 'ul', items: [b.text] })
    else out.push({ type: b.type, text: b.text })
  }
  return out
})
</script>

<template>
  <div class="flex flex-col gap-3 text-body leading-loose">
    <template v-for="(g, i) in groups" :key="i">
      <h2 v-if="g.type === 'h'" class="mt-3 font-display text-title text-gold">{{ g.text }}</h2>
      <ul v-else-if="g.type === 'ul'" class="flex list-disc flex-col gap-1.5 ps-6 text-text-soft">
        <li v-for="item in g.items" :key="item">{{ item }}</li>
      </ul>
      <p v-else class="text-text-soft">{{ g.text }}</p>
    </template>
  </div>
</template>
