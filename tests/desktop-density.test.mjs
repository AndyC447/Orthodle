import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import test from 'node:test'
import postcss from 'postcss'
import ts from 'typescript'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

const read = file => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')
const stylesheet = postcss.parse(read('app/globals.css'))
const marker = stylesheet.nodes.findIndex(node => node.type === 'comment' && node.text.startsWith('Compact desktop proportions'))
assert.ok(marker >= 0, 'The compact desktop section must remain identifiable')
const densityNodes = stylesheet.nodes.slice(marker + 1).filter(node => node.type !== 'comment')
const densityRules = []
for (const node of densityNodes) node.walkRules?.(rule => densityRules.push(rule))

const declarations = rule => Object.fromEntries(rule.nodes.filter(node => node.type === 'decl').map(node => [node.prop, node.value]))
function desktopRule(selector) {
  const rules = densityRules.filter(rule => rule.selector === selector)
  assert.equal(rules.length, 1, `Expected one compact desktop rule for ${selector}`)
  return declarations(rules[0])
}
function mobileRule(selector) {
  let result
  stylesheet.walkRules(rule => {
    if (rule.selectors.includes(selector) && rule.parent.type === 'atrule' && rule.parent.params === '(max-width: 639px)') result = rule
  })
  assert.ok(result, `Missing mobile rule for ${selector}`)
  return declarations(result)
}

