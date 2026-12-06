import { describe, expect, it } from 'vitest'
import { FEATURED_ARTICLES } from './landing'
import { PAGES, robotsTxt, seoHead, sitemapXml } from './seo'

describe('SEO and AdSense crawler accessibility', () => {
  it('allows public content and bootstrap APIs in robots.txt while blocking private endpoints', () => {
    const txt = robotsTxt()
    for (const allowed of ['/api/v1/bootstrap', '/api/v1/health', '/api/v1/guide', '/api/v1/articles', '/api/v1/pages/', '/api/v1/news']) {
      expect(txt).toContain(`Allow: ${allowed}`)
    }
    expect(txt).toContain('Disallow: /api/')
    expect(txt).toContain('Disallow: /admin')
    expect(txt).toContain('Disallow: /sim/')
  })

  it('keeps auth screens out of sitemap.xml and marks them noindex', () => {
    const map = sitemapXml('2026-12-04')
    expect(map).not.toContain('/login')
    expect(map).not.toContain('/register')
    for (const p of ['/', '/guide', '/download', '/privacy', '/terms']) {
      expect(map).toContain(`<loc>https://gamelegendmanager.online${p}</loc>`)
    }
    expect(seoHead(PAGES.login, 'ar')).toContain('content="noindex, follow"')
    expect(seoHead(PAGES.register, 'en')).toContain('content="noindex, follow"')
    expect(seoHead(PAGES.home, 'ar')).toContain('content="index, follow"')
  })

  it('lists valid featured article slugs', () => {
    expect(FEATURED_ARTICLES.length).toBeGreaterThanOrEqual(6)
    for (const a of FEATURED_ARTICLES) {
      expect(a.slug).toMatch(/^[a-z0-9-]+$/)
    }
  })
})
