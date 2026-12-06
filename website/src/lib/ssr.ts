type SsrEnvelope = { path: string; lang: string; data: unknown }

let consumed = false

/** Reads server-rendered JSON embedded in <script id="glm-ssr"> once when path and language match. */
export function takeSsr<T>(lang: string): T | undefined {
  if (consumed || typeof document === 'undefined' || typeof location === 'undefined') return undefined
  const el = document.getElementById('glm-ssr')
  if (!el?.textContent) return undefined
  consumed = true
  try {
    const parsed = JSON.parse(el.textContent) as SsrEnvelope
    const here = location.pathname.replace(/\/+$/, '') || '/'
    const target = parsed.path.replace(/\/+$/, '') || '/'
    if (parsed.lang !== lang || target !== here) return undefined
    return parsed.data as T
  } catch {
    return undefined
  }
}
