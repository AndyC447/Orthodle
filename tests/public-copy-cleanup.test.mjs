import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import test from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import ts from 'typescript'

const require = createRequire(import.meta.url)
const read = path => readFileSync(new URL(path, import.meta.url), 'utf8')
function load(path, mocks = {}) {
  const exports = {}
  const code = ts.transpileModule(read(path), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText
  new Function('require', 'exports', code)(name => mocks[name] ?? require(name), exports)
  return exports
}

test('Stats shows one count per distribution row and keeps streak totals and quiz metrics', () => {
  const quiz = { played: 0, wins: 0, losses: 0, winRate: 0 }
  const summary = {
    gamesPlayed: 7, winRate: 100, currentStreak: 3, longestStreak: 4,
    guessDistribution: { 1: 7, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 }, anatomy: quiz, classification: quiz,
  }
  const { default: StatsPage } = load('../app/stats/page.tsx', {
    react: { useEffect() {}, useState: () => [summary, () => {}] },
    '@/components/Header': { Header: () => null },
    '@/components/PublicFooter': { PublicFooter: () => null },
    '@/components/StreakRewards': { StreakRewards: () => null },
    '@/lib/supabase': {}, '@/lib/anatomy-quiz': {}, '@/lib/utils': {},
  })
  const html = renderToStaticMarkup(createElement(StatsPage))
  const distribution = html.slice(html.indexOf('Daily Case Solve Distribution'), html.indexOf('Anatomy Quiz'))
  assert.equal((distribution.match(/>7<\/div>/g) || []).length, 1)
  assert.match(distribution, /style="width:100%"><\/div>/)
  assert.doesNotMatch(html, /streak alive|streak started|No active streak yet|orthodle-stats-streak-ember/)
  for (const label of ['Your stats', 'Current streak', 'Longest streak', 'Games played', 'Anatomy Quiz', 'Classification Quiz', 'Reset stats']) assert.ok(html.includes(label), label)
  assert.match(read('../app/stats/page.tsx'), /<StreakRewards summary=\{statsSnapshot\} collection/)
})

test('public examples omit the repeated word while admin labels and disclosure semantics stay intact', () => {
  const helpers = load('../lib/impact-examples.ts')
  const { ImpactExamples } = load('../components/ImpactExamples.tsx', {
    '@/components/EmbeddedCasePlayer': { EmbeddedCasePlayer: () => null },
    '@/components/ImpactCasePicker': { ImpactCasePicker: () => null },
    '@/lib/impact-examples': helpers,
  })
  const initialExamples = {
    selection: { featured: 'daily', anatomy: 'anatomy', classification: 'classification' },
    cases: ['daily', 'anatomy', 'classification'].map(id => ({ id, case_date: '2026-12-01', level: 'med_student', category: 'Trauma' })),
  }
  const publicHTML = renderToStaticMarkup(createElement(ImpactExamples, { initialExamples }))
  const adminHTML = renderToStaticMarkup(createElement(ImpactExamples, { initialExamples, adminMode: true }))
  assert.match(publicHTML, />Try an example<\/h2>/)
  for (const label of ['Daily case', 'Anatomy', 'Classification']) {
    assert.ok(publicHTML.includes(`${label}</button>`))
    assert.ok(!publicHTML.includes(`${label} example</button>`))
    assert.ok(adminHTML.includes(`${label} example</button>`))
  }
  for (const key of ['featured', 'anatomy', 'classification']) {
    assert.ok(publicHTML.includes(`aria-controls="example-player-${key}"`))
    assert.ok(publicHTML.includes(`aria-labelledby="example-toggle-${key}"`))
  }
})

test('Groups retains accessible headings, membership actions and search labels without repeated introductions', () => {
  const source = read('../app/groups/page.tsx')
  assert.match(source, /<h1 className="sr-only">\{activeGroupsTab/)
  for (const text of ['Learn together. Build a streak.', 'Your members, progress, and weekly achievements in one place.', 'Make it yours, track your progress, and keep your account connected.', 'Start your group']) assert.ok(!source.includes(text), text)
  for (const text of ['Join with code', 'Create group', 'Show leaderboard scoring guide', 'How it works']) assert.ok(source.includes(text), text)
  assert.match(source, /<span className="sr-only">Find a group<\/span>/)
  for (const path of ['../app/groups/page.tsx', '../app/groups/[groupId]/page.tsx']) {
    assert.match(read(path), /<span className="sr-only">Find a teammate<\/span>/)
  }
})

test('Archives keeps actionable links, completion status, calendar legend and helpful empty states', () => {
  const source = read('../app/archive/page.tsx')
  assert.doesNotMatch(source, /Choose a case to play or revisit|Pending · Open case/)
  for (const text of ['✓ Completed · Play again', "'Open case'", 'Pending</span>', 'Completed</span>', 'Try another month or clear your filters.']) assert.ok(source.includes(text), text)
})

test('the submission page uses one form heading without removing field guidance or actions', () => {
  const source = read('../app/submit/page.tsx')
  assert.doesNotMatch(source, /Full submission|Use the full form if/)
  for (const text of ['Build the full case', 'Recommend a case idea', 'Submit case', 'Send idea', 'Teaching Point', 'aria-expanded={showFullSubmission}']) assert.ok(source.includes(text), text)
})
