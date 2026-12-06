// [Sprint 20 W2 to W5, W7] The club board of the slot the coach is in: one request (B1) for the board, the top bar's
// money, timers and to-do list, and the missed matches' count. Fetched on entering a slot, on each move between its
// screens (at most once every 20 seconds), and every minute while the page is visible.
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { api } from '../api/client'
import type { components } from '../api/schema'

export type Board = components['schemas']['ClubBoard']

export const useBoard = defineStore('board', () => {
  const board = ref<Board | null>(null)
  const league = ref<number | null>(null)
  /** [Sprint 58 W7] The last load failed for a reason other than having no club here (the server, the network). */
  const error = ref(false)
  /** [Sprint 75 W1, WEB-01] A request is on its way: an empty board is a wait now, not «no club here». */
  const loading = ref(false)
  let fetched = 0
  let timer: ReturnType<typeof setInterval> | undefined
  // [Sprint 58] One request at a time per league: the shell and the club's screen asking together share it.
  let inflight: { league: number; done: Promise<void> } | null = null

  async function load(leagueId: number | null, force = false) {
    if (!leagueId) {
      board.value = null
      league.value = null
      pause()
      return
    }
    if (inflight?.league === leagueId) {
      // [Sprint 77 1.3] A forced reload (after a sale, a session…) must see the change: the request already on its
      // way may have left before it, so it is waited for and then asked again.
      if (!force) return inflight.done
      await inflight.done.catch(() => {})
      if (inflight?.league === leagueId) return inflight.done
    }
    if (!force && league.value === leagueId && Date.now() - fetched < 20000) return
    if (league.value !== leagueId) board.value = null
    league.value = leagueId
    fetched = Date.now()
    loading.value = true
    const done = (async () => {
      try {
        board.value = (await api.GET('/leagues/{league}/team/summary', { params: { path: { league: leagueId } } })).data ?? null
        error.value = false
      } catch (e) {
        // No club in this league (left, or not yet taken): no board. Anything else is an error the shell shows.
        const status = (e as { status?: number }).status ?? 0
        error.value = !(status >= 400 && status < 500)
        if (league.value === leagueId && !error.value) board.value = null
      }
    })()
    inflight = { league: leagueId, done }
    await done.finally(() => {
      if (inflight?.done !== done) return
      inflight = null
      loading.value = false
    })
    timer ??= setInterval(() => document.visibilityState === 'visible' && league.value && load(league.value, true), 60000)
  }

  /** [Sprint 58 W6, W-B06] Out of the club (or signed out): the minute's refresh stops; the board stays for its return. */
  function pause() {
    clearInterval(timer)
    timer = undefined
  }

  // [X85] After a tap that changed something in this league (api/client.ts), the board again, once for a burst of taps.
  let soon: ReturnType<typeof setTimeout> | undefined
  if (typeof window !== 'undefined') {
    window.addEventListener('glm:league-changed', (e) => {
      if ((e as CustomEvent<number>).detail !== league.value) return
      clearTimeout(soon)
      soon = setTimeout(() => league.value && load(league.value, true), 400)
    })
  }

  return { board, league, error, loading, load, pause, refresh: () => load(league.value, true) }
})
