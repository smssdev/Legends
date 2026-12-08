// [Sprint 83 S3] The painted stadium: which picture, where it goes, and that a scene draws it only once decoded.
import { describe, expect, it } from 'vitest'
import { GRASS_SEEN, GRASS_TOP, WORLD, backdrop, backdropFor, place, setBackdrop } from './paint'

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
})
