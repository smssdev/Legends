// [Sprint 87] The painted screens outside the match.
import { describe, expect, it } from 'vitest'
import { outcomeOf, screenSrc } from './screens'

describe('screens', () => {
  const painted = { win: [667, 373], landing: [1344, 576] } as const
  it('gives a painted screen its file, none where not painted or on the weak tier', () => {
    expect(screenSrc('win', 'mid', painted)).toBe('/sim/screens/win.webp')
    expect(screenSrc('loss', 'high', painted)).toBeNull()
    expect(screenSrc('win', 'low', painted)).toBeNull()
    expect(screenSrc(null, 'high', painted)).toBeNull()
  })
  it('reads the full time for the coach of a side, the shootout deciding a draw', () => {
    expect(outcomeOf({ home: 2, away: 1 }, null, 'home')).toBe('win')
    expect(outcomeOf({ home: 2, away: 1 }, null, 'away')).toBe('loss')
    expect(outcomeOf({ home: 1, away: 1 }, null, 'away')).toBe('draw')
    expect(outcomeOf({ home: 1, away: 1 }, { home: 3, away: 4 }, 'away')).toBe('win')
    expect(outcomeOf({ home: 1, away: 1 }, null, null)).toBeNull()
  })
})
