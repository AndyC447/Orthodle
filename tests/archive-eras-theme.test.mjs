import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import postcss from 'postcss'

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8')
const css = postcss.parse(read('../app/globals.css'))
function base(selector) {
  let result
  css.walkRules(selector, rule => {
    if (rule.parent.type === 'root') result = Object.fromEntries(rule.nodes.filter(node => node.type === 'decl').map(node => [node.prop, node.value]))
  })
  assert.ok(result, `Missing ${selector}`)
  return result
}

test('ERAS matches the case prompt typography instead of a separate oversized mobile style', () => {
  const copy = base('.impact-copy')
  assert.equal(copy['font-size'], '15px')
  assert.equal(copy['line-height'], '1.55')
  assert.equal(copy['font-family'], base('.font-serif')['font-family'])
  assert.match(read('../app/page.tsx'), /font-serif text-\[15px\] leading-\[1\.55\]/)
  assert.equal(base('.impact-profile-title')['font-size'], '22px')
  assert.equal(base('.impact-section-title')['font-size'], '18px')
  assert.equal(base('.impact-city-name')['font-size'], '13px')
  assert.equal(base('.impact-contact p')['font-size'], '13px')
  assert.equal(base('.impact-metric-value')['font-size'], '24px')
  assert.equal(base('.impact-metric')['text-align'], 'center')
})

test('the profile has no green accent border and the archive action stays compact but touchable', () => {
  assert.equal(base('.impact-profile')['border-top'], undefined)
  assert.equal(base('.impact-profile').padding, '16px 12px')
  const surprise = base('.archive-calendar-page .archive-surprise')
  assert.equal(surprise['font-size'], '12px')
  assert.equal(surprise['min-height'], '44px')
  assert.equal(surprise.padding, '8px 12px')
  assert.match(read('../app/archive/page.tsx'), /orthodle-primary-button archive-surprise/)
  assert.equal(base('.archive-calendar-page .public-page-shell')['padding-top'], '0')
})

test('unfinished archives use warm beige and calendar tiles omit redundant counts', () => {
  const source = read('../app/archive/page.tsx')
  assert.equal(base('.archive-available').background, '#f4eddf')
  assert.equal(base(':root[data-theme="dark"] .archive-available').background, '#342f24')
  assert.doesNotMatch(source, /\{dayCases\.length\} case|\$\{done\}\/\$\{dayCases\.length\}/)
  assert.match(source, /\{allDone && <span aria-hidden="true"/)
  assert.match(source, /aria-label=\{`\$\{formatDate\(date\)\}:/)
  assert.match(source, /\$\{done\} completed/)
})

test('Interviews keeps the gray story banner, unboxed stats and green section headings', () => {
  assert.equal(base('.impact-story-grid').background, 'color-mix(in srgb, var(--line) 18%, var(--card-strong))')
  assert.equal(base('.impact-snapshot .impact-metrics').background, 'transparent')
  assert.equal(base('.impact-snapshot .impact-metrics').border, '0')
  assert.equal(base('.impact-story-block').background, undefined)
  assert.equal(base('.impact-profile-title').color, 'var(--green)')
  assert.equal(base('.impact-section-title').color, 'var(--green)')
  assert.equal(base('.impact-snapshot').padding, '0')
  assert.match(read('../app/globals.css'), /\.impact-story-block \+ \.impact-story-block \{ padding-top: 0; border-top: 0; padding-left: 16px; border-left: 1px solid/)
  assert.equal(base('.impact-public-layout :is(.impact-profile-title, .impact-section-title)').color, 'var(--tab-green)')
  assert.equal(base(':root')['--tab-green'], '#1f6448')
  assert.match(base('.orthodle-home-tab-active').background, /var\(--tab-green\)/)
})
