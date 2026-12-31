import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')

test('every active public support entry point records link activation through one shared wrapper', () => {
  for (const path of ['components/Header.tsx', 'components/SupportCallout.tsx', 'components/SupportFooterLink.tsx', 'components/ImpactProfile.tsx']) {
    assert.match(read(path), /<SupportTrackedLink[\s\S]*?href="\/support"/)
  }
  const link = read('components/SupportTrackedLink.tsx')
  assert.match(link, /onClick\?\.\(event\)/)
  assert.match(link, /if \(!event\.defaultPrevented\) recordSupportClick\(\)/)
})

test('direct support-page landings record views independently from link clicks', () => {
  const page = read('components/SupportContent.tsx')
  assert.match(page, /useSupportPageView\(\)/)
  assert.doesNotMatch(page, /recordSupportClick\(\)/)
})

test('admin support counts are mounted only when Analytics is expanded', () => {
  const page = read('app/admin/page.tsx')
  assert.match(page, /\{showAnalytics && \([\s\S]*?<SupportAnalytics \/>/)
})

test('privacy describes the pseudonymous daily counting limits without claiming verified people', () => {
  assert.match(read('lib/legal-content.ts'), /Repeat interactions from the same browser are counted once per event type per day; these are not verified counts of people or payments/)
})
