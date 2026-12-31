import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import ts from 'typescript'

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8')
const exports = {}
new Function('exports', ts.transpileModule(read('../lib/answer-reveal-scroll.ts'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText)(exports)
const element = (top, height = 80) => ({ getBoundingClientRect: () => ({ top, height }) })

test('reveal stops at the tip banner, keeping an eight-pixel gap below a visible header', () => {
  assert.equal(exports.answerRevealScrollTop(element(400), element(520), 200, 60), 532)
})
test('a scrolled-away header does not leave an unnecessary gap', () => {
  assert.equal(exports.answerRevealScrollTop(element(400), element(520), 200, -50), 592)
})
test('dismissed, unavailable or zero-height tip banners fall back to the answer', () => {
  assert.equal(exports.answerRevealScrollTop(null, element(520), 200, 60), 652)
  assert.equal(exports.answerRevealScrollTop(element(400, 0), element(520), 200, 60), 652)
  assert.equal(exports.answerRevealScrollTop(null, null, 200, 60), 200)
})
test('both reveal phases reevaluate the shared target, including when a banner mounts late', () => {
  assert.equal(exports.answerRevealScrollTop(null, element(520), 200, 60), 652)
  assert.equal(exports.answerRevealScrollTop(element(400), element(520), 200, 60), 532)
  assert.equal(exports.answerRevealScrollTop(element(20), null, 0, 60), 0)
  const home = read('../app/page.tsx')
  assert.equal((home.match(/^\s+solvedRevealTargetY,/gm) || []).length, 2)
  assert.match(home, /<SupportCallout cardRef=\{solvedSupportRef\}/)
  assert.match(read('../components/SupportCallout.tsx'), /<aside ref=\{cardRef\}/)
})
test('compact mobile banner retains accessible labels and full-sized controls', () => {
  const card = read('../components/SupportCallout.tsx')
  assert.match(card, /aria-label="Leave a tip"/)
  assert.match(card, /aria-label="Not now"/)
  assert.match(card, /className="tip-card-action-short" aria-hidden="true">Tip/)
  assert.match(read('../app/globals.css'), /\.tip-gold-button, \.tip-not-now \{ min-height: 44px; min-width: 44px;/)
})