const require = createRequire(import.meta.url)
function loadComponent(file, mocks) {
  const exports = {}
  const code = ts.transpileModule(read(file), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText
  new Function('require', 'exports', code)(name => {
    if (Object.hasOwn(mocks, name)) return mocks[name]
    if (name === 'next/link') return { __esModule: true, default: ({ children, ...props }) => createElement('a', props, children) }
    if (name.startsWith('@/components/')) return { [name.split('/').at(-1)]: () => null }
    return require(name)
  }, exports)
  return exports
}

test('all compact desktop overrides are gated at min-width 1024px', () => {
  assert.ok(densityNodes.length > 0)
  assert.ok(densityRules.length > 0)
  for (const node of densityNodes) {
    assert.equal(node.type, 'atrule')
    assert.equal(node.name, 'media')
    assert.equal(node.params, '(min-width: 1024px)')
  }
  for (const rule of densityRules) {
    assert.equal(rule.parent.name, 'media', `Unexpected nested scope for ${rule.selector}`)
    assert.equal(rule.parent.params, '(min-width: 1024px)')
  }
  stylesheet.walkRules(rule => {
    if (/\.orthodle-(?:content-column|public-header|home-intro|eras-page)\b/.test(rule.selector)) {
      assert.equal(rule.parent.name, 'media', `Density hook escaped the desktop gate: ${rule.selector}`)
      assert.equal(rule.parent.params, '(min-width: 1024px)')
    }
  })
})

test('density uses dimensions, not zoom, root font resizing, or transform scaling', () => {
  for (const rule of densityRules) {
    for (const decl of rule.nodes.filter(node => node.type === 'decl')) {
      assert.notEqual(decl.prop, 'zoom')
      assert.notEqual(decl.prop, 'scale')
      assert.ok(!(/transform$/.test(decl.prop) && /(?:scale\w*|matrix\w*)\s*\(/i.test(decl.value)), rule.selector)
      if (decl.prop === 'font-size') assert.doesNotMatch(rule.selector, /:root|\bhtml\b|\bbody\b/)
    }
  }
})

test('public header density excludes the admin root and nested routes', () => {
  for (const path of ['/', '/archive', '/impact', '/support', '/admin', '/admin/impact']) {
    const { Header } = loadComponent('components/Header.tsx', { 'next/navigation': { usePathname: () => path } })
    const header = renderToStaticMarkup(createElement(Header)).match(/<header\b[^>]*>/)?.[0]
    assert.ok(header)
    assert.equal(header.includes('orthodle-public-header'), !path.startsWith('/admin'), path)
  }
  for (const rule of densityRules.filter(rule => /orthodle-header-inner|orthodle-wordmark/.test(rule.selector))) {
    assert.ok(rule.selectors.every(selector => selector.startsWith('.orthodle-public-header ')))
  }
  assert.ok(desktopRule('.orthodle-public-header .orthodle-header-inner')['max-width'])
})

test('case, archive, ERAS, and section navigation share the content width hook', () => {
  assert.equal(desktopRule('.orthodle-content-column')['max-width'], '560px')
  const home = read('app/page.tsx')
  assert.match(home, /<section hidden=\{isEmbeddedExample\} className=\{`orthodle-content-column orthodle-home-intro /)
  assert.match(home, /<div className=\{isEmbeddedExample \? '[^']*' : 'orthodle-content-column [^']*max-w-\[700px\]/)
  assert.match(read('app/archive/page.tsx'), /<section className="orthodle-content-column public-page-shell [^"]*max-w-\[700px\]/)
  assert.match(read('components/SectionNavigation.tsx'), /<nav[^>]*className="orthodle-content-column [^"]*max-w-\[700px\]/)
  assert.match(read('components/PublicImpactPage.tsx'), /<section className=\{adminMode\s*\? '[^']*'\s*: 'orthodle-content-column orthodle-eras-page /)
})

test('admin ERAS has neither public width nor public density scope', () => {
  const { PublicImpactPage } = loadComponent('components/PublicImpactPage.tsx', {
    '@/hooks/useImpactStats': { useImpactStats: () => ({ metrics: null, loading: true, error: false }) },
    '@/lib/admin-session-client': { restoreAdminSession: async () => true },
    '@/components/SectionPreviewContext': { useSectionPreview: () => false },
    '@/components/SectionNavigation': { SectionNavigation: () => null, SectionSwipeContent: ({ children }) => children },
  })
  for (const adminMode of [false, true]) {
    const html = renderToStaticMarkup(createElement(PublicImpactPage, { adminMode }))
    assert.equal(html.includes('orthodle-content-column'), !adminMode)
    assert.equal(html.includes('orthodle-eras-page'), !adminMode)
    assert.equal(html.includes('data-arcade-surface=""'), !adminMode)
    if (adminMode) assert.match(html, /max-w-6xl/)
  }
})

test('desktop tab sizing is shared by active and inactive links and buttons', () => {
  const selector = '.orthodle-content-column :is(.orthodle-home-tab, .orthodle-home-tab-active)'
  const size = desktopRule(selector)
  assert.equal(size['min-height'], '36px')
  assert.equal(size['padding-block'], '7px')
  assert.equal(size.height, undefined, 'Subtitle tabs must remain free to grow')
  assert.equal(desktopRule(`${selector}, ${selector} .font-serif`)['font-size'], '12px')
  for (const file of ['app/page.tsx', 'components/SectionNavigation.tsx']) {
    const source = read(file)
    assert.match(source, /orthodle-home-tab-active/)
    assert.match(source, /orthodle-home-tab/)
    assert.match(source, /sm:min-h-\[44px\]/, `${file} retains the non-desktop touch sizing`)
  }
})

test('embedded case images and expanded image viewer are outside desktop resizing', () => {
  const home = read('app/page.tsx')
  assert.match(home, /isEmbeddedExample \? 'orthodle-embedded-example' : 'orthodle-page-frame'/)
  assert.match(home, /isEmbeddedExample \? 'h-\[260px\] sm:h-\[320px\]'/)
  const imageRules = densityRules.filter(rule => /orthodle-image-tile|orthodle-imaging-shell/.test(rule.selector))
  assert.equal(imageRules.length, 2)
  for (const rule of imageRules) {
    assert.ok(rule.selectors.every(selector => selector.startsWith('.home-surface:not(.orthodle-embedded-example) ')))
  }
  assert.ok(desktopRule('.home-surface:not(.orthodle-embedded-example) .orthodle-image-tile > div').height)
  for (const rule of densityRules) assert.doesNotMatch(rule.selector, /(?:^|[\s,])img\b|data-close-image|image-viewer|expanded-image/)
  for (const rule of densityRules.filter(rule => /tip-donation|> footer/.test(rule.selector))) {
    assert.ok(rule.selectors.every(selector => selector.startsWith('.orthodle-page-frame[data-arcade-surface] ')))
  }
})

test('mobile tip card retains side-by-side art and copy with touch-sized controls', () => {
  const card = mobileRule('.tip-jar-card')
  assert.equal(card['grid-template-columns'], '44px minmax(0, 1fr)')
  assert.equal(card.padding, '8px 10px')
  assert.equal(card['grid-template-areas'], '"jar copy" "jar actions"')
  assert.equal(mobileRule('.tip-card-actions')['justify-content'], 'flex-start')
  assert.equal(mobileRule('.tip-gold-button')['min-height'], '44px')
  assert.equal(mobileRule('.tip-not-now')['min-height'], '44px')
  assert.equal(mobileRule('.public-action')['min-height'], '44px')
  assert.equal(mobileRule('.public-page-shell :is(input, select, textarea)')['font-size'], '16px')
  for (const rule of densityRules) assert.doesNotMatch(rule.selector, /tip-jar-card|tip-card-actions|tip-gold-button|tip-not-now/)
})
