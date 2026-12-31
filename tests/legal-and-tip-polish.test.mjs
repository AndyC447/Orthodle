import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import ts from 'typescript'

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')

test('both legal pages have explicit canonical URLs and use the shared readable layout', () => {
  for (const path of ['privacy', 'terms']) {
    const page = read(`app/${path}/page.tsx`)
    assert.match(page, /<LegalPage/)
    assert.ok(page.includes(`canonical: '/${path}'`))
    assert.doesNotMatch(page, /Notes for Codex|notFound/)
  }
  const layout = read('components/LegalPage.tsx')
  assert.match(layout, /<Header \/>/)
  assert.match(layout, /<PublicFooter \/>/)
  assert.match(layout, /<h1/)
  assert.match(layout, /<h2/)
  assert.match(read('app/globals.css'), /@media print[\s\S]*\.legal-document/)
})

test('legal content includes all sections but no unsupported automatic-deletion promise', () => {
  const exports = {}
  const code = ts.transpileModule(read('lib/legal-content.ts'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText
  new Function('exports', code)(exports)
  assert.equal(exports.LEGAL_EFFECTIVE_DATE, 'December 29, 2026')
  assert.equal(exports.privacySections.length, 12)
  assert.equal(exports.termsSections.length, 14)
  const privacy = JSON.stringify(exports.privacySections)
  assert.match(privacy, /Resend/)
  assert.match(privacy, /Vercel.*Web Analytics/)
  assert.match(privacy, /does not automatically change its behavior/)
  assert.match(privacy, /Unsubscribing stops daily emails but does not automatically erase/)
  assert.match(privacy, /local history, not server-side records/)
  assert.doesNotMatch(privacy, /keep your email address until you unsubscribe/)
  assert.match(JSON.stringify(exports.termsSections), /do not unlock features/)
})

test('privacy remains beside collection forms and both legal links are centered below checkout', () => {
  for (const path of ['components/DailyEmailDialog.tsx', 'app/groups/page.tsx', 'components/PublicFooter.tsx']) {
    assert.match(read(path), /href="\/privacy"[^>]*>Privacy</)
  }
  assert.match(read('components/PublicFooter.tsx'), /href="\/terms">Terms</)
  const support = read('components/SupportContent.tsx')
  assert.match(support, /<nav className="tip-checkout-legal"[\s\S]*href="\/privacy">Privacy<\/Link>[\s\S]*href="\/terms">Terms<\/Link>/)
  assert.ok(support.indexOf('className="tip-checkout-legal"') > support.indexOf('type="submit"'))
  assert.match(read('app/globals.css'), /\.tip-checkout-legal \{ display: flex; align-items: center; justify-content: center; gap: 24px; margin-top: 8px;/)
})

test('Interviews replaces visible ERAS labels and preserves existing route destinations', () => {
  for (const path of ['components/SectionNavigation.tsx', 'app/page.tsx']) {
    assert.match(read(path), /href: '\/impact', label: 'Interviews'/)
    assert.doesNotMatch(read(path), /label: 'ERAS'/)
  }
  assert.match(read('components/PublicImpactPage.tsx'), /Many case ideas come from diagnoses I came across during my sub internships\./)
})

test('public introduction, metadata, footer and legal pages omit institutional references', () => {
  for (const path of ['components/PublicImpactPage.tsx', 'components/PublicFooter.tsx', 'app/impact/page.tsx', 'lib/legal-content.ts', 'app/privacy/page.tsx', 'app/terms/page.tsx']) {
    assert.doesNotMatch(read(path), /ucla|geffen/i)
  }
  assert.doesNotMatch(read('components/PublicImpactPage.tsx'), /I am a fourth-year medical student applying into Orthopedic Surgery\./)
  assert.match(read('components/PublicFooter.tsx'), /Not medical <Link[^>]*>advice<\/Link>\./)
  assert.match(read('lib/legal-content.ts'), /Orthodle is an independent project\./)
})

test('tip selection and hover are separate states, including Arcade overrides', () => {
  const css = read('app/globals.css')
  assert.match(css, /\.tip-amounts button\[aria-pressed="false"\] \{ background: transparent !important/)
  assert.match(css, /@media \(hover: hover\) and \(pointer: fine\)/)
  assert.match(css, /\[aria-pressed="false"\]:not\(:disabled\):hover \{ background: var\(--tip-selected\) !important/)
  assert.match(css, /\.tip-amounts button\[aria-pressed="true"\] \{ background: linear-gradient/)
  assert.doesNotMatch(css, /\.tip-amounts button:is\(\[aria-pressed="true"\], :hover/)
})

test('jar gains dimensional coins, glass highlights and a raised femur label without external assets', () => {
  const jar = read('components/TipJarIllustration.tsx')
  assert.match(jar, /feDropShadow/)
  assert.match(jar, /tipreflection-/)
  assert.match(jar, /<ellipse rx="18" ry="8"/)
  assert.match(jar, /data-tip-femur/)
  assert.match(jar, /tipJarLevel\(amount\)/)
  assert.doesNotMatch(jar, /https?:\/\//)
})

test('mobile support page places the smaller jar beside its introduction above full-width controls', () => {
  const css = read('app/globals.css')
  assert.match(read('components/SupportContent.tsx'), /className="tip-donation-intro"/)
  assert.match(css, /\.tip-donation-panel \{ grid-template-columns: 72px minmax\(0, 1fr\); gap: 14px 12px; padding: 18px 16px;/)
  assert.match(css, /\.tip-donation-intro \{ grid-column: 2; min-width: 0;/)
  assert.match(css, /\.tip-donation-copy form \{ grid-column: 1 \/ -1;/)
  assert.match(css, /\.tip-donation-jar \.tip-jar-art \{ max-width: 72px;/)
  assert.match(css, /\.tip-amounts button \{[^}]*min-height: 46px;/)
  assert.match(css, /\.tip-custom-field input \{[^}]*font-size: 16px;/)
})
