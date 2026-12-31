import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import test from 'node:test'
import ts from 'typescript'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

const require = createRequire(import.meta.url)
const profile = {}
const profileCode = ts.transpileModule(readFileSync(new URL('../components/ImpactProfile.tsx', import.meta.url), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
}).outputText
new Function('require', 'exports', profileCode)(name => {
  if (name === '@/components/LiveStatNumber') return { LiveStatNumber: () => createElement('span', null, '0') }
  if (name === '@/components/SupportTrackedLink') return { SupportTrackedLink: ({ children, ...props }) => createElement('a', props, children) }
  return require(name)
}, profile)
const exports = {}
const code = ts.transpileModule(readFileSync(new URL('../components/PublicImpactPage.tsx', import.meta.url), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
}).outputText
new Function('require', 'exports', code)(name => {
  if (name === 'next/link') return { __esModule: true, default: ({ children, ...props }) => createElement('a', props, children) }
  if (name === '@/hooks/useImpactStats') return { useImpactStats: () => ({ metrics: null, loading: true, error: false }) }
  if (name === '@/lib/admin-session-client') return { restoreAdminSession: async () => true }
  if (name === '@/components/SectionPreviewContext') return { useSectionPreview: () => false }
  if (name === '@/components/SectionNavigation') return { SectionNavigation: () => null, SectionSwipeContent: ({ children }) => children }
  if (name === '@/components/LiveStatNumber') return { LiveStatNumber: () => createElement('span', null, '0') }
  if (name === '@/components/ImpactProfile') return profile
  if (name.startsWith('@/components/')) return { [name.split('/').at(-1)]: () => null }
  return require(name)
}, exports)

test('public ERAS uses the arcade theme scope', () => {
  const html = renderToStaticMarkup(createElement(exports.PublicImpactPage))
  const main = html.match(/<main[^>]*>/)[0]
  assert.match(main, /data-arcade-surface=""/)
  assert.match(main, /bone-arcade/)
  assert.doesNotMatch(html, /Refresh activity/)
})

test('public ERAS shares the Daily Case content width and mobile gutters', () => {
  const html = renderToStaticMarkup(createElement(exports.PublicImpactPage))
  const shell = html.match(/<section[^>]*class="[^"]*orthodle-eras-page[^"]*"[^>]*>/)?.[0]
  assert.ok(shell)
  assert.match(shell, /mx-auto w-full max-w-\[700px\] px-4 pt-0 pb-3 sm:px-0 sm:pb-8/)
  assert.doesNotMatch(html, /max-w-6xl|lg:grid-cols-|lg:border-l|lg:pl-8/)
  const player = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8')
  assert.match(player, /mx-auto w-full max-w-\[700px\] px-4 pt-0 pb-3 sm:px-0 sm:pb-8/)
})

test('admin ERAS editor retains the original design with Arcade mode enabled globally', () => {
  const html = renderToStaticMarkup(createElement(exports.PublicImpactPage, { adminMode: true }))
  const main = html.match(/<main[^>]*>/)[0]
  assert.doesNotMatch(main, /data-arcade-surface|bone-arcade/)
  assert.match(html, /Back to admin/)
  assert.match(html, /max-w-6xl/)
  assert.match(html, /lg:grid-cols-/)
  assert.match(html, /Refresh activity/)
  assert.doesNotMatch(html, /impact-profile-title|impact-metrics/)
})

