import { describe, expect, it } from 'vitest'
import { safeInternalPath, safeUrl } from './safeUrl'

describe('safeInternalPath', () => {
  it('keeps a path of ours', () => {
    expect(safeInternalPath('/market?tab=offers#x')).toBe('/market?tab=offers#x')
  })
  it('refuses another site', () => {
    for (const bad of ['//evil.com', '/\\evil.com', 'https://evil.com', 'javascript:alert(1)', '/\tx', 7, null])
      expect(safeInternalPath(bad)).toBeNull()
  })
})

describe('safeUrl', () => {
  it('lets http(s) out and keeps paths ours', () => {
    expect(safeUrl('https://t.me/bot')).toBe('https://t.me/bot')
    expect(safeUrl('/club')).toBe('/club')
    expect(safeUrl('//evil.com')).toBeNull()
  })
  it('refuses other schemes unless asked', () => {
    expect(safeUrl('javascript:alert(1)')).toBeNull()
    expect(safeUrl('data:text/html,x')).toBeNull()
    expect(safeUrl('mailto:a@b.c')).toBeNull()
    expect(safeUrl('mailto:a@b.c', ['mailto:'])).toBe('mailto:a@b.c')
  })
})
