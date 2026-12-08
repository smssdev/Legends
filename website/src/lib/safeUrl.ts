// [audit 1.5] Links from the server or the address bar, checked before the browser follows them: a path of ours stays
// ours (never //host or /\host, which browsers read as another site), and a link out is http(s) only (mailto: and tel:
// where a page asks for them). Anything else is dropped, so a crafted ?next= or announcement can't send a coach away.

/** A path inside the site, or null: "/x" but not "//x", "/\x" or anything with a scheme. */
export function safeInternalPath(value: unknown): string | null {
  if (typeof value !== 'string' || !value.startsWith('/')) return null
  if (value.startsWith('//') || value.startsWith('/\\')) return null
  if (/[\u0000-\u001f]/.test(value)) return null
  try {
    const u = new URL(value, 'https://glm.invalid')
    return u.origin === 'https://glm.invalid' ? u.pathname + u.search + u.hash : null
  } catch {
    return null
  }
}

/** A link out: http(s) (and mailto:/tel: when allowed), or null. */
export function safeUrl(value: unknown, extra: string[] = []): string | null {
  if (typeof value !== 'string' || value.trim() === '') return null
  const v = value.trim()
  if (v.startsWith('/')) return safeInternalPath(v)
  try {
    const u = new URL(v)
    return ['http:', 'https:', ...extra].includes(u.protocol) ? u.href : null
  } catch {
    return null
  }
}
