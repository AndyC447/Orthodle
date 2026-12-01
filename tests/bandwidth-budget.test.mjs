import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import ts from 'typescript'
import { buildGroupAggregatesFromRows, fetchAllRows } from '../lib/groups-leaderboard.js'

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

function refreshHarness(refresh) {
  let now = 1_000
  let tick
  let cleared = false
  const listeners = new Map()
  const target = {
    addEventListener: (key, fn) => listeners.set(key, fn),
    removeEventListener: (key, fn) => { assert.equal(listeners.get(key), fn); listeners.delete(key) },
  }
  const document = { ...target, visibilityState: 'visible' }
  const { startVisibleRefresh } = load('../lib/visible-refresh.ts', {}, {
    Date: { now: () => now }, document,
    window: { ...target, setInterval: (fn, ms) => { tick = fn; assert.equal(ms, 30 * 60_000); return 1 },
      clearInterval: () => { cleared = true } },
  })
  const stop = startVisibleRefresh(refresh)
  return { listeners, document, stop, tick: () => tick(), advance: () => { now += 30 * 60_000 }, cleared: () => cleared }
}

test('background reads wait thirty minutes, skip hidden tabs, coalesce focus, and clean up', async () => {
  let calls = 0
  let resolve
  const h = refreshHarness(() => { calls++; return new Promise(done => { resolve = done }) })
  await h.listeners.get('focus')()
  assert.equal(calls, 0)
  h.advance()
  h.document.visibilityState = 'hidden'
  await h.tick()
  assert.equal(calls, 0)
  h.document.visibilityState = 'visible'
  const running = h.listeners.get('visibilitychange')()
  await h.listeners.get('focus')()
  h.advance()
  await h.tick()
  assert.equal(calls, 1)
  resolve(); await running
  h.stop()
  assert.equal(h.listeners.size, 0)
  assert.equal(h.cleared(), true)
  await h.tick()
  assert.equal(calls, 1)
})

test('background failures do not create an immediate focus/retry loop', async () => {
  let calls = 0
  const h = refreshHarness(async () => { calls++; throw Error('Offline') })
  h.advance(); await h.tick()
  await h.listeners.get('focus')()
  await h.listeners.get('visibilitychange')()
  assert.equal(calls, 1)
  h.advance(); await h.tick()
  assert.equal(calls, 2)
  h.stop()
})

function persistedCache() {
  const saved = new Map()
  return {
    unstable_cache: (fn, key) => (...args) => {
      const id = JSON.stringify([key, args])
      if (!saved.has(id)) {
        const request = Promise.resolve().then(() => fn(...args))
          .catch(error => { saved.delete(id); throw error })
        saved.set(id, request)
      }
      return saved.get(id)
    },
    revalidateTag: () => saved.clear(),
  }
}

function groupRoute() {
  const calls = []
  const tables = {
    groups: [{ id: 'g', name: 'Group', icon: null }],
    group_members: [{ id: 'member', group_id: 'g', session_id: 'one', display_name: 'Player', created_at: '2026-01-01' }],
    guesses: [
      { session_id: 'one', case_id: 'c', created_at: '2026-11-30T18:00:00Z', is_correct: true },
      { session_id: 'one', case_id: 'old', created_at: '2026-11-01T18:00:00Z', is_correct: true },
    ],
    cases: [{ id: 'c', case_date: '2026-11-30', level: 'med_student', answer: 'Example' }],
    group_scoring_settings: null,
  }
  const route = load('../app/api/groups/leaderboard/route.ts', {
    'next/cache': persistedCache(),
    'next/server': { NextResponse: { json: (body, init) => Response.json(body, init) } },
    '@/lib/groups-leaderboard': { buildGroupAggregatesFromRows, fetchAllRows },
    '@/lib/group-scoring': { DEFAULT_GROUP_SCORING_SETTINGS: {}, normalizeGroupScoringSettings: value => value },
    '@/lib/supabase-admin': { getSupabaseAdmin: () => ({ from(table) {
      const call = { table }; calls.push(call)
      let rows = tables[table]
      return {
        select(fields) { assert.notEqual(fields, '*'); return this }, order() { return this },
        in() { return this }, eq() { return this }, range(from, to) { rows = rows.slice(from, to + 1); return this },
        gte(key, value) { call.start = value; rows = rows.filter(row => row[key] >= value); return this },
        lte(key, value) { call.end = value; rows = rows.filter(row => row[key] <= value); return this },
        async maybeSingle() { return { data: rows } },
        then(resolve) { resolve({ data: rows }) },
      }
    } }) },
  })
  return { route, calls }
}

