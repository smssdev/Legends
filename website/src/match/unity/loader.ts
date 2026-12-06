// [Sprint 77 2.3] Unity's loader once per page: a scene mounted again (the next match, a replay) reuses it instead of
// adding the same <script> to the head each time. A loader that failed is forgotten, so a later mount tries again.
const loaders = new Map<string, Promise<void>>()

export function loadScript(src: string): Promise<void> {
  let loading = loaders.get(src)
  if (!loading) {
    loading = new Promise<void>((resolve, reject) => {
      const s = document.createElement('script')
      s.src = src
      s.async = true
      s.onload = () => resolve()
      s.onerror = () => {
        s.remove()
        loaders.delete(src)
        reject(new Error('loader'))
      }
      document.head.appendChild(s)
    })
    loaders.set(src, loading)
  }
  return loading
}
