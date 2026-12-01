import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'
import ts from 'typescript'

function load(file, require = () => { throw new Error('Unexpected import') }, clock = Date, globals = {}) {
  const exports = {}
  const compiled = ts.transpileModule(readFileSync(new URL(file, import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText
  vm.runInNewContext(compiled, { exports, require, Intl, Date: clock, ...globals })
  return exports
}
const audience = load('../lib/audience-stats.ts')
const row = (session_id, created_at) => ({ session_id, created_at })

test('counts a browser once per day across visits and guesses, with repeat days contributing to the higher total', () => {
  const result = audience.calculateAudienceStats([
    row('a', '2026-10-01T15:00:00Z'), row('a', '2026-10-01T16:00:00Z'),
    row('b', '2026-10-01T17:00:00Z'), row('a', '2026-10-02T15:00:00Z'),
  ])
  assert.equal(result.uniqueUsers, 2)
  assert.equal(result.combinedDailyUsers, 3)
})

test('UTC midnight does not split a Pacific reporting day', () => {
  const result = audience.calculateAudienceStats([
    row('a', '2026-10-01T23:59:00Z'), row('a', '2026-10-02T00:01:00Z'),
  ])
  assert.equal(result.combinedDailyUsers, 1)
})

test('Pacific midnight starts a new reporting day even within the same UTC date', () => {
  const result = audience.calculateAudienceStats([
    row('a', '2026-10-02T06:59:00Z'), row('a', '2026-10-02T07:01:00Z'),
  ])
  assert.equal(result.combinedDailyUsers, 2)
})

test('daylight saving fallback counts the repeated hour only once', () => {
  assert.equal(audience.analyticsDateISO('2026-11-01T08:30:00Z'), '2026-11-01')
  assert.equal(audience.analyticsDateISO('2026-11-01T09:30:00Z'), '2026-11-01')
  assert.equal(audience.calculateAudienceStats([
    row('a', '2026-11-01T08:30:00Z'), row('a', '2026-11-01T09:30:00Z'),
  ]).combinedDailyUsers, 1)
})

test('excluded accounts and invalid records do not inflate either count', () => {
  const result = audience.calculateAudienceStats([
    row('admin', '2026-10-01T15:00:00Z'), row('a', '2026-10-01T15:00:00Z'),
    row(null, '2026-10-01T15:00:00Z'), row('b', 'invalid'),
  ], new Set(['admin']))
  assert.equal(result.uniqueUsers, 1)
  assert.equal(result.combinedDailyUsers, 1)
  assert.equal(audience.calculateAudienceStats([]).combinedDailyUsers, 0)
})

function impactRoute(rpc, now = Date.now, compatibility) {
  const clock = { now }
  const windows = load('../lib/impact-refresh.ts', undefined, clock)
  const shared = new Map()
  return load('../app/api/impact-stats/route.ts', name => ({
    'next/cache': {
      revalidateTag: tag => { for (const key of shared.keys()) if (key.includes(tag)) shared.delete(key) },
      unstable_cache: (fn, key, options) => {
      assert.ok(options.revalidate >= 12 * 60 * 60)
      return windowId => {
        const id = JSON.stringify([key, windowId])
        if (!shared.has(id)) {
          shared.set(id, fn(windowId).catch(error => {
            shared.delete(id)
            throw error
          }))
        }
        return shared.get(id)
      }
    } },
    'next/server': { NextResponse: { json: (body, options) => ({ body, options }) } },
    '@/lib/supabase-admin': { getSupabaseAdmin: () => ({ rpc, from: () => assert.fail('Unexpected raw table access') }) },
    '@/lib/stats-exclusions': { getExcludedStatsSessionIds: async () => ['user-0'] },
    '@/lib/impact-refresh': windows,
    '@/lib/admin-session': { isAdminRequest: (_request, value) => value === 'admin-test' },
    '@/lib/analytics-compatibility': { readCompatibilityAnalytics: compatibility },
  }[name]), clock, { process: { env: { ADMIN_PASSWORD: 'admin-test' } } })
}

test('the public snapshot shares two compact aggregates and applies exclusions', async () => {
  let reads = 0
  const summary = { uniqueUsers: 1001, combinedDailyUsers: 1002, usersReached: 1002 }
  const route = impactRoute(async (name, args) => {
    reads++
    assert.ok(['orthodle_impact_activity', 'orthodle_impact_daily'].includes(name))
    assert.deepEqual(args.excluded_ids, ['user-0'])
    return { data: summary }
  })
  const results = await Promise.all([route.GET(), route.GET(), route.GET()])
  assert.equal(reads, 2)
  for (const result of results) {
    assert.equal(result.body.combinedDailyUsers, summary.combinedDailyUsers)
    assert.match(result.options.headers['Cache-Control'], /^public,/)
  }
})

test('permission errors never fall back to downloading raw rows', async () => {
  const route = impactRoute(async () => ({ error: { code: '42501' } }))
  const result = await route.GET()
  assert.equal(result.options.status, 503)
  assert.equal(result.options.headers['Cache-Control'], 'private, no-store')
})

test('missing summary functions use the cached compatibility report instead of breaking user counts', async () => {
  const route = impactRoute(async () => ({ error: { code: 'PGRST202' } }), Date.now,
    async () => ({ activity: { combinedDailyUsers: 90, totalGuesses: 200 }, daily: { countriesReached: 77 } }))
  const result = await route.GET()
  assert.equal(result.body.combinedDailyUsers, 90)
  assert.equal(result.body.countriesReached, 77)
  assert.equal(result.options.status, undefined)
})

test('activity updates twice daily while cases and geography update once daily', async () => {
  let now = Date.parse('2026-11-14T00:01:00Z')
  let activityReads = 0
  let dailyReads = 0
  const route = impactRoute(async name => ({ data: name === 'orthodle_impact_activity'
    ? { totalGuesses: ++activityReads }
    : { countriesReached: ++dailyReads } }), () => now)
  const first = await route.GET()
  assert.equal(first.body.totalGuesses, 1)
  assert.equal(first.body.countriesReached, 1)
  assert.equal(first.options.headers['Cache-Control'], 'public, max-age=60, s-maxage=60')
  now = Date.parse('2026-11-14T11:59:30Z')
  const endOfWindow = await route.GET()
  assert.equal(endOfWindow.body.totalGuesses, 1)
  now = Date.parse('2026-11-14T12:00:00Z')
  const afternoon = (await route.GET()).body
  assert.equal(afternoon.totalGuesses, 2)
  assert.equal(afternoon.countriesReached, 1)
  now = Date.parse('2026-11-14T23:59:59Z')
  assert.equal((await route.GET()).body.totalGuesses, 2)
  now = Date.parse('2026-11-15T00:00:00Z')
  assert.equal((await route.GET()).body.totalGuesses, 3)
  assert.equal(dailyReads, 2)
})

test('manual refresh is admin-only, never cached publicly, and does not re-read daily counters', async () => {
  let activityReads = 0
  let dailyReads = 0
  const route = impactRoute(async name => ({ data: name === 'orthodle_impact_activity'
    ? { totalGuesses: ++activityReads, combinedDailyUsers: activityReads, archiveGuesses: activityReads }
    : { caseCount: ++dailyReads, countriesReached: dailyReads } }))
  const request = password => ({ json: async () => ({ password }) })
  assert.equal((await route.POST(request('wrong'))).options.status, 401)
  assert.equal(activityReads + dailyReads, 0)
  await route.GET()
  const [one, two] = await Promise.all([route.POST(request('admin-test')), route.POST(request('admin-test'))])
  assert.equal(one.body.totalGuesses, 2)
  assert.equal(two.body.combinedDailyUsers, 2)
  assert.equal(one.body.archiveGuesses, 2)
  assert.equal(one.body.caseCount, 1)
  assert.equal(one.body.countriesReached, 1)
  assert.equal(one.options.headers['Cache-Control'], 'private, no-store')
  assert.equal(activityReads, 2)
  assert.equal(dailyReads, 1)
  assert.equal((await route.GET()).body.totalGuesses, 2)
})
test('archive plays use the submission day and deduplicate browser/case pairs', () => {
  const guess = (session_id, case_id, case_date, created_at) => ({ session_id, case_id, cases: { case_date }, created_at })
  const daily = guess('a', 'one', '2026-05-01', '2026-05-01T18:00:00Z')
  assert.equal(audience.isArchiveGuess(daily), false)
  assert.equal(audience.countArchivePlays([
    daily,
    guess('a', 'one', '2026-05-01', '2026-05-02T18:00:00Z'),
    guess('a', 'one', '2026-05-01', '2026-05-03T18:00:00Z'),
    guess('b', 'one', '2026-05-01', '2026-05-02T18:00:00Z'),
    guess('a', 'two', '2026-05-01', '2026-05-02T18:00:00Z'),
    guess('a', 'future', '2026-06-01', '2026-05-02T18:00:00Z'),
    guess(null, 'two', '2026-05-01', '2026-05-02T18:00:00Z'),
  ]), 3)
})

test('archive classification respects Pacific midnight and missing data', () => {
  const base = { session_id: 'a', case_id: 'one', cases: [{ case_date: '2026-10-02' }] }
  assert.equal(audience.isArchiveGuess({ ...base, created_at: '2026-10-03T06:59:00Z' }), false)
  assert.equal(audience.isArchiveGuess({ ...base, created_at: '2026-10-03T07:00:00Z' }), true)
  assert.equal(audience.isArchiveGuess({ ...base, created_at: 'invalid' }), false)
  assert.equal(audience.isArchiveGuess({ ...base, cases: null, created_at: '2026-10-03T07:00:00Z' }), false)
})
