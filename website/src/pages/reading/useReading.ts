// [Sprint 76] A reading page's data from SSR payload first (instant paint, crawler-safe) or API on navigation/locale switch.
import { ref, watch, type Ref, type WatchSource } from 'vue'
import { locale } from '../../lib/i18n'
import { readingMeta } from '../../lib/seo'
import { takeSsr } from '../../lib/ssr'

export function useReading<T>(
  load: () => Promise<T | undefined>,
  meta: (data: T) => { title: string; description: string },
  source?: WatchSource,
  extract?: (ssr: unknown) => T | undefined,
) {
  const data = ref<T | null>(null) as Ref<T | null>
  const error = ref<string | null>(null)
  const missing = ref(false)
  let asked = 0
  async function run() {
    const mine = ++asked
    error.value = null
    missing.value = false
    const preloaded = takeSsr<unknown>(locale.value)
    if (preloaded !== undefined) {
      const value = extract ? extract(preloaded) : (preloaded as T)
      if (value !== undefined) {
        data.value = value
        readingMeta(meta(value))
        return
      }
    }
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
