// [Sprint 83 S3-S5] The painted stadium behind every scene (the painted broadcast, sprints 82 to 87): which picture for
// the match's light and weather, where it goes in the scene's world so its grass lies under the code's boards, lines and
// goal, and whether it is decoded yet. The weak tier ('low') keeps the drawn stadium, and so does any picture not ready:
// a scene never waits for one, nor shows it half-loaded (Sprint 42 I1).
import type { Tier } from '../perf'

/** A painted stadium: its file's width, height and horizon (the row its grass begins), from tools/art/stage.py. */
export const BACKDROPS: Record<string, readonly [number, number, number]> = {
  night: [1344, 756, 516],
  'night-rain': [756, 433, 298],
  day: [756, 431, 295],
  'day-rain': [756, 431, 295],
  dusk: [864, 367, 256],
  'dusk-rain': [864, 375, 259],
}

export type Backdrop = { src: string; w: number; h: number; horizon: number }

/** The picture for a light (night, dusk or day) and the rain; the clear one of that light when its rainy one is not
 * painted yet (the code's rain still falls over it), none on the weak tier or when that light is not painted. */
export function backdropFor(light: string, rain: boolean, tier: Tier, painted = BACKDROPS): Backdrop | null {
  if (tier === 'low') return null
  const key = [rain && `${light}-rain`, light].find((k): k is string => !!k && !!painted[k])
  if (!key) return null
  const [w, h, horizon] = painted[key]!
  return { src: `/sim/stage/${key}.webp`, w, h, horizon }
}

// The scene's world (stage.ts): 640x340 on screen, with room around it for the camera (x -120..760, y -60..435). The
// grass begins under the boards at y 138, and down to y 370 is what any camera shows of it.
export const GRASS_TOP = 138,
  GRASS_SEEN = 370,
  WORLD = { x: -120, y: -60, w: 880 } as const

/** Where the picture goes in the world: scaled so its grass runs from GRASS_TOP to GRASS_SEEN, wider if it would not
 * cover the world's width or its top, centred on the goal. */
export function place(b: Backdrop) {
  const k = Math.max((GRASS_SEEN - GRASS_TOP) / (b.h - b.horizon), WORLD.w / b.w, (GRASS_TOP - WORLD.y) / b.horizon)
  const width = b.w * k,
    height = b.h * k
  return { x: 320 - width / 2, y: GRASS_TOP - b.horizon * k, width, height }
}

const ready = new Set<string>()
let current: Backdrop | null = null

/** The match's picture (MatchFeed sets it when the light, the rain or the tier changes), and its loading. */
export function setBackdrop(b: Backdrop | null, load: (src: string) => Promise<void> = decodeImage) {
  current = b
  if (!b || ready.has(b.src)) return Promise.resolve()
  return load(b.src)
    .then(() => {
      ready.add(b.src)
    })
    .catch(() => {})
}

/** The picture to draw now: the match's, once it is decoded. */
export const backdrop = () => (current && ready.has(current.src) ? current : null)

function decodeImage(src: string) {
  const img = new Image()
  img.src = src
  return img.decode()
}

// ---------------------------------------------------------------- [Sprint 84] the painted big moments
// A painted picture of the big moment in place of one of the director's cutaways, with that cutaway's name and length
// (director.ts, its golden vectors and Unity's plan do not change). Two versions of each (a and b, the match's seed
// picks); the moving side's to the right, so the away side's is mirrored.

/** The painted moments: width and height of each file (public/sim/moments/<id>.webp), from tools/art/stage.py --plain. */
export const MOMENTS: Record<string, readonly [number, number]> = {
  M01a: [665, 371],
  M02a: [665, 371],
  M03a: [665, 371],
  M04a: [665, 371],
  M06a: [665, 371],
  M12a: [665, 371],
  M14a: [665, 371],
  M24a: [665, 371],
  M01b: [665, 371],
  M02b: [665, 371],
  M03b: [665, 371],
  M04b: [665, 371],
  M06b: [665, 371],
  M12b: [665, 371],
  M14b: [665, 371],
  M24b: [665, 371],
}

