// [Sprint 83 S3] The painted stadium: which picture, where it goes, and that a scene draws it only once decoded.
import { describe, expect, it } from 'vitest'
import {
  GRASS_SEEN,
  GRASS_TOP,
  WORLD,
  backdrop,
  aerialFor,
  momentById,
  netcamFor,
  backdropFor,
  studioFor,
  loadMoment,
  momentFor,
  momentOf,
  momentReady,
  place,
  setBackdrop,
} from './paint'

const painted = { night: [1344, 756, 516], 'night-rain': [1344, 756, 520], day: [1344, 756, 500] } as const

describe('paint', () => {
  it('picks the picture of the light and the rain, the clear one when the rainy one is not painted', () => {
    expect(backdropFor('night', true, 'high', painted)?.src).toBe('/sim/stage/night-rain.webp')
    expect(backdropFor('night', false, 'mid', painted)?.src).toBe('/sim/stage/night.webp')
    expect(backdropFor('day', true, 'high', painted)).toMatchObject({ src: '/sim/stage/day.webp', horizon: 500 })
  })

  it('keeps the drawn stadium on the weak tier and for a light not painted', () => {
    expect(backdropFor('night', false, 'low', painted)).toBeNull()
    expect(backdropFor('dusk', false, 'high', painted)).toBeNull()
  })

  it('puts the grass under the boards and covers the whole world', () => {
    const b = backdropFor('night', false, 'high', painted)!,
      p = place(b),
      k = p.width / b.w
    expect(p.y + b.horizon * k).toBeCloseTo(GRASS_TOP)
    expect(p.y + b.h * k).toBeGreaterThanOrEqual(GRASS_SEEN - 0.001)
    expect(p.y).toBeLessThanOrEqual(WORLD.y)
    expect(p.x).toBeLessThanOrEqual(WORLD.x)
    expect(p.x + p.width).toBeGreaterThanOrEqual(WORLD.x + WORLD.w)
    expect(p.x + p.width / 2).toBeCloseTo(320)
  })

  it('draws a picture only once it is decoded, and never one that failed', async () => {
    const b = backdropFor('night', false, 'high', painted)!
    let done!: () => void
    const loading = setBackdrop(b, () => new Promise<void>((r) => (done = r)))
    expect(backdrop()).toBeNull()
    done()
    await loading
    expect(backdrop()).toBe(b)
    await setBackdrop(null)
    expect(backdrop()).toBeNull()
    await setBackdrop(backdropFor('day', false, 'high', painted), () => Promise.reject(new Error('404')))
    expect(backdrop()).toBeNull()
  })

  // [Sprint 84 P5]
  const cut = (name: string, data: Record<string, string> = {}) => ({ name, data })
  it('turns the right cutaways into their moments, and leaves the rest drawn', () => {
    const goal = { scene: 'goal', side: 'home', goal: true }
    expect([8, 9, 10].map((t) => momentOf(cut('crowd'), goal, 4, t))).toEqual(['M01', 'M02', 'S01'])
    expect(momentOf(cut('crowd'), { scene: 'whistle' }, 4, 10)).toBeNull()
    expect(momentOf(cut('brawl'), { scene: 'card' }, 1, 1)).toBe('M12')
    expect(momentOf(cut('meltdown'), { scene: 'miss' }, 1, 1)).toBe('M04')
    expect(momentOf(cut('handshake'), { scene: 'whistle' }, 1, 1)).toBe('M24')
    expect(momentOf(cut('coachReact'), { scene: 'save' }, 1, 1)).toBe('M03')
    expect(momentOf(cut('coachReact'), { scene: 'penalty' }, 1, 1)).toBe('M06')
    expect(momentOf(cut('coachReact', { mood: 'angry' }), { scene: 'var' }, 1, 1)).toBe('M14')
    expect(momentOf(cut('coachReact', { mood: 'joy' }), { scene: 'var' }, 1, 1)).toBeNull()
    expect(momentOf(cut('coachReact', { mood: 'joy' }), goal, 1, 1)).toBeNull()
    expect(momentOf(cut('tunnel'), { scene: 'whistle' }, 1, 1)).toBe('S02')
    expect(momentOf(cut('rant'), { scene: 'rant' }, 1, 1)).toBe('G06')
  })

  it("the server's tricks by their pictures, and the stands in the match's light", () => {
    const trick = (drama: string) => ({ scene: 'goal', side: 'home', goal: true, data: { drama } })
    expect(['blackout', 'bicycle', 'nolook', 'nutmeg', 'trap'].map((d) => momentOf(cut('crowd'), trick(d), 4, 8))).toEqual([
      'G01',
      'G02',
      'G03',
      'G04',
      'M01',
    ])
    expect(momentOf(cut('coachReact'), { scene: 'save', data: { drama: 'double' } }, 1, 1)).toBe('G05')
    const painted = { S01n: [665, 371], S01d: [665, 371], G02: [665, 371] } as const
    const goal = { scene: 'goal', side: 'away', goal: true }
    expect(momentFor(cut('crowd', { side: 'away' }), goal, 4, 10, 'high', painted, 'day')).toMatchObject({ id: 'S01d', flip: false })
    expect(momentFor(cut('crowd', { side: 'away' }), goal, 4, 10, 'high', painted)).toMatchObject({ id: 'S01n' })
    expect(momentFor(cut('crowd', { side: 'away' }), trick('bicycle'), 3, 1, 'high', painted)).toMatchObject({ id: 'G02', flip: true })
  })

  it("picks the seed's version, the other when it is missing, mirrors the away side, never on the weak tier", () => {
    const painted = { M12a: [1344, 756], M12b: [1344, 756], M24a: [1000, 560] } as const
    const red = (side: string, seed: number) => momentFor(cut('brawl', { side }), { scene: 'card' }, seed, 3, 'high', painted)
    expect(red('home', 2)).toMatchObject({ id: 'M12a', flip: false, kind: 'red', src: '/sim/moments/M12a.webp' })
    expect(red('away', 3)).toMatchObject({ id: 'M12b', flip: true })
    expect(momentFor(cut('handshake', { side: 'away' }), {}, 3, 1, 'high', painted)).toMatchObject({ id: 'M24a', flip: false })
    expect(momentFor(cut('brawl', { side: 'home' }), {}, 2, 3, 'low', painted)).toBeNull()
    expect(momentFor(cut('meltdown', { side: 'home' }), {}, 2, 3, 'high', painted)).toBeNull()
  })

  it('loads a moment once, and a failed one stays not ready', async () => {
    let calls = 0
    const ok = () => (calls++, Promise.resolve())
    await loadMoment('/sim/moments/M01a.webp', ok)
    await loadMoment('/sim/moments/M01a.webp', ok)
    expect([calls, momentReady('/sim/moments/M01a.webp')]).toEqual([1, true])
    await loadMoment('/sim/moments/M03a.webp', () => Promise.reject(new Error('404')))
    expect(momentReady('/sim/moments/M03a.webp')).toBe(false)
  })

  it('the studio: none on the weak tier, loaded once, then the picture', async () => {
    let calls = 0,
      done = 0
    const finish: (() => void)[] = []
    const slow = () => (calls++, new Promise<void>((r) => finish.push(r)))
    expect(studioFor('low', () => done++, slow)).toBeNull()
    expect(studioFor('high', () => done++, slow)).toBeNull()
    expect(studioFor('high', () => done++, slow)).toBeNull()
    finish.forEach((f) => f())
    await new Promise((r) => setTimeout(r))
    expect([calls, done]).toEqual([7, 1])
    expect(studioFor('mid', () => done++, slow)).toEqual({ src: '/sim/studio/studio.webp', crew: true })
  })

  it('the stadium from above: its light, the rain over a rainy match, none unpainted or on the weak tier', () => {
    expect(aerialFor('night', false, 'high')).toEqual({ clear: '/sim/aerial/night.webp', rain: null })
    expect(aerialFor('dusk', true, 'mid')).toEqual({ clear: '/sim/aerial/dusk.webp', rain: '/sim/aerial/dusk-rain.webp' })
    expect(aerialFor('day', true, 'high', { day: [1, 1] })).toEqual({ clear: '/sim/aerial/day.webp', rain: null })
    expect(aerialFor('night', false, 'low')).toBeNull()
    expect(aerialFor('noon', false, 'high')).toBeNull()
  })

  it('the replay from inside the net at the full tier only, and any picture by its name', () => {
    const painted = { N01: [665, 371], S02: [665, 371] } as const
    expect(netcamFor('away', 'high', painted)).toMatchObject({ id: 'N01', flip: true, kind: 'goal' })
    expect(netcamFor('home', 'mid', painted)).toBeNull()
    expect(netcamFor('home', 'high', {})).toBeNull()
    expect(momentById('S02', 'away', painted)).toMatchObject({ kind: 'tunnel', flip: false })
    expect(momentById('G01', 'home', painted)).toBeNull()
  })
})
