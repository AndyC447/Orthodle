import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import ts from 'typescript'

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8')
function load(file, imports = {}, globals = {}) {
  const exports = {}
  const code = ts.transpileModule(read(file), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText
  new Function('exports', 'require', ...Object.keys(globals), code)(
    exports, name => imports[name], ...Object.values(globals),
  )
  return exports
}
const audience = load('../lib/audience-stats.ts')
const { buildAnalyticsSnapshot } = load('../lib/analytics-snapshot.ts', { './audience-stats': audience })
const now = new Date().toISOString()
const today = audience.analyticsDateISO(now)
const cases = [
  { id: 'daily', case_date: today, level: 'med_student' },
  { id: 'archive', case_date: '2026-05-01', level: 'med_student' },
]
const visits = [
  { session_id: 'one', created_at: '2026-05-01T20:00:00Z', geo_country: 'US', geo_city: 'New+York' },
  { session_id: 'one', created_at: now, geo_country: 'US', geo_city: 'New York' },
  { session_id: 'two', created_at: now, geo_country: 'BR', geo_city: 'S%C3%A3o%20Paulo' },
  { session_id: 'excluded', created_at: now, geo_country: 'CA', geo_city: 'Hidden' },
]
const guesses = [
  { session_id: 'one', case_id: 'daily', created_at: now, is_correct: false },
  { session_id: 'one', case_id: 'daily', created_at: now, is_correct: true },
  { session_id: 'two', case_id: 'archive', created_at: now, is_correct: true },
  { session_id: 'two', case_id: 'archive', created_at: now, is_correct: true },
  { session_id: 'excluded', case_id: 'daily', created_at: now, is_correct: true },
]
const expected = () => buildAnalyticsSnapshot(visits, guesses, cases, today, new Set(['excluded']))

test('compatibility counters preserve deduplication, daily/archive splits, exclusions and new/returning users', () => {
  const result = expected()
  assert.equal(result.activity.combinedDailyUsers, 3)
  assert.equal(result.activity.uniqueUsers, 2)
  assert.equal(result.summary.todayUsers, 2)
  assert.equal(result.summary.todayNewUsers, 1)
  assert.equal(result.summary.todayReturningUsers, 1)
  assert.equal(result.summary.todayCaseUsers, 1)
  assert.equal(result.summary.todayCaseGuesses, 2)
  assert.equal(result.summary.todayArchiveUsers, 1)
  assert.equal(result.summary.todayArchiveGuesses, 2)
  assert.equal(result.summary.archivePlays, 1)
  assert.equal(result.summary.guessAccuracy, 75)
  assert.equal(result.daily.countriesReached, 2)
  assert.equal(JSON.stringify(result).includes('session_id'), false)
})

test('public and admin compatibility reads share one persisted twelve-hour report', async () => {
  const counts = []
  const shared = new Map()
  const tables = { visits, guesses, cases }
  const module = load('../lib/analytics-compatibility.ts', {
    'server-only': {},
    'next/cache': {
      unstable_cache: (fn, key, options) => {
        assert.ok([300, 86_400].includes(options.revalidate))
        return (...args) => {
          const cacheKey = JSON.stringify([key, args])
          if (!shared.has(cacheKey)) shared.set(cacheKey, fn(...args))
          return shared.get(cacheKey)
        }
      },
      revalidateTag: () => shared.clear(),
    },
    './admin-dashboard': load('../lib/admin-dashboard.ts'),
    './audience-stats': audience,
    './analytics-snapshot': { buildAnalyticsSnapshot },
    './impact-refresh': load('../lib/impact-refresh.ts'),
    './stats-exclusions': { getExcludedStatsSessionIds: async () => ['excluded'] },
    './supabase-admin': { getSupabaseAdmin: () => ({ from(table) {
      counts.push(table)
      return { select() { return this }, order() { return this },
        range(from, to) { return { abortSignal: async () => ({ data: tables[table].slice(from, to + 1) }) } },
      }
    } }) },
  })
  const [one, two] = await Promise.all([module.readCompatibilityAnalytics(), module.readCompatibilityAnalytics()])
  assert.deepEqual(one, expected())
  assert.equal(one, two)
  await module.readCompatibilityAnalytics()
  assert.equal(counts.length, 3)
})

test('admin report authorizes before reading and returns only the compact summary', async () => {
  let reads = 0
  const route = load('../app/api/admin/analytics/route.ts', {
    'next/server': { NextResponse: { json: (body, init) => Response.json(body, init) } },
    '@/lib/admin-session': { isAdminRequest: (_request, value) => value === 'admin-test' },
    '@/lib/analytics-compatibility': { readCompatibilityAnalytics: async () => { reads++; return expected() } },
  }, { process: { env: { ADMIN_PASSWORD: 'admin-test' } } })
  const request = password => ({ json: async () => ({ password }) })
  assert.equal((await route.POST(request('wrong'))).status, 401)
  assert.equal(reads, 0)
  const response = await route.POST(request('admin-test'))
  assert.equal(response.headers.get('cache-control'), 'private, no-store')
  assert.deepEqual(await response.json(), { summary: expected().summary })
})

function clientLoader(fetch, brokenStorage = false) {
  const source = read('../app/admin/page.tsx')
  const ast = ts.createSourceFile('admin.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  let block
  function visit(node) {
    if (ts.isFunctionDeclaration(node) && node.name?.text === 'loadAnalytics') block = node.getText(ast)
    ts.forEachChild(node, visit)
  }
  visit(ast)
  const state = {}
  const globals = {
    analyticsLoading: false, today, ADMIN_ANALYTICS_CACHE_KEY: 'test',
    setAnalyticsLoading: value => { state.loading = value },
    setAnalyticsError: value => { state.error = value },
    setAnalyticsSummary: value => { state.summary = value },
    setAnalyticsLoaded: value => { state.loaded = value },
    window: { setTimeout: () => 1, clearTimeout() {}, sessionStorage: {
      getItem: () => 'admin-test',
      setItem() { if (brokenStorage) throw Error('Blocked') },
    } },
    fetchAdmin: fetch,
  }
  const code = ts.transpileModule(block, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText
  const load = new Function(...Object.keys(globals), code + ';return loadAnalytics;')(...Object.values(globals))
  return { load, state }
}

test('a failed analytics request always exits loading and presents a retryable error', async () => {
  for (const fetch of [
    async () => { throw Error('Network interrupted') },
    async () => Response.json({ error: 'Unlock admin to view analytics.' }, { status: 401 }),
  ]) {
    const h = clientLoader(fetch)
    await h.load()
    assert.equal(h.state.loading, false)
    assert.ok(h.state.error)
    assert.equal(h.state.loaded, undefined)
  }
})

test('browser storage errors do not discard loaded analytics', async () => {
  const h = clientLoader(async () => Response.json({ summary: expected().summary }), true)
  await h.load()
  assert.equal(h.state.loading, false)
  assert.equal(h.state.error, '')
  assert.deepEqual(h.state.summary, expected().summary)
  assert.equal(h.state.loaded, true)
})