test('public ERAS presents a coherent project profile with semantic metrics and ordered geography', () => {
  const html = renderToStaticMarkup(createElement(exports.PublicImpactPage))
  assert.match(html, /<h1[^>]*>About Orthodle<\/h1>/)
  assert.doesNotMatch(html, /I am a fourth-year medical student|impact-profile-lead/)
  assert.match(html, /impact-story-grid impact-copy/)
  assert.match(html, /Why I built it/)
  assert.match(html, /How cases take shape/)
  assert.match(html, /<aside class="impact-case-note">/)
  assert.equal((html.match(/The patients and details are fictional/g) || []).length, 1)
  assert.ok(html.indexOf('impact-case-note') > html.indexOf('Top user zones'))
  assert.ok(html.indexOf('impact-case-note') > html.indexOf('impact-contact'))
  const profile = readFileSync(new URL('../components/ImpactProfile.tsx', import.meta.url), 'utf8')
  assert.doesNotMatch(profile, /<aside className="impact-case-note"/)
  assert.ok(profile.indexOf('{children}') < profile.indexOf('</article>'))
  const page = readFileSync(new URL('../components/PublicImpactPage.tsx', import.meta.url), 'utf8')
  assert.ok(page.indexOf('className="impact-case-note"') > page.indexOf("'impact-actions'"))
  assert.match(page, /<ImpactProfile[\s\S]*?<ImpactExamples initialExamples=\{initialExamples\} \/>[\s\S]*?<\/ImpactProfile>/)
  assert.match(html, /<dl class="impact-metrics">/)
  assert.equal((html.match(/class="impact-metric-label"/g) || []).length, 5)
  assert.equal((html.match(/class="impact-metric-value font-serif"/g) || []).length, 5)
  assert.equal((html.match(/class="impact-city-rank font-serif"/g) || []).length, 6)
  assert.match(html, /href="mailto:contact@orthodle.com"/)
  assert.match(html, /<a(?=[^>]*href="\/support")(?=[^>]*class="impact-support-link")[^>]*>Support Orthodle<\/a>/)
  assert.ok(html.indexOf('impact-support-link') > html.indexOf('impact-contact'))
  assert.match(html, /<h3 class="impact-contact-label">Support<\/h3>/)
  assert.match(html, /<section class="impact-contact" aria-labelledby="impact-contact-title">/)
  assert.doesNotMatch(html, /<footer class="impact-contact"/)
  assert.ok(html.indexOf('Live snapshot') < html.indexOf('Top user zones'))
  assert.ok(html.indexOf('Top user zones') < html.indexOf('impact-contact'))
  assert.match(html, /<div class="impact-details"><section class="impact-geography"/)
  assert.doesNotMatch(html, /For content ideas or feedback:/)
})

test('the profile uses a shared number style and theme variables without changing refresh behavior', () => {
  const css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8')
  const profileCSS = css.slice(css.indexOf('/* ERAS is a project profile'), css.indexOf('/* Archive calendar:'))
  assert.match(profileCSS, /\.impact-metric-value\s*\{[^}]*font-size: 24px;[^}]*font-weight: 700;/)
  assert.match(profileCSS, /\.impact-metric\s*\{[^}]*align-items: center;[^}]*text-align: center;/)
  assert.doesNotMatch(profileCSS, /\.impact-metric:last-child[^}]*flex-direction: row/)
  assert.match(profileCSS, /grid-template-columns: repeat\(5, minmax\(0, 1fr\)\)/)
  assert.match(profileCSS, /grid-template-columns: repeat\(2, minmax\(0, 1fr\)\)/)
  assert.match(profileCSS, /grid-template-rows: repeat\(3, auto\);\s*grid-auto-flow: column;/)
  assert.match(profileCSS, /background: var\(--card-strong\)/)
  assert.match(profileCSS, /\.impact-details\s*\{[^}]*grid-template-columns: minmax\(0, 1fr\) minmax\(0, \.9fr\);/)
  assert.match(profileCSS, /\.impact-cities\s*\{[^}]*grid-template-columns: repeat\(2, minmax\(0, max-content\)\);/)
  assert.doesNotMatch(profileCSS, /\.impact-contact\s*\{[^}]*border-top:/)
  const presentation = readFileSync(new URL('../components/ImpactProfile.tsx', import.meta.url), 'utf8')
  assert.doesNotMatch(presentation, /fetch\(|useEffect|setInterval|setTimeout/)
})
