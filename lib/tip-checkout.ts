import 'server-only'
import { createHmac, timingSafeEqual } from 'node:crypto'
import { validTipCents } from './tip-amount'

export const TIP_CHECKOUT_COOKIE = 'orthodle_tip_checkout_v1'
export const TIP_CHECKOUT_ERROR = "Checkout didn't open. Please try again."
export const STRIPE_API_VERSION = '2026-12-16.endive'
const SESSION_AGE = 86400

function inspectTipCheckoutConfig() {
  const key = process.env.STRIPE_SECRET_KEY || ''
  const secret = process.env.TIP_CHECKOUT_SESSION_SECRET || ''
  const issues: string[] = []
  if (process.env.TIP_CHECKOUT_ENABLED !== 'true') issues.push('TIP_CHECKOUT_ENABLED must be true')
  if (process.env.STRIPE_TIP_RECEIPTS_ENABLED !== 'true') issues.push('STRIPE_TIP_RECEIPTS_ENABLED must be true after receipts are enabled in Stripe')
  if (secret.length < 32) issues.push('TIP_CHECKOUT_SESSION_SECRET must contain at least 32 characters')
  const test = /^(sk|rk)_test_/.test(key)
  if (!/^(sk|rk)_(live|test)_/.test(key)) issues.push('STRIPE_SECRET_KEY must be a Stripe secret or restricted key; use a test key for Preview testing')
  if (test && process.env.NODE_ENV === 'production' && process.env.VERCEL_ENV !== 'preview') issues.push('Stripe test keys require a Preview deployment')
  let origin = ''
  try {
    const site = new URL(process.env.NEXT_PUBLIC_SITE_URL || '')
    if (site.username || site.password || site.search || site.hash ||
      (site.protocol !== 'https:' && !(process.env.NODE_ENV !== 'production' && ['localhost', '127.0.0.1'].includes(site.hostname) && site.protocol === 'http:'))) {
      issues.push('NEXT_PUBLIC_SITE_URL must be a valid HTTPS site URL without credentials, query parameters or fragments')
    } else origin = site.origin
  } catch { issues.push('NEXT_PUBLIC_SITE_URL is missing or invalid; include https://') }
  return { issues, config: issues.length ? null : { key, secret, site: origin, live: !test } }
}

export function tipCheckoutConfig() { return inspectTipCheckoutConfig().config }
export function tipCheckoutIssues() { return inspectTipCheckoutConfig().issues }
export function tipCheckoutReady() { return Boolean(tipCheckoutConfig()) }

export type CheckoutBinding = { sessionId: string; amountCents: number; expires: number }

export function signTipCheckout(binding: CheckoutBinding, secret: string) {
  const payload = Buffer.from(JSON.stringify(binding)).toString('base64url')
  return `${payload}.${createHmac('sha256', secret).update(payload).digest('hex')}`
}

export function readTipCheckout(request: Request, secret: string): CheckoutBinding | null {
  const token = request.headers.get('cookie')?.split(';').map(part => part.trim())
    .find(part => part.startsWith(`${TIP_CHECKOUT_COOKIE}=`))?.slice(TIP_CHECKOUT_COOKIE.length + 1) || ''
  if (token.length > 1024) return null
  const [payload, signature, extra] = token.split('.')
  if (!payload || !/^[a-f0-9]{64}$/.test(signature || '') || extra !== undefined) return null
  const expected = createHmac('sha256', secret).update(payload).digest()
  if (!timingSafeEqual(expected, Buffer.from(signature, 'hex'))) return null
  try {
    const value = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
    return /^cs_(test_|live_)?[a-zA-Z0-9_]+$/.test(value.sessionId || '') && validTipCents(value.amountCents) &&
      Number.isFinite(value.expires) && value.expires > Date.now() && value.expires <= Date.now() + SESSION_AGE * 1000
      ? value : null
  } catch { return null }
}

export function tipCookieOptions() {
  return { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax' as const, path: '/', maxAge: SESSION_AGE }
}

export function createTipCheckoutParams(cents: number, site: string) {
  if (!validTipCents(cents)) throw new Error('Invalid tip amount')
  return new URLSearchParams({
    mode: 'payment', 'allowed_payment_method_types[0]': 'card',
    'line_items[0][price_data][currency]': 'usd', 'line_items[0][price_data][unit_amount]': String(cents),
    'line_items[0][price_data][product_data][name]': 'Support Orthodle',
    'line_items[0][price_data][product_data][description]': 'An optional, one-time tip to help keep Orthodle online. Tips unlock no features.',
    'line_items[0][quantity]': '1', customer_creation: 'always',
    'metadata[orthodle_tip]': 'v1', 'payment_intent_data[metadata][orthodle_tip]': 'v1',
    success_url: `${site}/support?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${site}/support?checkout=canceled&amount=${cents}`,
  })
}

export async function stripeTipRequest(path: string, config: NonNullable<ReturnType<typeof tipCheckoutConfig>>, params?: URLSearchParams, idempotencyKey?: string) {
  const response = await fetch(`https://api.stripe.com/v1/checkout/sessions${path}`, {
    method: params ? 'POST' : 'GET', cache: 'no-store',
    headers: { Authorization: `Bearer ${config.key}`, 'Stripe-Version': STRIPE_API_VERSION,
      ...(params ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}),
      ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}) },
    ...(params ? { body: params.toString() } : {}), signal: AbortSignal.timeout(8000),
  })
  if (!response.ok) throw new Error(TIP_CHECKOUT_ERROR)
  return response.json()
}

export function isConfirmedTip(session: any, binding: CheckoutBinding, live: boolean) {
  return session?.id === binding.sessionId && session.status === 'complete' && session.payment_status === 'paid' &&
    session.mode === 'payment' && session.currency === 'usd' && session.amount_total === binding.amountCents &&
    session.livemode === live && session.metadata?.orthodle_tip === 'v1'
}

// A bounded, best-effort local throttle. Production also needs the host's shared rate protection.
const attempts = new Map<string, { count: number; until: number }>()
export function allowTipCheckout(address: string) {
  const now = Date.now()
  if (attempts.size > 2000) for (const [key, entry] of attempts) if (entry.until <= now) attempts.delete(key)
  if (attempts.size > 5000 && !attempts.has(address)) return false
  const previous = attempts.get(address)
  const entry = previous && previous.until > now ? previous : { count: 0, until: now + 600_000 }
  entry.count++
  attempts.set(address, entry)
  return entry.count <= 12
}

export function tipIdempotencyKey(requestId: string, amount: number, secret: string) {
  return `orthodle-tip-${createHmac('sha256', secret).update(`${requestId}:${amount}`).digest('hex')}`
}
