import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import test from 'node:test'
import vm from 'node:vm'
import ts from 'typescript'
import postcss from 'postcss'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

const require = createRequire(import.meta.url)
const read = path => readFileSync(new URL(path, import.meta.url), 'utf8')
const code = ts.transpileModule(read('../lib/christmas-theme.ts'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText

function harness(initial = new Date(2026, 11, 21, 12)) {
  let now = initial.getTime(), timerId = 0
  const timers = new Map()
  class Clock extends Date {
    constructor(...args) { super(...(args.length ? args : [now])) }
  }
  const root = { dataset: { arcade: 'on', theme: 'dark' } }
  const window = Object.assign(new EventTarget(), {
    setTimeout(fn, delay) { timers.set(++timerId, { fn, delay }); return timerId },
    clearTimeout(id) { timers.delete(id) },
  })
  const document = Object.assign(new EventTarget(), { documentElement: root, visibilityState: 'visible' })
  const exports = {}
  new Function('exports', 'Date', 'window', 'document', code)(exports, Clock, window, document)
  return { exports, root, timers, window, document, Clock, setNow(date) { now = date.getTime() } }
}

test('Christmas runs December 20 through January 1 inclusive and turns off January 2', () => {
  const { isChristmasSeason } = harness().exports
  for (const date of [new Date(2026, 11, 20), new Date(2026, 11, 25), new Date(2026, 11, 27), new Date(2026, 11, 31, 23, 59, 59), new Date(2027, 0, 1), new Date(2027, 0, 1, 23, 59, 59), new Date(2027, 11, 21)]) assert.equal(isChristmasSeason(date), true)
  for (const date of [new Date(2026, 11, 19, 23, 59, 59), new Date(2027, 0, 2), new Date(2027, 0, 31), new Date(2026, 10, 25), new Date('invalid')]) assert.equal(isChristmasSeason(date), false)
})

test('first-paint initialization never changes saved appearance or needs storage or network access', () => {
  for (const [date, active] of [[new Date(2026, 11, 21), true], [new Date(2027, 0, 1), true], [new Date(2027, 0, 2), false]]) {
    const h = harness(date)
    vm.runInNewContext(h.exports.CHRISTMAS_THEME_BOOTSTRAP_SCRIPT, { document: h.document, Date: h.Clock })
    assert.deepEqual(h.root.dataset, { arcade: 'on', theme: 'dark', holiday: active ? 'christmas' : 'none' })
  }
  const layout = read('../app/layout.tsx')
  assert.ok(layout.indexOf('${CHRISTMAS_THEME_BOOTSTRAP_SCRIPT}') < layout.indexOf('<body>'))
  assert.match(layout, /<ChristmasTheme \/>/)
  assert.doesNotMatch(read('../lib/christmas-theme.ts'), /fetch|supabase|localStorage|setInterval/)
})

test('midnight, focus and waking tabs refresh the season with one timer and complete cleanup', () => {
  const h = harness(new Date(2027, 0, 1, 23, 59, 30))
  const cleanup = h.exports.startChristmasThemeClock()
  assert.equal(h.root.dataset.holiday, 'christmas')
  assert.equal([...h.timers.values()][0].delay, 30_100)
  h.setNow(new Date(2027, 0, 2))
  ;[...h.timers.values()][0].fn()
  assert.equal(h.root.dataset.holiday, 'none')
  h.setNow(new Date(2027, 11, 20))
  h.window.dispatchEvent(new Event('focus'))
  assert.equal(h.root.dataset.holiday, 'christmas')
  h.window.dispatchEvent(new Event('pageshow'))
  h.document.dispatchEvent(new Event('visibilitychange'))
  assert.equal(h.timers.size, 1)
  cleanup()
  assert.equal(h.timers.size, 0)
  h.setNow(new Date(2028, 0, 2))
  h.window.dispatchEvent(new Event('focus'))
  assert.equal(h.root.dataset.holiday, 'christmas')
})

test('holiday decoration is text-free, noninteractive, and excluded from embedded portfolio cases', () => {
  const module = {}
  const component = ts.transpileModule(read('../components/ChristmasTheme.tsx'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText
  new Function('require', 'exports', component)(name => name === '@/lib/christmas-theme' ? harness().exports : name === 'next/navigation' ? { usePathname: () => '/' } : require(name), module)
  const html = renderToStaticMarkup(createElement(module.ChristmasLights))
  assert.match(html, /aria-hidden="true"/)
  assert.equal((html.match(/<span /g) || []).length, 12)
  const logo = renderToStaticMarkup(createElement(module.ChristmasLights, { variant: 'logo' }))
  const snowfall = renderToStaticMarkup(createElement(module.ChristmasTheme))
  assert.match(snowfall, /class="orthodle-snowfall" aria-hidden="true"/)
  assert.equal((snowfall.match(/<svg /g) || []).length, 36)
  assert.equal((snowfall.match(/class="orthodle-snow-outline"/g) || []).length, 36)
  assert.doesNotMatch(snowfall, /button|tabindex/)
  assert.equal((logo.match(/<span /g) || []).length, 6)
  assert.match(logo, /class="orthodle-christmas-logo-lights" aria-hidden="true"/)
  assert.doesNotMatch(logo, /button|tabindex|Christmas|Merry/)
  assert.doesNotMatch(html, /button|tabindex|Christmas|Merry/)
  assert.match(read('../app/page.tsx'), /!isEmbeddedExample && <ChristmasLights \/>/)
  const css = postcss.parse(read('../app/christmas.css'))
  css.walkRules(rule => {
    if (rule.selector.startsWith(':root')) {
      assert.ok(rule.selector.includes('[data-holiday="christmas"]'))
      assert.ok(rule.selector.includes('.home-surface:not(.orthodle-embedded-example)') || rule.selector.includes('.orthodle-christmas-logo') || rule.selector.includes('.orthodle-snowfall') || rule.selector.includes('.orthodle-win-celebration'))
    }
  })
})

test('public logos have an out-of-flow strand without changing navigation or admin headers', () => {
  const header = read('../components/Header.tsx')
  assert.match(header, /!pathname.startsWith\('\/admin'\) && <ChristmasLights variant="logo" \/>/)
  assert.match(header, /orthodle-christmas-logo relative flex items-center gap-2/)
  assert.match(header, /onClick=\{handleHomeClick\}/)
  const groups = read('../app/groups/page.tsx')
  assert.equal((groups.match(/<ChristmasLights variant="logo" \/>/g) || []).length, 2)
  const css = postcss.parse(read('../app/christmas.css'))
  let logoRule
  css.walkRules(':root[data-holiday="christmas"] .orthodle-christmas-logo .orthodle-christmas-logo-lights', rule => { logoRule = rule })
  const props = Object.fromEntries(logoRule.nodes.map(node => [node.prop, node.value]))
  assert.equal(props.position, 'absolute')
  assert.equal(props['pointer-events'], 'none')
})

test('continuous snowfall shares the holiday switch, stays nonblocking and respects reduced motion', () => {
  const css = postcss.parse(read('../app/christmas.css'))
  const motionProperties = new Set()
  css.walkAtRules('keyframes', rule => {
    assert.equal(rule.params, 'orthodle-snowfall')
    rule.walkDecls(decl => motionProperties.add(decl.prop))
    assert.ok(rule.nodes.at(-1).nodes.some(decl => decl.prop === 'opacity' && decl.value === '0'))
  })
  assert.deepEqual([...motionProperties].sort(), ['opacity', 'transform'])
  let reduced = false, mobileLimit = false
  css.walkAtRules('media', rule => {
    if (rule.params === '(prefers-reduced-motion: reduce)') rule.walkDecls('display', decl => { reduced ||= decl.value === 'none' && decl.important })
    if (rule.params === '(max-width: 639px)') rule.walkRules(rule => { mobileLimit ||= rule.selector.includes('nth-child(n + 25)') })
  })
  assert.ok(reduced && mobileLimit)
  assert.match(read('../app/page.tsx'), /confettiPieces = Array.from\(\{ length: 180 \}/)
  assert.match(read('../app/page.tsx'), /orthodle-win-celebration pointer-events-none fixed/)
  assert.doesNotMatch(read('../app/christmas.css'), /backdrop-filter|scroll-behavior|animation:.*bounce/)
  let snow
  css.walkRules(':root[data-holiday="christmas"] .orthodle-snowfall', rule => { snow = rule })
  assert.ok(snow.nodes.some(node => node.prop === 'pointer-events' && node.value === 'none'))
  const component = read('../components/ChristmasTheme.tsx')
  assert.match(component, /pathname\?\.startsWith\('\/admin'\)/)
  assert.match(component, /visibilitychange/)
  assert.doesNotMatch(component, /fetch|supabase|setInterval|requestAnimationFrame/)
})

test('holiday confetti preserves shared origin, density and staggered timing in both themes', () => {
  const css = postcss.parse(read('../app/christmas.css'))
  css.walkRules(rule => {
    if (rule.selector.includes('.orthodle-confetti-piece')) {
      rule.walkDecls(decl => assert.ok(!['top', 'left', 'animation-name', 'animation-duration', 'animation-delay'].includes(decl.prop)))
    }
  })
})

test('regular public pages use solid cream without holiday washes or paper overlays', () => {
  const css = postcss.parse(read('../app/globals.css'))
  const selector = ':root:not([data-theme="dark"]):not([data-arcade="on"]) .app-surface[data-arcade-surface]'
  let background, overlay
  css.walkRules(selector, rule => { background = rule.nodes.find(node => node.prop === 'background')?.value })
  css.walkRules(`${selector}::before`, rule => { overlay = rule.nodes.find(node => node.prop === 'display')?.value })
  assert.equal(background, 'var(--bg)')
  assert.equal(overlay, 'none')
  const holiday = postcss.parse(read('../app/christmas.css'))
  holiday.walkRules(rule => {
    if (rule.selector.endsWith('.home-surface:not(.orthodle-embedded-example)')) {
      assert.equal(rule.nodes.some(node => node.prop === 'background'), false)
    }
  })
  let outline
  holiday.walkRules('.orthodle-snowfall .orthodle-snow-outline', rule => { outline = rule })
  assert.ok(outline.nodes.some(node => node.prop === 'stroke' && node.value === '#8296a2'))
  assert.ok(outline.nodes.some(node => node.prop === 'stroke-width' && node.value === '3'))
})
