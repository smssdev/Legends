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
  S01n: [667, 373],
  S01d: [667, 373],
  S02: [667, 373],
  N01: [667, 373],
  G01: [667, 373],
  G02: [667, 373],
  G03: [667, 373],
  G04: [667, 373],
  G05: [667, 373],
  G06: [667, 373],
}

/** What the picture shows (the effects over it follow it). */
export type MomentKind =
  | 'goal'
  | 'celebrate'
  | 'save'
  | 'over'
  | 'penalty'
  | 'red'
  | 'var'
  | 'end'
  | 'stands'
  | 'tunnel'
  | 'blackout'
  | 'bicycle'
  | 'nolook'
  | 'nutmeg'
  | 'double'
  | 'rant'
const KIND: Record<string, MomentKind> = {
  M01: 'goal',
  M02: 'celebrate',
  M03: 'save',
  M04: 'over',
  M06: 'penalty',
  M12: 'red',
  M14: 'var',
  M24: 'end',
  S01: 'stands',
  S02: 'tunnel',
  G01: 'blackout',
  G02: 'bicycle',
  G03: 'nolook',
  G04: 'nutmeg',
  G05: 'double',
  G06: 'rant',
}
// [Sprint 86 E3, E5] The goal's tricks the server tells (MomentClock::gag) by their pictures.
const GAG_GOALS: Record<string, string> = { blackout: 'G01', bicycle: 'G02', nolook: 'G03', nutmeg: 'G04' }
export type MomentPick = { id: string; src: string; w: number; h: number; flip: boolean; kind: MomentKind }
type CutView = { name: string; data: { side?: string; mood?: string } }
type StoryLike = { scene?: string | null; side?: string; goal?: boolean; data?: { drama?: string | null } }

/** Which moment a cutaway becomes: the goal's crowd (its trick when the server told one [Sprint 86 E5], else the ball
 * in the net, the celebration or the stands, by the minute), the red card's brawl, the meltdown after a chance over the
 * bar, the half-time tunnel [Sprint 86 E3], the full-time handshake, and the coach's cutaway after a save (a double save
 * its own), a penalty or a goal ruled out by VAR (the first coach, the angry one). Null: the drawn cutaway stays. */
export function momentOf(c: CutView, s: StoryLike, seed: number, tick: number): string | null {
  const drama = s.data?.drama ?? ''
  if (c.name === 'crowd' && s.goal) return GAG_GOALS[drama] ?? ['M01', 'M02', 'S01'][(seed + tick) % 3]
  if (c.name === 'brawl') return 'M12'
  if (c.name === 'meltdown') return 'M04'
  if (c.name === 'tunnel') return 'S02'
  if (c.name === 'handshake') return 'M24'
  if (c.name === 'rant') return 'G06'
  if (c.name === 'coachReact') {
    if (s.scene === 'save') return drama === 'double' ? 'G05' : 'M03'
    if (s.scene === 'penalty') return 'M06'
    if (s.scene === 'var' && c.data.mood === 'angry') return 'M14'
  }
  return null
}

/** The painted picture for a cutaway: its moment in the seed's version (the other one when that is not painted; the
 * stands in the match's light, night or day), none on the weak tier or when neither is painted. */
export function momentFor(
  c: CutView,
  s: StoryLike,
  seed: number,
  tick: number,
  tier: Tier,
  painted = MOMENTS,
  light = 'night',
): MomentPick | null {
  const m = tier === 'low' ? null : momentOf(c, s, seed, tick)
  if (!m) return null
  const pref = m === 'S01' ? [light === 'day' ? 'd' : 'n'] : Math.abs(seed) % 2 ? ['b', 'a', ''] : ['a', 'b', '']
  const id = pref.map((v) => m + v).find((k) => painted[k])
  if (!id) return null
  const [w, h] = painted[id]!
  const side = c.data.side ?? s.side
  return {
    id,
    src: `/sim/moments/${id}.webp`,
    w,
    h,
    flip: !['handshake', 'tunnel', 'rant'].includes(c.name) && m !== 'S01' && side === 'away',
    kind: KIND[m]!,
  }
}

/** A painted moment by its file's name (the art gallery shows each one so), null when not painted. */
export function momentById(id: string, side: string, painted = MOMENTS): MomentPick | null {
  const size = painted[id],
    kind = KIND[id.slice(0, 3)] ?? (id === 'N01' ? 'goal' : null)
  if (!size || !kind) return null
  const still = ['end', 'stands', 'tunnel', 'rant'].includes(kind)
  return { id, src: `/sim/moments/${id}.webp`, w: size[0], h: size[1], flip: !still && side === 'away', kind }
}

/** [Sprint 86 E4] The goal's replay seen from inside the net (its last part, at the full tier), once painted. */
export function netcamFor(side: string | undefined, t: Tier, painted = MOMENTS): MomentPick | null {
  if (t !== 'high' || !painted.N01) return null
  const [w, h] = painted.N01
  return { id: 'N01', src: '/sim/moments/N01.webp', w, h, flip: side === 'away', kind: 'goal' }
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

// ---------------------------------------------------------------- [Sprint 86 E2] the stadium from above
// Before kick-off and at half-time, in the studio's place: the stadium from above in the match's light. A rainy match
// opens on the clear one and the rain comes in over it. None on the weak tier.
export const AERIALS: Record<string, readonly [number, number]> = {
  night: [667, 373],
  'night-rain': [667, 373],
  dusk: [667, 373],
  'dusk-rain': [667, 373],
  day: [667, 373],
  'day-rain': [667, 373],
}
/** The clear picture of a light and, for a rainy match, its rainy one (null where not painted). */
export function aerialFor(light: string, rain: boolean, t: Tier, painted = AERIALS) {
  if (t === 'low' || !painted[light]) return null
  const src = (k: string) => `/sim/aerial/${k}.webp`
  return { clear: src(light), rain: rain && painted[`${light}-rain`] ? src(`${light}-rain`) : null }
}
