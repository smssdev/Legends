import { describe, expect, it, vi } from 'vitest'
import { loadScript } from './loader'

describe('loadScript', () => {
  it('adds the loader once however many scenes ask, and forgets one that failed', async () => {
    const added: HTMLScriptElement[] = []
    const append = vi.spyOn(document.head, 'appendChild').mockImplementation(<T extends Node>(n: T) => (added.push(n as never), n))
    const a = loadScript('/unity/a/Build/a.loader.js')
    expect(loadScript('/unity/a/Build/a.loader.js')).toBe(a)
    expect(added).toHaveLength(1)
    added[0].onerror!(new Event('error'))
    await expect(a).rejects.toThrow('loader')
    const again = loadScript('/unity/a/Build/a.loader.js')
    expect(again).not.toBe(a)
    expect(added).toHaveLength(2)
    added[1].onload!(new Event('load'))
    await expect(again).resolves.toBeUndefined()
    append.mockRestore()
  })
})
