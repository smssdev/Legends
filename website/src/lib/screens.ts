// [Sprint 87 F1] The painted screens outside the match (public/sim/screens/<name>.webp): the loading picture (S0), the
// result at full time (win, loss, draw), the visitor's page (landing, 21:9) and the trophy. Width and height of each
// painted file, from tools/art/stage.py --plain; a name not here is not painted yet and its place keeps today's look.
import type { Tier } from '../match/perf'

export type Screen = 'loading' | 'win' | 'loss' | 'draw' | 'landing' | 'trophy'
export const SCREENS: Partial<Record<Screen, readonly [number, number]>> = {
  loading: [1024, 576],
  win: [663, 370],
  loss: [663, 370],
  draw: [663, 369],
  trophy: [800, 450],
  landing: [1200, 514],
}

/** A painted screen's file, null where not painted, and none on the weak tier (it keeps today's look). */
export function screenSrc(name: Screen | null | undefined, t: Tier = 'high', painted = SCREENS): string | null {
  if (!name || t === 'low' || !painted[name]) return null
  return `/sim/screens/${name}.webp`
}

type Score = { home: number; away: number }
/** [F2] The full-time picture for the coach of a side: the score the server sent, then its shootout. None for a
 * spectator (no side). */
export function outcomeOf(score: Score, shootout: Score | null | undefined, mine: 'home' | 'away' | null | undefined) {
  if (!mine) return null
  const other = mine === 'home' ? 'away' : 'home'
  const [a, b] = score.home === score.away && shootout ? [shootout[mine], shootout[other]] : [score[mine], score[other]]
  return a > b ? 'win' : a < b ? 'loss' : 'draw'
}