test('concurrent and repeat group requests share a cached compact leaderboard and preserve weekly filtering', async () => {
  const h = groupRoute()
  const url = 'https://orthodle.com/api/groups/leaderboard?window=week&startIso=2026-11-30T08:00:00Z&endIso=2026-12-07T07:59:59.999Z'
  const [a, b] = await Promise.all([h.route.GET(new Request(url)), h.route.GET(new Request(url))])
  assert.equal(a.status, 200)
  assert.deepEqual(await a.json(), await b.json())
  const snapshot = await (await h.route.GET(new Request(url))).json()
  assert.equal(snapshot.aggregates[0].totalSolves, 1)
  assert.equal(h.calls.filter(call => call.table === 'guesses').length, 1)
  assert.equal(h.calls.find(call => call.table === 'guesses').start, '2026-11-30T08:00:00.000Z')
  assert.equal('guesses' in snapshot, false)
  assert.match(a.headers.get('cache-control'), /s-maxage=/)
  const allTime = await h.route.GET(new Request('https://orthodle.com/api/groups/leaderboard?window=all-time'))
  assert.equal((await allTime.json()).aggregates[0].totalSolves, 2)
})

test('missing, malformed, reversed or oversized weekly dates never fall through to an all-history read', async () => {
  const h = groupRoute()
  for (const query of ['', '?window=invalid', '?window=week&startIso=nope',
    '?startIso=2026-12-02&endIso=2026-12-01', '?startIso=2026-01-01&endIso=2026-12-01']) {
    const response = await h.route.GET(new Request(`https://orthodle.com/api/groups/leaderboard${query}`))
    assert.equal(response.status, 400)
    assert.equal(response.headers.get('cache-control'), 'no-store')
  }
  assert.equal(h.calls.length, 0)
})

test('failed history scans share a short negative cache instead of rescanning for each visitor', async () => {
  let scans = 0
  const audience = load('../lib/audience-stats.ts')
  const { readCompatibilityAnalytics } = load('../lib/analytics-compatibility.ts', {
    'server-only': {}, 'next/cache': persistedCache(),
    './admin-dashboard': load('../lib/admin-dashboard.ts'), './audience-stats': audience,
    './analytics-snapshot': load('../lib/analytics-snapshot.ts', { './audience-stats': audience }),
    './impact-refresh': load('../lib/impact-refresh.ts'),
    './stats-exclusions': { getExcludedStatsSessionIds: async () => [] },
    './supabase-admin': { getSupabaseAdmin: () => { scans++; throw Error('Unavailable') } },
  })
  await assert.rejects(readCompatibilityAnalytics(), /temporarily unavailable/)
  await assert.rejects(readCompatibilityAnalytics(), /temporarily unavailable/)
  assert.equal(scans, 1)
  await assert.rejects(readCompatibilityAnalytics(true), /temporarily unavailable/)
  assert.equal(scans, 2)
})

test('group pages no longer react to every guess, and similar cases reuse the archive catalog', () => {
  for (const file of ['../app/groups/page.tsx', '../app/groups/[groupId]/page.tsx']) {
    const source = read(file)
    assert.match(source, /startVisibleRefresh\(/)
    assert.doesNotMatch(source, /postgres_changes/)
  }
  assert.match(read('../app/admin/page.tsx'), /startVisibleRefresh\(\(\) => refreshCasesRef.current\(\)\)/)
  const similar = read('../components/SimilarCaseAction.tsx')
  assert.match(similar, /loadArchiveCatalog\(today\)/)
  assert.doesNotMatch(similar, /from\('cases'\)/)
  assert.match(similar, /\.eq\('session_id', session\)/)
})
