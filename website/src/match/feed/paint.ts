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
