import { describe, expect, it } from 'vitest'
import { LEGAL } from './legal'

describe('legal.ts', () => {
  it('states the inactivity deletion and warning rules in Arabic and English', () => {
    for (const kind of ['privacy', 'terms'] as const) {
      const ar = JSON.stringify(LEGAL[kind].ar)
      const en = JSON.stringify(LEGAL[kind].en)
      expect(ar).toContain('14 يوماً')
      expect(ar).toContain('12 يوماً')
      expect(en).toContain('14 days')
      expect(en).toContain('12 days')
    }
  })
})
