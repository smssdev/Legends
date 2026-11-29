// [Sprint 76] A reading page's data from the API, again on a switch of language (the last one asked wins, as GuidePage):
// its state for AsyncState, and the tab's title and description set from it (lib/seo.ts leaves these pages' tags to them).
import { ref, watch, type Ref, type WatchSource } from 'vue'
import { locale } from '../../lib/i18n'
import { readingMeta } from '../../lib/seo'

export function useReading<T>(
  load: () => Promise<T | undefined>,
  meta: (data: T) => { title: string; description: string },
  source?: WatchSource,
) {
  const data = ref<T | null>(null) as Ref<T | null>
  const error = ref<string | null>(null)
  const missing = ref(false)
  let asked = 0
  async function run() {
    const mine = ++asked
    error.value = null
    missing.value = false
    try {
      const got = await load()
      if (mine !== asked) return
      if (got === undefined) {
        missing.value = true
        data.value = null
        return
      }
      data.value = got
      readingMeta(meta(got))
    } catch (e) {
      if (mine === asked) error.value = e instanceof Error ? e.message : String(e)
    }
  }
  watch(source ? [locale, source] : [locale], run, { immediate: true })
  return { data, error, missing, retry: run }
}
