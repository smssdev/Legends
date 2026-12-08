import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const patch = vi.hoisted(() => vi.fn())
vi.mock('../api/client', () => ({ api: { PATCH: patch } }))

import { useAuth } from '../stores/auth'
import { onTouchline, useViewing } from './viewing'

describe('viewing', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    patch.mockReset()
  })

  it('plays the cartoon until Unity is ready, whatever was chosen', async () => {
    const v = useViewing()
    expect([v.chosenView.value, v.playing.value, v.coachLook.value]).toEqual(['cartoon', 'cartoon', 'C1'])
    await v.save({ match_view: 'unity' })
    expect(v.chosenView.value).toBe('unity')
    expect(v.playing.value).toBe('cartoon')
    expect(localStorage.getItem('glm.matchView')).toBe('unity')
    expect(patch).not.toHaveBeenCalled()
  })

  it('follows the account once signed in, and saves there', async () => {
    const auth = useAuth()
    auth.set({ id: 1, name: 'x', viewing: { match_view: 'unity', unity_ready: true, coach_look: 'C3' } } as never)
    const v = useViewing()
    expect([v.playing.value, v.coachLook.value]).toEqual(['unity', 'C3'])
    patch.mockResolvedValue({
      data: { user: { id: 1, name: 'x', viewing: { match_view: 'cartoon', unity_ready: true, coach_look: 'C2' } } },
    })
    await v.save({ coach_look: 'C2' })
    expect(patch).toHaveBeenCalledWith('/auth/me', { body: { coach_look: 'C2' } })
    expect([v.playing.value, v.coachLook.value]).toEqual(['cartoon', 'C2'])
  })
  it('draws the side no person coaches as the computer coach C0 (Sprint 82 A4)', () => {
    expect(onTouchline({ home: 'C3', away: null })).toEqual({ home: 'C3', away: 'C0' })
    expect(onTouchline({ away: 'C2' })).toEqual({ home: 'C0', away: 'C2' })
    expect(onTouchline(undefined)).toBeNull()
  })
})
