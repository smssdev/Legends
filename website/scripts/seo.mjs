// After the build [SEO]: sitemap.xml and robots.txt, and each public page as its own HTML (dist/register/index.html...)
// with its title, description, keywords and full readable text already in its <head> / <div id="app"> for crawlers.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { DOWNLOAD_OVERVIEW, ENGINE_PILLARS, FAQ, FEATURED_ARTICLES, FEATURED_GUIDES, FEATURES, STEPS, WHY } from '../src/content/landing.ts'
import { LEGAL, UPDATED } from '../src/content/legal.ts'
import { PAGES, robotsTxt, seoBody, seoHead, sitemapXml } from '../src/content/seo.ts'

const dist = new URL('../dist/', import.meta.url)
const index = readFileSync(new URL('index.html', dist), 'utf8')
if (!/<!-- seo:[^>]*-->[\s\S]*?<!-- \/seo -->/.test(index) || !index.includes('<div id="app"></div>')) {
  console.error('index.html: the <!-- seo --> block or the empty <div id="app"></div> is missing')
  process.exit(1)
}
const lang = (html, l) =>
  l === 'ar'
    ? html
    : html
        .replace('<html lang="ar" dir="rtl">', '<html lang="en" dir="ltr">')
        .replaceAll('/brand/emblem-loader-ar.svg', '/brand/emblem-loader.svg')
if (!index.includes('<html lang="ar" dir="rtl">')) {
  console.error('index.html: <html lang="ar" dir="rtl"> is missing (the English pages replace it)')
  process.exit(1)
}

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const suffix = (l) => (l === 'en' ? '?lang=en' : '')

function richHomeHtml(page, l) {
  const q = suffix(l)
  const ar = l === 'ar'
  const featuresHtml = FEATURES.map((f) => `<article><h3>${esc(f.title[l])}</h3><p>${esc(f.body[l])}</p></article>`).join('')
  const stepsHtml = STEPS.map((s) => `<li><h3>${esc(s.title[l])}</h3><p>${esc(s.body[l])}</p></li>`).join('')
  const whyHtml = WHY.map((w) => `<article><h3>${esc(w.title[l])}</h3><p>${esc(w.body[l])}</p></article>`).join('')
  const pillarsHtml = ENGINE_PILLARS.map((p) => `<article><h3>${esc(p.title[l])}</h3><p>${esc(p.body[l])}</p></article>`).join('')
  const articlesHtml = FEATURED_ARTICLES.map(
    (a) => `<article><h3><a href="/articles/${a.slug}${q}">${esc(a.title[l])}</a></h3><p>${esc(a.summary[l])}</p></article>`,
  ).join('')
  const guidesHtml = FEATURED_GUIDES.map((g) => `<li><a href="/guide/${g.id}${q}">${esc(ar ? g.ar : g.en)}</a></li>`).join('')
  const faqHtml = FAQ.map((f) => `<article><h3>${esc(f.q[l])}</h3><p>${esc(f.a[l])}</p></article>`).join('')
  const baseNav =
    `<a href="/guide${q}">${esc(ar ? 'طريقة اللعب' : 'How to play')}</a> · ` +
    `<a href="/articles${q}">${esc(ar ? 'المقالات' : 'Articles')}</a> · ` +
    `<a href="/download${q}">${esc(ar ? 'حمّل التطبيق' : 'Download')}</a> · ` +
    `<a href="/about${q}">${esc(ar ? 'من نحن' : 'About us')}</a> · ` +
    `<a href="/contact${q}">${esc(ar ? 'تواصل معنا' : 'Contact us')}</a> · ` +
    `<a href="/privacy${q}">${esc(ar ? 'سياسة الخصوصية' : 'Privacy policy')}</a> · ` +
    `<a href="/terms${q}">${esc(ar ? 'الشروط والأحكام' : 'Terms and conditions')}</a>`
  return [
    `<main class="seo-static seo-read">`,
    `<img src="/icon-192.png" alt="Game Legend Manager" width="96" height="96" />`,
    `<h1>${esc((page.heading ?? page.title)[l])}</h1>`,
    `<p>${esc(page.description[l])}</p>`,
    `<nav>${baseNav}</nav>`,
    `<section><h2>${esc(ar ? 'كل ما يحتاجه مدرب حقيقي' : 'Everything a football manager needs')}</h2>${featuresHtml}</section>`,
    `<section><h2>${esc(ar ? 'كيف تعمل المباراة والتكتيك في GLM؟' : 'How matches and tactics work in GLM')}</h2>${pillarsHtml}</section>`,
    `<section><h2>${esc(ar ? 'ابدأ في أربع خطوات' : 'Start in four steps')}</h2><ol>${stepsHtml}</ol></section>`,
    `<section><h2>${esc(ar ? 'مكتبة المدرب: أبرز المقالات' : 'Coaching library: featured articles')}</h2>${articlesHtml}<p><a href="/articles${q}">${esc(ar ? 'تصفّح جميع المقالات' : 'Browse all articles')}</a></p></section>`,
    `<section><h2>${esc(ar ? 'أقسام دليل اللعب' : 'Game guide sections')}</h2><ul>${guidesHtml}</ul><p><a href="/guide${q}">${esc(ar ? 'الدليل الكامل: طريقة اللعب' : 'Complete game guide')}</a></p></section>`,
    `<section><h2>${esc(ar ? 'لماذا المدرب الأسطورة؟' : 'Why Game Legend Manager?')}</h2>${whyHtml}</section>`,
    `<section><h2>${esc(ar ? 'أسئلة شائعة' : 'Frequently asked questions')}</h2>${faqHtml}</section>`,
    `</main>`,
  ].join('')
}