/** What the picture shows (the effects over it follow it). */
export type MomentKind = 'goal' | 'celebrate' | 'save' | 'over' | 'penalty' | 'red' | 'var' | 'end'
const KIND: Record<string, MomentKind> = {
  M01: 'goal',
  M02: 'celebrate',
  M03: 'save',
  M04: 'over',
  M06: 'penalty',
  M12: 'red',
  M14: 'var',
  M24: 'end',
}
export type MomentPick = { id: string; src: string; w: number; h: number; flip: boolean; kind: MomentKind }
type CutView = { name: string; data: { side?: string; mood?: string } }
type StoryLike = { scene?: string | null; side?: string; goal?: boolean }

/** Which moment a cutaway becomes: the goal's crowd (the ball in the net or the celebration, by the minute), the red
 * card's brawl, the meltdown after a chance over the bar, the full-time handshake, and the coach's cutaway after a save,
 * a penalty or a goal ruled out by VAR (the first coach, the angry one). Null: the drawn cutaway stays. */
export function momentOf(c: CutView, s: StoryLike, seed: number, tick: number): string | null {
  if (c.name === 'crowd' && s.goal) return (seed + tick) % 2 ? 'M02' : 'M01'
  if (c.name === 'brawl') return 'M12'
  if (c.name === 'meltdown') return 'M04'
  if (c.name === 'handshake') return 'M24'
  if (c.name === 'coachReact') {
    if (s.scene === 'save') return 'M03'
    if (s.scene === 'penalty') return 'M06'
    if (s.scene === 'var' && c.data.mood === 'angry') return 'M14'
  }
  return null
}

/** The painted picture for a cutaway: its moment in the seed's version (the other one when that is not painted), none
 * on the weak tier or when neither is painted. */
export function momentFor(c: CutView, s: StoryLike, seed: number, tick: number, tier: Tier, painted = MOMENTS): MomentPick | null {
  const m = tier === 'low' ? null : momentOf(c, s, seed, tick)
  if (!m) return null
  const pref = Math.abs(seed) % 2 ? ['b', 'a'] : ['a', 'b']
  const id = pref.map((v) => m + v).find((k) => painted[k])
  if (!id) return null
  const [w, h] = painted[id]!
  const side = c.data.side ?? s.side
  return { id, src: `/sim/moments/${id}.webp`, w, h, flip: c.name !== 'handshake' && side === 'away', kind: KIND[m]! }
}

const loaded = new Set<string>()
/** Load and decode a moment's picture ahead (while the minute's own scene plays); a failure leaves the drawn cutaway. */
export function loadMoment(src: string, load: (src: string) => Promise<void> = decodeImage) {
  if (loaded.has(src)) return Promise.resolve()
  return load(src)
    .then(() => {
      loaded.add(src)
    })
    .catch(() => {})
}
export const momentReady = (src: string) => loaded.has(src)

// ---------------------------------------------------------------- [Sprint 85 T2] the painted studio
// The studio between the moments, painted: the code still writes the score, the clock and the clubs' colours on its LED
// wall, and draws the commentators between it and its desk (stage.ts). None on the weak tier.
export const STUDIO = '/sim/studio/studio.webp'
let studioLoading = false
/** The studio's picture and its two commentators' six for a tier, once all are decoded (loading them otherwise, and
 * calling back when they are). */
export function studioFor(t: Tier, then: () => void = () => {}, load: (src: string) => Promise<void> = decodeImage) {
  if (t === 'low') return null
  if (ready.has(STUDIO)) return { src: STUDIO, crew: true }
  if (studioLoading) return null
  studioLoading = true
  void Promise.all([STUDIO, ...['a', 'b'].flatMap((c) => ['calm', 'hype', 'shock'].map((m) => `/sim/studio/${c}-${m}.webp`))].map(load))
    .then(() => {
      ready.add(STUDIO)
      then()
    })
    .catch(() => {})
    .finally(() => {
      studioLoading = false
    })
  return null
}
