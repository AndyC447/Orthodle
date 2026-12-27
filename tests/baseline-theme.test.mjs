import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'
import postcss from 'postcss'

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8')
const css = postcss.parse(read('../app/globals.css'))

test('baseline pages have no seasonal decorations, fireworks, timers, or holiday startup scripts', () => {
  for (const file of ['../app/layout.tsx', '../app/page.tsx', '../components/Header.tsx', '../app/groups/page.tsx']) {
    assert.doesNotMatch(read(file), /NewYear|new-year|Christmas|christmas|data-holiday|orthodle-seasonal|Fireworks/)
  }
  for (const file of ['../app/new-year.css', '../components/NewYearTheme.tsx', '../lib/new-year-theme.ts']) {
    assert.equal(existsSync(new URL(file, import.meta.url)), false)
  }
})

test('the normal confetti celebration remains enabled without a seasonal override', () => {
  const page = read('../app/page.tsx')
  assert.match(page, /showConfetti && !isEmbeddedExample && createPortal\(/)
  assert.match(page, /confettiPieces.map\(piece =>/)
  assert.match(page, /if \(gameWon\) \{[\s\S]*?triggerConfetti\(\)/)
  assert.match(page, /window.clearTimeout\(celebrationTimeoutId\)/)
})

test('mobile particle limits and reduced-motion support are independent of seasonal styling', () => {
  let mobile = false, reduced = false, noAnimation = false
  css.walkAtRules('media', rule => {
    if (rule.params === '(max-width: 639px)') {
      rule.walkRules('.orthodle-win-celebration .orthodle-confetti-piece:nth-of-type(n + 149)', item => {
        mobile = item.nodes.some(node => node.prop === 'display' && node.value === 'none')
      })
    }
    if (rule.params === '(prefers-reduced-motion: reduce)') {
      rule.walkRules('.orthodle-win-celebration', item => {
        reduced = item.nodes.some(node => node.prop === 'display' && node.value === 'none' && node.important)
      })
      rule.walkRules('.orthodle-confetti-piece', item => {
        noAnimation = item.nodes.some(node => node.prop === 'animation' && node.value === 'none' && node.important)
      })
    }
  })
  assert.ok(mobile && reduced && noAnimation)
})

test('light and dark public backgrounds stay flat after removing the seasonal theme', () => {
  for (const selector of [':root:not([data-theme="dark"]):not([data-arcade="on"]) .app-surface[data-arcade-surface]', ':root[data-theme="dark"] .app-surface']) {
    let background, overlay
    css.walkRules(selector, rule => { background = rule.nodes.find(node => node.prop === 'background')?.value })
    css.walkRules(`${selector}::before`, rule => { overlay = rule.nodes.find(node => node.prop === 'display')?.value })
    assert.equal(background, 'var(--bg)')
    assert.equal(overlay, 'none')
  }
})
