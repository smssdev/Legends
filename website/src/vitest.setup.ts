import { Window } from 'happy-dom'

// Node 25+ exposes a globalThis.localStorage/sessionStorage getter that returns undefined without
// --localstorage-file, causing Vitest's happy-dom setup to skip overwriting them.
if (typeof globalThis.localStorage === 'undefined' || typeof globalThis.sessionStorage === 'undefined') {
  const win = new Window()
  for (const key of ['localStorage', 'sessionStorage'] as const) {
    if (typeof globalThis[key] === 'undefined') {
      Object.defineProperty(globalThis, key, {
        value: win[key],
        configurable: true,
        writable: true,
      })
    }
    if (typeof window !== 'undefined' && typeof window[key] === 'undefined') {
      Object.defineProperty(window, key, {
        value: win[key],
        configurable: true,
        writable: true,
      })
    }
  }
}