function richLegalHtml(kind, l) {
  const doc = LEGAL[kind][l]
  const q = suffix(l)
  const ar = l === 'ar'
  const sections = doc.sections.map((s) => `<section><h2>${esc(s.h)}</h2>${s.p.map((p) => `<p>${esc(p)}</p>`).join('')}</section>`).join('')
  return [
    `<main class="seo-static seo-read">`,
    `<h1>${esc(doc.title)}</h1>`,
    `<p>${esc(ar ? `آخر تحديث: ${UPDATED}` : `Last updated: ${UPDATED}`)}</p>`,
    `<p>${esc(doc.intro)}</p>`,
    sections,
    `<nav><a href="/${q}">${esc(ar ? 'الرئيسية' : 'Home')}</a> · <a href="/about${q}">${esc(ar ? 'من نحن' : 'About us')}</a> · <a href="/contact${q}">${esc(ar ? 'تواصل معنا' : 'Contact us')}</a></nav>`,
    `</main>`,
  ].join('')
}

function richDownloadHtml(l) {
  const q = suffix(l)
  const ar = l === 'ar'
  return [
    `<main class="seo-static seo-read">`,
    `<h1>${esc(DOWNLOAD_OVERVIEW.heading[l])}</h1>`,
    `<p>${esc(DOWNLOAD_OVERVIEW.intro[l])}</p>`,
    `<section><h2>${esc(DOWNLOAD_OVERVIEW.androidTitle[l])}</h2><p>${esc(DOWNLOAD_OVERVIEW.androidBody[l])}</p></section>`,
    `<section><h2>${esc(DOWNLOAD_OVERVIEW.iosTitle[l])}</h2><p>${esc(DOWNLOAD_OVERVIEW.iosBody[l])}</p></section>`,
    `<nav><a href="/${q}">${esc(ar ? 'الرئيسية' : 'Home')}</a> · <a href="/guide${q}">${esc(ar ? 'طريقة اللعب' : 'How to play')}</a> · <a href="/articles${q}">${esc(ar ? 'المقالات' : 'Articles')}</a></nav>`,
    `</main>`,
  ].join('')
}

function richGuideIndexHtml(page, l) {
  const q = suffix(l)
  const ar = l === 'ar'
  const sectionsList = FEATURED_GUIDES.map((g) => `<li><a href="/guide/${g.id}${q}">${esc(ar ? g.ar : g.en)}</a></li>`).join('')
  return [
    `<main class="seo-static seo-read">`,
    `<h1>${esc((page.heading ?? page.title)[l])}</h1>`,
    `<p>${esc(page.description[l])}</p>`,
    `<section><h2>${esc(ar ? 'أقسام الدليل' : 'Guide sections')}</h2><ul>${sectionsList}</ul></section>`,
    `<nav><a href="/${q}">${esc(ar ? 'الرئيسية' : 'Home')}</a> · <a href="/articles${q}">${esc(ar ? 'المقالات' : 'Articles')}</a> · <a href="/about${q}">${esc(ar ? 'من نحن' : 'About us')}</a></nav>`,
    `</main>`,
  ].join('')
}

function bodyFor(key, page, l) {
  if (key === 'home') return richHomeHtml(page, l)
  if (key === 'privacy' || key === 'terms') return richLegalHtml(key, l)
  if (key === 'download') return richDownloadHtml(l)
  if (key === 'guide') return richGuideIndexHtml(page, l)
  return seoBody(page, l)
}

for (const [key, page] of Object.entries(PAGES)) {
  const dir = new URL('.' + page.path + (page.path.endsWith('/') ? '' : '/'), dist)
  mkdirSync(dir, { recursive: true })
  for (const l of ['ar', 'en']) {
    const html = lang(index, l)
      .replace(/(<!-- seo:[^>]*-->)[\s\S]*?(<!-- \/seo -->)/, (_, open, close) => `${open}\n    ${seoHead(page, l)}\n    ${close}`)
      .replace('<div id="app"></div>', () => `<div id="app">${bodyFor(key, page, l)}</div>`)
    writeFileSync(new URL(l === 'ar' ? 'index.html' : 'index.en.html', dir), html)
  }
}
writeFileSync(new URL('sitemap.xml', dist), sitemapXml(new Date().toISOString().slice(0, 10)))
writeFileSync(new URL('robots.txt', dist), robotsTxt())
console.log(`seo: ${Object.keys(PAGES).length} pages in Arabic and English, sitemap.xml, robots.txt`)
