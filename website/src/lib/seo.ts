// The page's tags as the coach moves and switches the language [SEO] (src/content/seo.ts): the title, the description,
// the keywords and the links Google reads. The public pages are indexed; every other screen (a club, a league, a
// match) is noindex, since it is the coach's own.
import { watch } from 'vue'
import type { RouteLocationNormalized, Router } from 'vue-router'
import type * as Seo from '../content/seo'
import { locale } from './i18n'

function meta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.head.appendChild(document.createElement('meta'))
    el.setAttribute(attr, key)
  }
  el.setAttribute('content', content)
}
function link(rel: string, href: string) {
  let el = document.head.querySelector(`link[rel="${rel}"]`)
  if (!el) {
    el = document.head.appendChild(document.createElement('link'))
    el.setAttribute('rel', rel)
  }
  el.setAttribute('href', href)
}

// [Sprint 58 T1] The pages' words load after the first paint (they were 13 KB of the entry script): the public pages
// already carry their tags in their own HTML (scripts/seo.mjs), so the tab's title only follows a moment later.
let content: typeof Seo | null = null
const loading = import('../content/seo').then((m) => (content = m))

function apply(to: RouteLocationNormalized) {
  if (!content) return void loading.then(() => apply(to))
  const { BRAND, PAGES, keywordsOf, urlOf } = content
  const l = locale.value
  const page = PAGES[String(to.name)]
  // [Sprint 76] A reading page the server writes whole (an article, a guide section, a newspaper...): indexed, its own
  // address as canonical, and its title and description from its data (readingMeta) once it loads.
  if (!page && to.meta.served) {
    meta('name', 'robots', 'index, follow')
    link('canonical', urlOf(to.path, l))
    return
  }
  if (!page) {
    // A screen of the coach's own: the game's name for its tab, and out of Google.
    document.title = BRAND[l]
    meta('name', 'robots', 'noindex, nofollow')
    document.head.querySelector('link[rel="canonical"]')?.remove()
    return
  }
  document.title = page.title[l]
  meta('name', 'description', page.description[l])
  meta('name', 'keywords', keywordsOf(page, l))
  meta('name', 'robots', page.robots ?? 'index, follow')
  meta('property', 'og:title', page.title[l])
  meta('property', 'og:description', page.description[l])
  meta('property', 'og:url', urlOf(page.path, l))
  meta('property', 'og:site_name', BRAND[l])
  meta('property', 'og:locale', l === 'ar' ? 'ar_AR' : 'en_GB')
  meta('name', 'twitter:title', page.title[l])
  meta('name', 'twitter:description', page.description[l])
  link('canonical', urlOf(page.path, l))
}

export function useSeo(router: Router) {
  router.afterEach((to) => apply(to))
  watch(locale, () => apply(router.currentRoute.value))
}

/** [Sprint 76] A reading page's own title and description, once its data is in. */
export function readingMeta({ title, description }: { title: string; description: string }) {
  document.title = `${title} | Game Legend Manager`
  meta('name', 'description', description)
  meta('property', 'og:title', title)
  meta('property', 'og:description', description)
}
