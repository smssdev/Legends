import { afterEach, describe, expect, it } from 'vitest'
import { isoOrNull, stamp } from './dates'
import { locale } from './i18n'

describe('stamp', () => {
  afterEach(() => {
    locale.value = 'ar'
  })
  const now = new Date(2026, 10, 15, 18, 30)

  it('says today and yesterday with the time', () => {
    expect(stamp(new Date(2026, 10, 15, 14, 5).toISOString(), now)).toMatch(/^اليوم /)
    expect(stamp(new Date(2026, 10, 14, 23, 59).toISOString(), now)).toMatch(/^أمس /)
  })

  it('gives the date, and the year only when it is not this one', () => {
    locale.value = 'en'
    expect(stamp(new Date(2026, 10, 12, 14, 5).toISOString(), now)).toMatch(/^12 November, /)
    expect(stamp(new Date(2025, 10, 12, 14, 5).toISOString(), now)).toMatch(/^12 November 2025, /)
  })
})

describe('isoOrNull', () => {
  it('turns a picked time into ISO, and an empty or broken one into null instead of throwing', () => {
    expect(isoOrNull('2026-11-29T20:30')).toBe(new Date('2026-11-29T20:30').toISOString())
    expect(isoOrNull('')).toBeNull()
    expect(isoOrNull(null)).toBeNull()
    expect(isoOrNull(undefined)).toBeNull()
    expect(isoOrNull('2026-13-45T99:99')).toBeNull()
  })
})
