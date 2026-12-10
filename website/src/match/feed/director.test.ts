// [Sprint 37 R2, Sprint 66 T4] The director's cutaways (director.ts) by tier and by the time left; these checks were
// scripts/feed.mjs, and a change in the director is pinned here.
import { describe, expect, it } from 'vitest'
import { director, replayable, type StoryView } from './director'

const tick = { tick: 12, moods: { home: 'joy', away: 'sad' } }
const goal: StoryView = { scene: 'goal', goal: true, side: 'home', data: {} }
const names = (cuts: { name: string }[]) => cuts.map((c) => c.name).join(',')
const story = (scene: string, side: 'home' | 'away', data: Record<string, unknown>): StoryView => ({ scene, side, goal: false, data })

describe('director', () => {
  it('cuts away by the device’s tier: none, the crowd and the coach, then both coaches', () => {
    expect(director(goal, tick, 30, 6, { tier: 'low' })).toHaveLength(0)
    // [Sprint 89 E3] Two on mid (one before).
    expect(names(director(goal, tick, 30, 6, { tier: 'mid' }))).toBe('crowd,coachReact')
    expect(names(director(goal, tick, 30, 6, { tier: 'high' }))).toBe('crowd,coachReact,coachReact')
  })

  it('shows the coaches in their looks and the server’s moods', () => {
    const [, mine, theirs] = director(goal, tick, 30, 6, { tier: 'high', looks: { home: 'C3' } })
    expect(mine!.data).toMatchObject({ side: 'home', look: 'C3', mood: 'joy' })
    expect(theirs!.data).toMatchObject({ side: 'away', look: 'C2', mood: 'sad' })
    const calm = director(goal, { tick: 12, moods: { home: 'idle' } }, 30, 6, { tier: 'high' })
    expect([calm[1]!.data.mood, calm[2]!.data.mood]).toEqual(['joy', 'angry'])
  })

  it('keeps only what fits, with 4.5 s for a goal’s replay', () => {
    expect(director(goal, tick, 6 + 2.6 + 4.5, 6, { tier: 'high' })).toHaveLength(1)
    expect(director(goal, tick, 6 + 2.3 + 4.5, 6, { tier: 'high' })).toHaveLength(0)
  })

  it('tells cards: the brawl then the coach for a red, nothing for a yellow on mid', () => {
    expect(names(director(story('card', 'away', { type: 'red' }), tick, 30, 4.4, { tier: 'high' }))).toBe('brawl,coachReact')
    expect(director(story('card', 'away', { type: 'yellow' }), tick, 30, 4.4, { tier: 'mid' })).toHaveLength(0)
    for (const drama of ['brawl', 'spit'])
      expect(names(director(story('card', 'away', { type: 'red', drama }), tick, 30, 6.6, { tier: 'high' })), drama).toBe('coachReact')
    expect(names(director(story('card', 'away', { type: 'red', drama: 'tackle' }), tick, 30, 6.6, { tier: 'high' }))).toBe(
      'brawl,coachReact',
    )
  })

  it('tells misses, whistles and VAR', () => {
    expect(names(director(story('miss', 'home', { how: 'over' }), tick, 30, 5, { tier: 'mid' }))).toBe('meltdown')
    expect(names(director(story('miss', 'home', { how: 'wide' }), tick, 30, 5, { tier: 'mid' }))).toBe('coachReact')
    expect(names(director(story('whistle', 'home', { name: 'halftime' }), tick, 30, 3.6, { tier: 'high' }))).toBe('tunnel')
    expect(names(director(story('whistle', 'home', { name: 'fulltime' }), tick, 30, 3.6, { tier: 'high' }))).toBe(
      'handshake,coachReact,coachReact',
    )
    expect(names(director(story('var', 'home', {}), tick, 30, 8.2, { tier: 'high' }))).toBe('coachReact,coachReact')
    expect(director({ scene: null, side: 'home', goal: false, data: {} }, tick, 30, 0, { tier: 'high' })).toHaveLength(0)
  })

  // [Sprint 89 E3] A big save or a clearance off the line: the keeper's fans, then the shooter's coach, with room kept
  // for the replay; the woodwork: the shooter's coach, then the relieved fans.
  it('gives the big chances the crowd and room for their replay', () => {
    const big = story('save', 'home', { quality: 'big' })
    const cuts = director(big, tick, 12.5, 5.4, { tier: 'high' })
    expect(names(cuts)).toBe('crowd')
    expect(cuts[0]!.data.side).toBe('away')
    expect(names(director(big, tick, 30, 5.4, { tier: 'high' }))).toBe('crowd,coachReact')
    expect(names(director(story('clearance', 'away', { quality: 'header' }), tick, 30, 4.2, { tier: 'mid' }))).toBe('crowd,coachReact')
    expect(names(director(story('miss', 'home', { how: 'post' }), tick, 30, 5, { tier: 'high' }))).toBe('coachReact,crowd')
    // A small save is the coach's alone, as before.
    expect(names(director(story('save', 'home', { quality: 'long' }), tick, 30, 5.4, { tier: 'high' }))).toBe('coachReact')
    expect(replayable(big)).toBe(true)
    expect(replayable(story('save', 'home', { quality: 'normal' }))).toBe(false)
    expect(replayable(story('raid', 'home', {}))).toBe(false)
  })

  // [Sprint 89 E4] The last ten minutes of a close match: after any chance both coaches are on the screen.
  it('shows both coaches after a chance in a tense minute', () => {
    const tense = { ...tick, tense: true }
    const cuts = director(story('miss', 'home', { how: 'wide' }), tense, 30, 5, { tier: 'high' })
    expect(cuts.map((c) => c.data.side)).toEqual(['home', 'away'])
    expect(names(director(story('raid', 'away', { how: 'tackle' }), tense, 30, 4.4, { tier: 'high' }))).toBe('coachReact')
    expect(names(director(story('raid', 'away', { how: 'tackle' }), tick, 30, 4.4, { tier: 'high' }))).toBe('')
    expect(names(director(goal, tense, 30, 6, { tier: 'high' }))).toBe('crowd,coachReact,coachReact')
  })

  it('gives every screen the same cutaways for the same seed', () => {
    expect(director(goal, tick, 30, 6, { tier: 'high', seed: 9 })).toEqual(director(goal, tick, 30, 6, { tier: 'high', seed: 9 }))
  })
})
