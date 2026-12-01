import assert from 'node:assert/strict'
import * as crypto from 'node:crypto'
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

function sessions(env = { ADMIN_PASSWORD: 'test-password', SUPABASE_SERVICE_ROLE_KEY: 'server-only-test-key' }) {
  let now = Date.parse('2026-12-01T18:00:00Z')
  const auth = load('../lib/admin-auth.ts', {}, { process: { env } })
  const session = load('../lib/admin-session.ts', {
    'server-only': {}, 'node:crypto': crypto, './admin-auth': auth,
  }, { process: { env }, Date: { now: () => now } })
  const request = token => new Request('https://orthodle.com/api/admin/analytics', {
    headers: token ? { cookie: `${session.ADMIN_SESSION_COOKIE}=${token}` } : {},
  })
  return { session, request, auth, env, advance: ms => { now += ms } }
}

test('signed sessions reuse the verified login without exposing credentials or trusting a client unlock flag', () => {
  const h = sessions()
  const token = h.session.createAdminSession()
  assert.equal(token.includes('test-password'), false)
  assert.equal(token.includes('server-only-test-key'), false)
  assert.equal(h.session.isAdminRequest(h.request(token)), true)
  assert.equal(h.session.isAdminRequest(h.request(), 'wrong'), false)
  assert.equal(h.session.isAdminRequest(h.request(), 'test-password'), true)
  const forged = new Request('https://orthodle.com/api/admin/analytics', {
    headers: { cookie: 'orthodle_admin_unlocked=true' },
  })
  assert.equal(h.session.hasAdminSession(forged), false)
  const cookie = h.session.adminCookieOptions()
  assert.equal(cookie.httpOnly, true)
  assert.equal(cookie.sameSite, 'strict')
  assert.equal(cookie.path, '/')
  h.env.NODE_ENV = 'production'
  assert.equal(h.session.adminCookieOptions().secure, true)
})

test('tampered, malformed, expired and password-rotated sessions are rejected', () => {
  const h = sessions()
  const token = h.session.createAdminSession()
  const [payload, signature] = token.split('.')
  for (const invalid of ['', 'true', `${payload}.nope`, `${payload}.${'0'.repeat(64)}`,
    `${payload}.${signature}.extra`, `${payload.slice(1)}.${signature}`, 'x'.repeat(513)]) {
    assert.equal(h.session.hasAdminSession(h.request(invalid)), false)
  }
  h.advance(12 * 60 * 60_000)
  assert.equal(h.session.hasAdminSession(h.request(token)), false)
  const next = h.session.createAdminSession()
  h.env.ADMIN_PASSWORD = 'changed-password'
  assert.equal(h.session.hasAdminSession(h.request(next)), false)
})

test('an existing legacy login can establish a signed session, but an unsigned password cannot bypass the protected route', () => {
  const h = sessions({ SUPABASE_SERVICE_ROLE_KEY: 'server-only-test-key' })
  assert.equal(h.session.isAdminRequest(h.request(), 'Pibbles'), false)
  assert.equal(h.session.isAdminRequest(h.request(h.session.createAdminSession())), true)
  const unconfigured = sessions({})
  assert.throws(() => unconfigured.session.createAdminSession(), /not configured/)
  assert.equal(unconfigured.session.hasAdminSession(h.request()), false)
})

const nextServer = { NextResponse: { json(body, init) {
  const response = Response.json(body, init)
  response.cookies = { set(name, value, options) {
    response.headers.append('set-cookie', `${name}=${value}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${options.maxAge}`)
  } }
  return response
} } }

