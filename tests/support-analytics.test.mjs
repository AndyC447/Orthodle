import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import test from 'node:test'
import ts from 'typescript'

const require = createRequire(import.meta.url)
const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
function route(db) {
  const exports = {}
  const code = ts.transpileModule(read('app/api/support/analytics/route.ts'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText
  new Function('require', 'exports', 'process', code)(name => {
    if (name === '@/lib/admin-session') return { hasAdminSession: request => request.headers.get('cookie') === 'admin=valid' }
    if (name === '@/lib/supabase-admin') return { getSupabaseAdmin: () => db }
    if (name === '@/lib/account-session') return {
      requireSameOrigin: request => { if (request.headers.get('origin') !== new URL(request.url).origin) throw new Error('Wrong origin') },
      readAccountJson: request => request.json(),
    }
    return require(name)
  }, exports, { env: { VERCEL_ENV: 'production' } })
  return exports
}

test('admin statistics deny access before touching the database', async () => {
  let touched = false
  const api = route({ from: () => { touched = true; throw new Error() } })
  assert.equal((await api.GET(new Request('https://orthodle.com/api/support/analytics'))).status, 401)
  assert.equal(touched, false)
})

test('missing analytics setup is explicit rather than invented zero counts', async () => {
  const query = { eq() { return this }, gte() { return this }, then(resolve) { return Promise.resolve({ error: { code: '42P01' } }).then(resolve) } }
  const api = route({ from: () => ({ select: () => query }) })
  const response = await api.GET(new Request('https://orthodle.com/api/support/analytics', { headers: { cookie: 'admin=valid' } }))
  assert.equal(response.status, 503)
  assert.equal((await response.json()).setupRequired, true)
})

test('valid public events are hashed and atomically deduplicated without identity or payment data', async () => {
  let saved, options
  const api = route({ from: table => { assert.equal(table, 'support_analytics_events'); return { upsert: async (value, opts) => { saved = value; options = opts; return { error: null } } } } })
  const visitorId = '12345678-1234-4234-8234-123456789abc'
  const response = await api.POST(new Request('https://orthodle.com/api/support/analytics', {
    method: 'POST', headers: { origin: 'https://orthodle.com', 'user-agent': 'Mozilla/5.0' }, body: JSON.stringify({ visitorId, kind: 'click' }),
  }))
  assert.equal(response.status, 200)
  assert.equal((await response.json()).recorded, true)
  assert.match(saved.visitor_hash, /^[a-f0-9]{64}$/)
  assert.notEqual(saved.visitor_hash, visitorId)
  assert.deepEqual(Object.keys(saved).sort(), ['event_day', 'event_kind', 'visitor_hash'])
  assert.deepEqual(options, { onConflict: 'event_day,event_kind,visitor_hash', ignoreDuplicates: true })
})

test('cross-origin traffic is rejected and local/test traffic is not counted', async () => {
  const api = route({ from: () => { throw new Error('Must not touch database') } })
  const external = await api.POST(new Request('https://orthodle.com/api/support/analytics', { method: 'POST', headers: { origin: 'https://evil.example' } }))
  assert.equal(external.status, 400)
  const local = await api.POST(new Request('http://localhost/api/support/analytics', { method: 'POST', headers: { origin: 'http://localhost' } }))
  assert.equal((await local.json()).recorded, false)
})

test('schema and queries enforce private, low-egress, non-polling daily counters', () => {
  const sql = read('supabase-support-analytics.sql')
  assert.match(sql, /primary key \(event_day, event_kind, visitor_hash\)/)
  assert.match(sql, /enable row level security/)
  assert.match(sql, /revoke all.*from anon, authenticated/)
  assert.doesNotMatch(sql, /drop |delete |truncate /i)
  assert.match(read('app/api/support/analytics/route.ts'), /count: 'exact', head: true/)
  assert.match(read('app/api/support/analytics/route.ts'), /readAccountJson\(request\)/)
  assert.doesNotMatch(read('components/SupportAnalytics.tsx'), /setInterval|setTimeout/)
  assert.match(read('lib/support-analytics-client.ts'), /keepalive: true/)
})
