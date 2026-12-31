import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import test from 'node:test'
import ts from 'typescript'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

const require = createRequire(import.meta.url)
const read = file => readFileSync(new URL(file, import.meta.url), 'utf8')
function load(file, imports = {}, env = {}) {
  const exports = {}
  const code = ts.transpileModule(read(file), { compilerOptions: { module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText
  new Function('require', 'exports', 'process', code)(name => {
    if (name in imports) return imports[name]
    if (name.startsWith('@/')) return load(`../${name.slice(2)}${name.includes('/components/') ? '.tsx' : '.ts'}`, {}, env)
    return require(name)
  }, exports, { env })
  return exports
}

test('the older hosted-link framework remains validated and dormant for optional future methods', () => {
  const support = load('../lib/support.ts')
  assert.deepEqual(support.getSupportOptions(), [])
  const links = { stripe: 'https://buy.stripe.com/Abc123', paypal: 'https://paypal.me/Orthodle', venmo: 'https://venmo.com/u/Orthodle',
    cashapp: 'https://cash.app/$Orthodle', kofi: 'https://ko-fi.com/orthodle', buymeacoffee: 'https://buymeacoffee.com/orthodle' }
  for (const [provider, url] of Object.entries(links)) assert.equal(support.validateSupportUrl(provider, url), url)
  for (const [provider, url] of [
    ['stripe', 'javascript:alert(1)'], ['stripe', 'http://buy.stripe.com/Abc123'], ['stripe', 'https://buy.stripe.com.evil.example/Abc123'],
    ['stripe', 'https://evil.example@buy.stripe.com/Abc123'], ['stripe', 'https://buy.stripe.com:8443/Abc123'], ['stripe', 'https://buy.stripe.com/Abc123#x'],
    ['paypal', 'https://www.paypal.com/signin'], ['venmo', 'https://venmo.com/login'], ['venmo', 'https://venmo.com/code?user_id=bad'],
    ['cashapp', 'https://cash.app/$12345'], ['kofi', 'https://ko-fi.com/login'], ['buymeacoffee', 'https://buymeacoffee.com/dashboard'],
  ]) assert.equal(support.validateSupportUrl(provider, url), null)
  assert.equal(load('../lib/support.ts', {}, { NODE_ENV: 'production' }).validateSupportUrl('stripe', 'https://buy.stripe.com/test_example'), null)
})

test('the donation form starts unselected, uses the four presets and includes the supplied jar', () => {
  const { SupportContent } = load('../components/SupportContent.tsx')
  const html = renderToStaticMarkup(createElement(SupportContent))
  for (const amount of ['$3', '$5', '$10', '$25']) assert.ok(html.includes(amount))
  assert.equal((html.match(/aria-pressed="true"/g) || []).length, 0)
  assert.equal((html.match(/aria-pressed="false"/g) || []).length, 4)
  assert.match(html, /Other amount/)
  assert.match(html, /class="sr-only">Other amount/)
  assert.match(html, /placeholder="Other amount"/)
  assert.match(html, /Leave a tip/)
  assert.doesNotMatch(html, /role="alert"/)
  assert.match(html, /class="tip-checkout-legal"/)
  assert.match(html, /A glass tip jar filling with coins/)
  assert.match(html, /Orthodle is free and built by one medical student/)
  assert.match(html, /a tip helps cover hosting and is greatly appreciated!/)
  assert.doesNotMatch(html, /One time only|finish on a secure checkout page/)
  assert.match(html, /data-tip-femur/)
  assert.doesNotMatch(html, /<iframe|<script|credit-card-number|support-rewards|\/support\/claim|Start over/)
})

test('checkout is honestly disabled before configuration and does not falsely thank a visitor', () => {
  const { SupportContent } = load('../components/SupportContent.tsx')
  const html = renderToStaticMarkup(createElement(SupportContent))
  assert.match(html, /Checkout is being set up/)
  assert.match(html, /type="submit"[^>]*disabled/)
  assert.doesNotMatch(html, /<h1[^>]*>Thank you\./)
  const ready = renderToStaticMarkup(createElement(SupportContent, { checkoutReady: true }))
  assert.doesNotMatch(ready, /Checkout is being set up/)
  assert.doesNotMatch(ready, /type="submit"[^>]*disabled/)
})

test('the simplified tip jar omits the FAQ block and checkout note', () => {
  const { SupportContent } = load('../components/SupportContent.tsx')
  const html = renderToStaticMarkup(createElement(SupportContent))
  for (const text of ['Where does it go?', 'Do I get anything extra?', 'Is it tax deductible?', 'Tipped by mistake?', 'tip-faq', 'tip-checkout-note']) assert.ok(!html.includes(text))
  assert.match(html, /class="font-serif">Orthodle is free/)
})

test('the compact tip card sits between the case and correct answer, never in embedded/admin previews', () => {
  const home = read('../app/page.tsx'), position = home.indexOf('<SupportCallout cardRef={solvedSupportRef} />')
  assert.ok(position > home.indexOf('{showAnswerInputShell && <div'))
  assert.ok(position < home.indexOf('ref={solvedCardRef}'))
  assert.ok(position < home.indexOf('{renderTeachingPoint(teachingPoint, dailyCase)}'))
  assert.ok(position < home.indexOf('<SimilarCaseAction current={dailyCase} />'))
  assert.ok(position < home.indexOf('Share the case'))
  assert.match(home.slice(position - 90, position), /!isEmbeddedExample && !isAdminPreview/)
  assert.match(home.slice(position - 100, position), /roundComplete && dailyCase && !isEmbeddedExample && !isAdminPreview/)
  assert.match(read('../components/SupportCallout.tsx'), /Built by one med student\. Tips help cover hosting costs!/)
  assert.equal((home.match(/<SupportCallout cardRef=\{solvedSupportRef\} \/>/g) || []).length, 1)
  assert.doesNotMatch(read('../components/PublicImpactPage.tsx'), /SupportCallout/)
  assert.match(read('../components/SupportCallout.tsx'), /useTipCheckoutReady/)
  assert.match(read('../components/SupportCallout.tsx'), /preview && process.env.NODE_ENV === 'development'/)
  assert.match(read('../app/support/preview/page.tsx'), /process.env.NODE_ENV !== 'development'\) notFound\(\)/)
})

test('similar-case and share buttons share their dimensions and compact tip layout stays side-by-side on mobile', () => {
  const similar = read('../components/SimilarCaseAction.tsx')
  assert.match(similar, /orthodle-solved-action/)
  assert.match(similar, /w-full max-w-\[460px\]/)
  assert.match(similar, /w-full rounded-lg border px-4 py-2 font-semibold/)
  assert.doesNotMatch(similar, /text-(base|lg|xl)/)
  const styles = read('../app/globals.css')
  assert.match(styles, /grid-template-areas: "jar copy actions"/)
  assert.match(styles, /\.tip-card-copy \{ grid-area: copy/)
  assert.match(styles, /\.tip-card-actions \{ grid-area: actions/)
  assert.match(styles, /\.tip-gold-button, \.tip-not-now \{ min-height: 44px/)
})

test('the footer restores the advice shortcut without an admin label and keeps support independent of dismissal', () => {
  const footer = read('../components/PublicFooter.tsx')
  assert.match(footer, /Not medical <Link href="\/admin" className="footer-admin-shortcut">advice<\/Link>\./)
  assert.doesNotMatch(footer, />Admin</)
  assert.match(footer, /<SupportFooterLink \/>/)
  assert.ok(footer.indexOf('<SupportFooterLink />') > footer.indexOf('footer-admin-shortcut'))
  assert.ok(footer.indexOf('<SupportFooterLink />') < footer.indexOf('mailto:contact@orthodle.com'))
  const link = read('../components/SupportFooterLink.tsx')
  assert.match(link, /useTipCheckoutReady/)
  assert.match(link, /href="\/support"/)
  assert.match(link, /Feeling generous\? Support Orthodle!/)
  assert.doesNotMatch(link, /readTipDismissal|TIP_DISMISS_KEY/)
})

test('the hamburger support entry and shared page theme remain intact', () => {
  const header = read('../components/Header.tsx')
  assert.match(header, /href="\/support"/)
  const page = read('../app/support/page.tsx')
  assert.match(page, /bone-arcade orthodle-page-frame/)
  assert.match(page, /<Header \/>/); assert.match(page, /<PublicFooter \/>/)
  assert.match(page, /checkoutReady=\{tipCheckoutReady\(\)\}/)
})

test('tip celebration only mounts after verified payment and respects reduced motion', () => {
  const content = read('../components/SupportContent.tsx')
  assert.match(content, /confirmedAmount !== null && <TipThankYouCelebration/)
  assert.ok(content.indexOf('setConfirmedAmount(data.amountCents)') > content.indexOf('!data.confirmed'))
  const celebration = read('../components/TipThankYouCelebration.tsx')
  assert.match(celebration, /length: 210/)
  assert.match(celebration, /prefers-reduced-motion: reduce/)
  assert.match(celebration, /clearTimeout/)
  assert.match(celebration, /aria-hidden="true"/)
  assert.doesNotMatch(celebration, /scrollIntoView|scrollTo|fetch\(/)
  const styles = read('../app/globals.css')
  assert.match(styles, /\.tip-celebration \{[^}]*pointer-events: none/)
})