test('login establishes a private session, restore accepts it, and Lock expires it', async () => {
  const h = sessions({ SUPABASE_SERVICE_ROLE_KEY: 'server-only-test-key' })
  const route = load('../app/api/admin-login/route.ts', {
    'next/server': nextServer, '@/lib/admin-auth': h.auth, '@/lib/admin-session': h.session,
  })
  const login = password => new Request('https://orthodle.com/api/admin-login', {
    method: 'POST', body: JSON.stringify({ password }),
  })
  assert.equal((await route.POST(login('wrong'))).status, 401)
  const result = await route.POST(login('Pibbles'))
  assert.equal(result.status, 200)
  assert.equal(result.headers.get('cache-control'), 'private, no-store')
  const cookie = result.headers.get('set-cookie')
  assert.match(cookie, /HttpOnly/)
  assert.match(cookie, /SameSite=Strict/)
  const restored = await route.GET(new Request('https://orthodle.com/api/admin-login', { headers: { cookie } }))
  assert.equal(restored.status, 200)
  assert.equal((await route.GET(h.request())).status, 401)
  const locked = await route.DELETE()
  assert.match(locked.headers.get('set-cookie'), /Max-Age=0/)
})

test('Analytics accepts the shared server session without another password and rejects invalid sessions before any read', async () => {
  let reads = 0
  const h = sessions({ SUPABASE_SERVICE_ROLE_KEY: 'server-only-test-key' })
  const route = load('../app/api/admin/analytics/route.ts', {
    'next/server': nextServer, '@/lib/admin-session': h.session,
    '@/lib/analytics-compatibility': { readCompatibilityAnalytics: async () => { reads++; return { summary: { totalGuesses: 50 } } } },
  })
  assert.equal((await route.POST(h.request())).status, 401)
  assert.equal(reads, 0)
  const response = await route.POST(h.request(h.session.createAdminSession()))
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), { summary: { totalGuesses: 50 } })
  assert.equal(reads, 1)
})

function client(fetch, savedPassword = 'test-password') {
  const saved = new Map(savedPassword ? [['orthodle_admin_password', savedPassword]] : [])
  return load('../lib/admin-session-client.ts', {}, { fetch, window: { sessionStorage: {
    getItem: key => saved.get(key) || null, setItem: (key, value) => saved.set(key, value),
    removeItem: key => saved.delete(key),
  } } })
}

test('already-unlocked tabs upgrade automatically and concurrent panels share the same session restoration', async () => {
  const calls = []
  const h = client(async (url, init) => {
    calls.push(init?.method || 'GET')
    assert.equal(url, '/api/admin-login')
    if (init?.method === 'POST') {
      assert.deepEqual(JSON.parse(init.body), { password: 'test-password' })
      return Response.json({ ok: true })
    }
    return Response.json({ ok: false }, { status: 401 })
  })
  assert.deepEqual(await Promise.all([h.restoreAdminSession(), h.restoreAdminSession()]), [true, true])
  assert.deepEqual(calls, ['GET', 'POST'])
})

test('a valid cookie restores access even without a saved password; a client-only unlock flag cannot', async () => {
  let calls = 0
  const valid = client(async () => { calls++; return Response.json({ ok: true }) }, null)
  assert.equal(await valid.restoreAdminSession(), true)
  assert.equal(calls, 1)
  const invalid = client(async () => Response.json({ ok: false }, { status: 401 }), null)
  assert.equal(await invalid.restoreAdminSession(), false)
})

test('an expired request restores the saved session and retries once, never repeatedly prompts or loops', async () => {
  let protectedCalls = 0
  const h = client(async (url, init) => {
    if (url === '/api/admin-login') return Response.json({ ok: true })
    protectedCalls++
    return protectedCalls === 1 ? Response.json({}, { status: 401 }) : Response.json({ summary: {} })
  })
  assert.equal((await h.fetchAdmin('/api/admin/analytics', { method: 'POST' })).status, 200)
  assert.equal(protectedCalls, 2)
  const neverAuthorized = client(async url => Response.json({}, { status: url === '/api/admin-login' ? 200 : 401 }))
  assert.equal((await neverAuthorized.fetchAdmin('/api/admin/analytics', { method: 'POST' })).status, 401)
})

test('admin boot validates/restores its existing session and locking clears server access', () => {
  const source = read('../app/admin/page.tsx')
  assert.match(source, /restoreAdminSession\(\)\.then\(unlocked/)
  assert.match(source, /fetchAdmin\('\/api\/admin\/analytics'/)
  assert.match(source, /fetch\('\/api\/admin-login', \{ method: 'DELETE' \}\)/)
})
