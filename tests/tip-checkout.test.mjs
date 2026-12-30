import assert from 'node:assert/strict'
import * as crypto from 'node:crypto'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import test from 'node:test'
import ts from 'typescript'

const require = createRequire(import.meta.url)
const read = file => readFileSync(new URL(file, import.meta.url), 'utf8')
function load(file, imports = {}, globals = {}) {
  const exports = {}
  const code = ts.transpileModule(read(file), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
  new Function('require', 'exports', ...Object.keys(globals), code)(name => name in imports ? imports[name] : require(name), exports, ...Object.values(globals))
  return exports
}
const amount = load('../lib/tip-amount.ts')
const env = { NODE_ENV: 'development', STRIPE_SECRET_KEY: 'sk_test_fixture_only', TIP_CHECKOUT_SESSION_SECRET: 'a'.repeat(64),
  TIP_CHECKOUT_ENABLED: 'true', STRIPE_TIP_RECEIPTS_ENABLED: 'true', NEXT_PUBLIC_SITE_URL: 'https://orthodle.com' }
function checkout(overrides = {}, fetch = () => { throw new Error('Unexpected network') }) {
  return load('../lib/tip-checkout.ts', { 'server-only': {}, './tip-amount': amount }, { process: { env: { ...env, ...overrides } }, fetch })
}

test('PDF presets, dollar parsing and the exact supplied fill formula are preserved', () => {
  assert.deepEqual(amount.TIP_PRESETS, [300, 500, 1000, 2500])
  assert.equal(amount.DEFAULT_TIP_CENTS, null)
  for (const [value, expected] of [['1', 100], ['1.2', 120], ['1.23', 123], ['25', 2500], ['0.50', null], ['', null], ['1.234', null], ['1e2', null], ['-5', null], ['5x', null]]) assert.equal(amount.parseTipDollars(value), expected)
  for (const invalid of [0, 50, 100.1, '500', NaN, Infinity, -100]) assert.equal(amount.validTipCents(invalid), false)
  assert.equal(amount.formatTipAmount(500), '$5'); assert.equal(amount.formatTipAmount(123), '$1.23')
  for (const n of [0, 3, 5, 25, 100000]) assert.equal(amount.tipJarLevel(n), Math.round(256 - 198 * (n > 0 ? Math.min(.94, .2 + .23 * Math.log(1 + n)) : .12)))
  assert.ok(amount.tipJarLevel(25) < amount.tipJarLevel(5))
})

test('checkout stays off without real configuration, receipt confirmation, and a valid canonical site', () => {
  assert.equal(checkout().tipCheckoutReady(), true)
  for (const invalid of [{ STRIPE_SECRET_KEY: '' }, { TIP_CHECKOUT_ENABLED: 'false' }, { STRIPE_TIP_RECEIPTS_ENABLED: 'false' },
    { TIP_CHECKOUT_SESSION_SECRET: 'short' }, { NEXT_PUBLIC_SITE_URL: 'http://evil.example' }, { NODE_ENV: 'production' }]) assert.equal(checkout(invalid).tipCheckoutReady(), false)
  assert.equal(checkout({ NODE_ENV: 'production', VERCEL_ENV: 'preview' }).tipCheckoutReady(), true)
  assert.equal(checkout({ NODE_ENV: 'production', STRIPE_SECRET_KEY: 'sk_live_fixture_only' }).tipCheckoutReady(), true)
})

test('configuration diagnostics name failed checks without exposing values', () => {
  assert.deepEqual(checkout().tipCheckoutIssues(), [])
  const cases = [
    ['TIP_CHECKOUT_ENABLED', 'false'], ['STRIPE_TIP_RECEIPTS_ENABLED', 'false'],
    ['TIP_CHECKOUT_SESSION_SECRET', 'private-short-value'], ['STRIPE_SECRET_KEY', 'private-invalid-key'],
    ['NEXT_PUBLIC_SITE_URL', 'private-invalid-url'],
  ]
  for (const [name, value] of cases) {
    const h = checkout({ [name]: value })
    assert.equal(h.tipCheckoutReady(), false)
    assert.equal(h.tipCheckoutIssues().length, 1)
    assert.ok(h.tipCheckoutIssues()[0].includes(name))
    assert.ok(!JSON.stringify(h.tipCheckoutIssues()).includes(value))
  }
})

test('restricted Stripe keys work without accepting publishable keys or test keys in Production', () => {
  for (const prefix of ['sk', 'rk']) {
    const live = checkout({ NODE_ENV: 'production', VERCEL_ENV: 'production', STRIPE_SECRET_KEY: `${prefix}_live_fixture_only` })
    assert.equal(live.tipCheckoutReady(), true)
    assert.equal(live.tipCheckoutConfig().live, true)
    const preview = checkout({ NODE_ENV: 'production', VERCEL_ENV: 'preview', STRIPE_SECRET_KEY: `${prefix}_test_fixture_only` })
    assert.equal(preview.tipCheckoutReady(), true)
    assert.equal(preview.tipCheckoutConfig().live, false)
    assert.equal(checkout({ NODE_ENV: 'production', VERCEL_ENV: 'production', STRIPE_SECRET_KEY: `${prefix}_test_fixture_only` }).tipCheckoutReady(), false)
  }
  for (const key of ['pk_live_fixture_only', 'pk_test_fixture_only', 'rk_unknown_fixture_only']) {
    assert.equal(checkout({ STRIPE_SECRET_KEY: key }).tipCheckoutReady(), false)
  }
})

test('status diagnostics are Preview-only and never cached', async () => {
  const h = checkout({ TIP_CHECKOUT_SESSION_SECRET: 'short' })
  for (const environment of ['preview', 'production']) {
    const route = load('../app/api/support/checkout-status/route.ts', {
      'next/server': next, '@/lib/tip-checkout': h,
    }, { process: { env: { VERCEL_ENV: environment, VERCEL_GIT_COMMIT_REF: 'preview/stripe-tip-jar' } } })
    const response = await route.GET()
    const data = await response.json()
    assert.equal(data.ready, false)
    assert.equal(response.headers.get('cache-control'), 'private, no-store')
    if (environment === 'preview') {
      assert.equal(data.diagnosticVersion, 1)
      assert.equal(data.branch, 'preview/stripe-tip-jar')
      assert.ok(data.issues[0].includes('TIP_CHECKOUT_SESSION_SECRET'))
    } else assert.deepEqual(data, { ready: false })
    assert.ok(!JSON.stringify(data).includes('sk_test_fixture_only'))
  }
})

test('cancel returns restore that checkout amount even if another tab changed the saved selection', () => {
  assert.deepEqual(amount.restoreTipSelection({ preset: 2500, custom: '' }, 500), { preset: 500, custom: '' })
  assert.deepEqual(amount.restoreTipSelection({ preset: null, custom: '1.20' }, 120), { preset: null, custom: '1.20' })
  assert.deepEqual(amount.restoreTipSelection(null, 123), { preset: null, custom: '1.23' })
  assert.deepEqual(amount.restoreTipSelection({ preset: 300, custom: '' }, 50), { preset: null, custom: '' })
  assert.deepEqual(amount.restoreTipSelection({ preset: 9999, custom: '' }), { preset: null, custom: '' })
})

test('fresh visits never restore a previous selection or preselect a donation', () => {
  for (const saved of [null, { preset: 500, custom: '' }, { preset: null, custom: '10' }, { preset: null, custom: 'invalid' }]) {
    assert.deepEqual(amount.restoreTipSelection(saved), { preset: null, custom: '' })
  }
})

test('the checkout request is one-time USD, server-priced, with canonical return URLs and no rewards', () => {
  const h = checkout(), params = h.createTipCheckoutParams(123, 'https://orthodle.com')
  assert.equal(params.get('mode'), 'payment')
  assert.equal(params.get('allowed_payment_method_types[0]'), 'card')
  assert.equal(params.has('payment_method_types[0]'), false)
  assert.equal(params.get('line_items[0][price_data][unit_amount]'), '123')
  assert.equal(params.get('line_items[0][price_data][currency]'), 'usd')
  assert.equal(params.get('customer_creation'), 'always')
  assert.equal(params.get('cancel_url'), 'https://orthodle.com/support?checkout=canceled&amount=123')
  assert.match(params.get('success_url'), /session_id=\{CHECKOUT_SESSION_ID\}/)
  assert.doesNotMatch(params.toString(), /recurring|subscription|archive_days|supporter|badge|SUPABASE/)
  assert.throws(() => h.createTipCheckoutParams(50, 'https://orthodle.com'))
})

test('confirmation cookies cannot be forged, swapped between amounts, or used after expiry', () => {
  const h = checkout(), secret = 's'.repeat(64)
  const value = { sessionId: 'cs_test_example', amountCents: 500, expires: Date.now() + 60000 }
  const signed = h.signTipCheckout(value, secret)
  const req = token => new Request('https://orthodle.com/support', { headers: { cookie: `${h.TIP_CHECKOUT_COOKIE}=${token}` } })
  assert.deepEqual(h.readTipCheckout(req(signed), secret), value)
  assert.equal(h.readTipCheckout(req(signed), 'wrong'), null)
  const [payload, signature] = signed.split('.')
  const changed = Buffer.from(JSON.stringify({ ...value, amountCents: 9999 })).toString('base64url')
  assert.equal(h.readTipCheckout(req(`${changed}.${signature}`), secret), null)
  assert.equal(h.readTipCheckout(req(`${payload}.true`), secret), null)
  assert.equal(h.readTipCheckout(req(h.signTipCheckout({ ...value, expires: Date.now() - 1 }, secret)), secret), null)
  assert.equal(h.tipCookieOptions().httpOnly, true)
  assert.equal(h.tipCookieOptions().sameSite, 'lax')
})

const next = { NextResponse: { json(body, init) {
  const result = Response.json(body, init)
  result.cookies = { set(name, value, opts) { result.headers.append('set-cookie', `${name}=${value}; HttpOnly; SameSite=Lax; Max-Age=${opts.maxAge}`) } }
  return result
} } }
const account = load('../lib/account-session.ts', { 'server-only': {}, './supabase-admin': {}, 'next/server': next })
const requestId = '00000000-0000-4000-8000-000000000001'
const req = (body, cookie = '', origin = 'https://orthodle.com') => new Request('https://orthodle.com/api/support/checkout', { method: 'POST', headers: { origin, cookie }, body: JSON.stringify(body) })

test('create checkout rejects small/invalid amounts and cross-site requests before provider access, then creates a private binding', async () => {
  const calls = []
  const h = checkout({}, async (url, init) => { calls.push({ url, init }); return Response.json({ id: 'cs_test_example', url: 'https://checkout.stripe.com/c/pay/cs_test_example', livemode: false }) })
  const route = load('../app/api/support/checkout/route.ts', { 'next/server': next, '@/lib/account-session': account, '@/lib/tip-amount': amount, '@/lib/tip-checkout': h })
  for (const invalid of [50, 0, null, '', '500', 500.5]) assert.equal((await route.POST(req({ amountCents: invalid, requestId }))).status, 400)
  assert.equal((await route.POST(req({ amountCents: 500, requestId }, '', 'https://evil.example'))).status, 403)
  assert.equal(calls.length, 0)
  const response = await route.POST(req({ amountCents: 500, requestId, success_url: 'https://evil.example' }))
  assert.equal(response.status, 200)
  assert.match(response.headers.get('set-cookie'), /HttpOnly/)
  assert.equal(response.headers.get('cache-control'), 'private, no-store')
  assert.equal((await response.json()).url, 'https://checkout.stripe.com/c/pay/cs_test_example')
  assert.match(calls[0].url, /^https:\/\/api.stripe.com\/v1\/checkout\/sessions$/)
  const parameters = new URLSearchParams(calls[0].init.body)
  assert.match(parameters.get('success_url'), /^https:\/\/orthodle.com\//)
  assert.equal(parameters.get('line_items[0][price_data][unit_amount]'), '500')
  await route.POST(req({ amountCents: 500, requestId }))
  assert.equal(calls[0].init.headers['Idempotency-Key'], calls[1].init.headers['Idempotency-Key'])
})

test('thank-you requires the matching browser binding and a paid, complete, correctly priced Stripe session', async () => {
  let response = { id: 'cs_test_paid', status: 'complete', payment_status: 'paid', mode: 'payment', currency: 'usd', amount_total: 500, livemode: false, metadata: { orthodle_tip: 'v1' } }
  let calls = 0
  const h = checkout({}, async () => { calls++; return Response.json(response) })
  const cookie = `${h.TIP_CHECKOUT_COOKIE}=${h.signTipCheckout({ sessionId: response.id, amountCents: 500, expires: Date.now() + 60000 }, env.TIP_CHECKOUT_SESSION_SECRET)}`
  const route = load('../app/api/support/checkout/confirm/route.ts', { 'next/server': next, '@/lib/account-session': account, '@/lib/tip-checkout': h })
  assert.equal((await (await route.POST(req({ sessionId: response.id }))).json()).confirmed, false)
  assert.equal(calls, 0)
  assert.equal((await (await route.POST(req({ sessionId: 'cs_test_another' }, cookie))).json()).confirmed, false)
  assert.equal(calls, 0)
  const paid = await route.POST(req({ sessionId: response.id }, cookie))
  assert.deepEqual(await paid.json(), { confirmed: true, amountCents: 500 })
  const original = response
  for (const patch of [{ payment_status: 'unpaid' }, { status: 'open' }, { amount_total: 2500 }, { currency: 'eur' }, { livemode: true }, { metadata: {} }]) {
    response = { ...original, ...patch }
    assert.equal((await (await route.POST(req({ sessionId: response.id }, cookie))).json()).confirmed, false)
  }
})

test('the frontend cannot thank on a return parameter alone, double-click checkout, or collect card details', () => {
  const source = read('../components/SupportContent.tsx')
  assert.match(source, /if \(busy.current\) return/)
  assert.match(source, /busy.current = true/)
  assert.match(source, /\/api\/support\/checkout\/confirm/)
  assert.match(source, /!data.confirmed \|\| !validTipCents/)
  assert.match(source, /setConfirmedAmount\(data.amountCents\)/)
  assert.match(source, /dismissTipJar\('paid'\)/)
  assert.match(source, /checkout.stripe.com/)
  assert.doesNotMatch(source, /cardNumber|card_number|cvc|STRIPE_SECRET_KEY|Start over/)
})

function dismissalHarness(blocked = false) {
  let now = 1800000000000
  const saved = new Map(), events = []
  const localStorage = { getItem(key) { if (blocked) throw Error('blocked'); return saved.get(key) || null },
    setItem(key, value) { if (blocked) throw Error('blocked'); saved.set(key, value) }, removeItem(key) { if (blocked) throw Error('blocked'); saved.delete(key) } }
  const globals = { window: { localStorage, dispatchEvent: e => events.push(e.type) }, Date: { now: () => now } }
  const module = () => load('../lib/tip-dismissal.ts', {}, globals)
  return { h: module(), module, saved, events, advance: n => { now += n } }
}

test('Not now suppresses for exactly 30 days, Undo restores, and a verified tip cannot be undone as a dismissal', () => {
  const { h, advance } = dismissalHarness()
  assert.equal(h.readTipDismissal(), null)
  const at = h.dismissTipJar()
  assert.equal(h.readTipDismissal().reason, 'dismissed')
  assert.equal(h.undoTipDismissal(at), true)
  assert.equal(h.readTipDismissal(), null)
  const next = h.dismissTipJar()
  advance(h.TIP_HIDE_MS - 1); assert.ok(h.readTipDismissal())
  advance(1); assert.equal(h.readTipDismissal(), null)
  h.dismissTipJar('paid')
  assert.equal(h.undoTipDismissal(next), false)
})

test('blocked storage still hides the card for the visit, and a new visit can show it again', () => {
  const { h, module } = dismissalHarness(true)
  const at = h.dismissTipJar()
  assert.ok(h.readTipDismissal())
  assert.equal(module().readTipDismissal(), null)
  assert.equal(h.undoTipDismissal(at), true)
})

test('checkout and dismissal have no database work, polling, prize logic, or medical edits', () => {
  for (const file of ['../lib/tip-checkout.ts', '../lib/tip-dismissal.ts', '../lib/tip-checkout-client.ts']) assert.doesNotMatch(read(file), /supabase|claim_supporter_payment|archive_days|setInterval/)
  const card = read('../components/SupportCallout.tsx')
  assert.match(card, /Not now/); assert.match(card, /Undo/)
  assert.match(card, /storage/)
})
