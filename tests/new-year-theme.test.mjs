import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import test from 'node:test'
import vm from 'node:vm'
import ts from 'typescript'
import postcss from 'postcss'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

const require = createRequire(import.meta.url)
const read = path => readFileSync(new URL(path, import.meta.url), 'utf8')
const code = ts.transpileModule(read('../lib/new-year-theme.ts'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText
const css = postcss.parse(read('../app/new-year.css'))

function harness(initial = new Date(2026, 11, 30, 12)) {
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

function loadComponents() {
  const exports = {}
  const code = ts.transpileModule(read('../components/NewYearTheme.tsx'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
  }).outputText
  new Function('require', 'exports', code)(name => name === '@/lib/new-year-theme' ? harness().exports : require(name), exports)
  return exports
}

test('New Year decor runs December 26 through January 7 inclusive', () => {
  const { isNewYearSeason } = harness().exports
  for (const date of [new Date(2026, 11, 26), new Date(2026, 11, 31, 23, 59, 59), new Date(2027, 0, 1), new Date(2027, 0, 7, 23, 59, 59), new Date(2027, 11, 30)]) {
    assert.equal(isNewYearSeason(date), true)
  }
  for (const date of [new Date(2026, 11, 25, 23, 59, 59), new Date(2027, 0, 8), new Date(2027, 0, 31), new Date(2026, 10, 25), new Date('invalid')]) {
    assert.equal(isNewYearSeason(date), false)
  }
})

test('first paint switches seasonal styling without changing saved appearance or requesting data', () => {
  for (const [date, active] of [[new Date(2026, 11, 30), true], [new Date(2027, 0, 7), true], [new Date(2027, 0, 8), false]]) {
    const h = harness(date)
    h.root.dataset.holiday = 'christmas'
    vm.runInNewContext(h.exports.NEW_YEAR_THEME_BOOTSTRAP_SCRIPT, { document: h.document, Date: h.Clock })
    assert.deepEqual(h.root.dataset, { arcade: 'on', theme: 'dark', holiday: active ? 'new-year' : 'none' })
  }
  const layout = read('../app/layout.tsx')
  assert.ok(layout.indexOf('${NEW_YEAR_THEME_BOOTSTRAP_SCRIPT}') < layout.indexOf('<body>'))
  assert.match(layout, /<NewYearTheme \/>/)
  assert.doesNotMatch(read('../lib/new-year-theme.ts'), /fetch|supabase|localStorage|setInterval/)
})

test('midnight and waking tabs disable the season with one timer and complete cleanup', () => {
  const h = harness(new Date(2027, 0, 7, 23, 59, 30))
  const cleanup = h.exports.startNewYearThemeClock()
  assert.equal(h.root.dataset.holiday, 'new-year')
  assert.equal([...h.timers.values()][0].delay, 30_100)
  h.setNow(new Date(2027, 0, 8))
  ;[...h.timers.values()][0].fn()
  assert.equal(h.root.dataset.holiday, 'none')
  h.setNow(new Date(2027, 11, 30))
  for (const name of ['focus', 'pageshow']) h.window.dispatchEvent(new Event(name))
  h.document.dispatchEvent(new Event('visibilitychange'))
  assert.equal(h.root.dataset.holiday, 'new-year')
  assert.equal(h.timers.size, 1)
  cleanup()
  assert.equal(h.timers.size, 0)
  h.setNow(new Date(2028, 0, 8))
  h.window.dispatchEvent(new Event('focus'))
  assert.equal(h.root.dataset.holiday, 'new-year')
})

test('Christmas lights and snowfall are removed, not just hidden', () => {
  for (const file of ['../app/christmas.css', '../lib/christmas-theme.ts', '../components/ChristmasTheme.tsx']) {
    assert.equal(existsSync(new URL(file, import.meta.url)), false)
  }
  for (const file of ['../app/layout.tsx', '../app/page.tsx', '../components/Header.tsx', '../app/groups/page.tsx', '../app/new-year.css', '../components/NewYearTheme.tsx']) {
    assert.doesNotMatch(read(file), /Christmas|christmas|orthodle-snowfall|--snow-/)
  }
})

test('static starburst decorations do not add text, interaction, or layout spacing', () => {
  const { NewYearTheme, NewYearDecor } = loadComponents()
  assert.equal(renderToStaticMarkup(createElement(NewYearTheme)), '')
  for (const variant of ['case', 'logo']) {
    const html = renderToStaticMarkup(createElement(NewYearDecor, { variant }))
    assert.match(html, /aria-hidden="true"/)
    assert.doesNotMatch(html, /button|tabindex|<text/)
    assert.match(html, new RegExp(`orthodle-new-year-${variant}-decor`))
  }
  let decoration
  css.walkRules(':root[data-holiday="new-year"] :is(.orthodle-new-year-logo-decor, .orthodle-new-year-case-decor)', rule => { decoration = rule })
  assert.ok(decoration.nodes.some(node => node.prop === 'position' && node.value === 'absolute'))
  assert.ok(decoration.nodes.some(node => node.prop === 'pointer-events' && node.value === 'none'))
  assert.match(read('../components/Header.tsx'), /!pathname.startsWith\('\/admin'\) && <NewYearDecor variant="logo" \/>/)
  assert.match(read('../app/page.tsx'), /!isEmbeddedExample && <NewYearDecor \/>/)
})

test('the win show has three staggered launches, 96 radial sparks, and one brief greeting', () => {
  const { NewYearFireworks } = loadComponents()
  const html = renderToStaticMarkup(createElement(NewYearFireworks))
  assert.equal((html.match(/class="orthodle-firework"/g) || []).length, 3)
  assert.equal((html.match(/class="orthodle-firework-launch"/g) || []).length, 3)
  assert.equal((html.match(/class="orthodle-firework-spark"/g) || []).length, 96)
  assert.equal((html.match(/Happy New Year!/g) || []).length, 1)
  assert.match(html, /--firework-delay:0\.84s/)
  assert.match(html, /aria-hidden="true"/)
  assert.doesNotMatch(html, /button|tabindex|<audio/)
  const page = read('../app/page.tsx')
  assert.match(page, /showConfetti && !isEmbeddedExample && createPortal\(/)
  assert.match(page, /<NewYearFireworks \/>/)
  assert.match(page, /if \(gameWon\) \{[\s\S]*?triggerConfetti\(\)/)
  assert.match(page, /window.clearTimeout\(celebrationTimeoutId\)/)
})

test('fireworks animate only transform and opacity, then disappear before the layer is removed', () => {
  let count = 0
  css.walkAtRules('keyframes', rule => {
    count++
    rule.walkDecls(decl => assert.ok(['opacity', 'transform'].includes(decl.prop)))
    assert.ok(rule.nodes.at(-1).nodes.some(decl => decl.prop === 'opacity' && decl.value === '0'))
  })
  assert.equal(count, 3)
  const { NewYearFireworks } = loadComponents()
  const html = renderToStaticMarkup(createElement(NewYearFireworks))
  const delays = [...html.matchAll(/animation-delay:([\d.]+)s/g)].map(match => Number(match[1]))
  assert.equal(delays.length, 96)
  assert.ok(Math.max(...delays) + 1.1 < 3)
  assert.match(read('../app/page.tsx'), /const CONFETTI_LIFETIME_MS = 3000/)
})

test('seasonal effects are gated, reduced-motion safe, mobile bounded, and pixel styled in Arcade', () => {
  const rules = []
  css.walkRules(rule => rules.push(rule))
  assert.ok(rules.some(rule => rule.selector === ':root[data-holiday="new-year"] .orthodle-new-year-fireworks'))
  assert.ok(rules.some(rule => rule.selector.includes('orthodle-win-celebration > :is(') && rule.nodes.some(node => node.prop === 'display' && node.value === 'none')))
  assert.ok(rules.some(rule => rule.selector === ':root[data-arcade="on"] .orthodle-firework-spark' && rule.nodes.some(node => node.prop === 'border-radius' && node.value === '0')))
  let reduced = false, mobile = false
  css.walkAtRules('media', rule => {
    if (rule.params === '(prefers-reduced-motion: reduce)') {
      rule.walkRules('.orthodle-win-celebration', item => { reduced = item.nodes.some(node => node.prop === 'display' && node.value === 'none' && node.important) })
    }
    if (rule.params === '(max-width: 639px)') {
      rule.walkRules('.orthodle-firework-spark:nth-child(n + 25)', () => { mobile = true })
    }
  })
  assert.ok(reduced && mobile)
  assert.doesNotMatch(read('../app/new-year.css'), /infinite|backdrop-filter|scroll-behavior/)
  assert.doesNotMatch(read('../components/NewYearTheme.tsx'), /fetch|supabase|setInterval|requestAnimationFrame/)
})

test('public light and dark backgrounds remain flat with no seasonal background overrides', () => {
  const global = postcss.parse(read('../app/globals.css'))
  for (const selector of [':root:not([data-theme="dark"]):not([data-arcade="on"]) .app-surface[data-arcade-surface]', ':root[data-theme="dark"] .app-surface']) {
    let background, overlay
    global.walkRules(selector, rule => { background = rule.nodes.find(node => node.prop === 'background')?.value })
    global.walkRules(`${selector}::before`, rule => { overlay = rule.nodes.find(node => node.prop === 'display')?.value })
    assert.equal(background, 'var(--bg)')
    assert.equal(overlay, 'none')
  }
  css.walkRules(rule => {
    if (rule.selector.endsWith('.home-surface:not(.orthodle-embedded-example)')) {
      assert.equal(rule.nodes.some(node => node.prop === 'background'), false)
    }
  })
})
