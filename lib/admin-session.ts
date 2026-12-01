import 'server-only'
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { isAdminPassword } from './admin-auth'

export const ADMIN_SESSION_COOKIE = 'orthodle_admin_session_v1'
const MAX_AGE = 12 * 60 * 60

function signingKey() {
  const secret = process.env.ADMIN_SESSION_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY || process.env.ADMIN_PASSWORD
  if (!secret) return null
  // Bind sessions to the current login configuration without including credentials in the cookie.
  return createHmac('sha256', secret).update(`orthodle-admin-session-v1:${process.env.ADMIN_PASSWORD || 'legacy-login'}`).digest()
}

export function createAdminSession() {
  const key = signingKey()
  if (!key) throw new Error('Admin session signing is not configured.')
  const payload = Buffer.from(JSON.stringify({
    expires: Date.now() + MAX_AGE * 1000, nonce: randomBytes(16).toString('hex'),
  })).toString('base64url')
  return `${payload}.${createHmac('sha256', key).update(payload).digest('hex')}`
}

export function hasAdminSession(request: Request) {
  const key = signingKey()
  if (!key) return false
  const token = request.headers?.get('cookie')?.split(';').map(part => part.trim())
    .find(part => part.startsWith(`${ADMIN_SESSION_COOKIE}=`))?.slice(ADMIN_SESSION_COOKIE.length + 1) || ''
  if (!token || token.length > 512) return false
  const [payload, signature, extra] = token.split('.')
  if (!payload || !/^[a-f0-9]{64}$/.test(signature || '') || extra !== undefined) return false
  const expected = createHmac('sha256', key).update(payload).digest()
  if (!timingSafeEqual(expected, Buffer.from(signature, 'hex'))) return false
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
    return Number.isFinite(data.expires) && data.expires > Date.now() &&
      data.expires <= Date.now() + MAX_AGE * 1000 && /^[a-f0-9]{32}$/.test(data.nonce || '')
  } catch { return false }
}

export function isAdminRequest(request: Request, password?: unknown) {
  return hasAdminSession(request) || Boolean(process.env.ADMIN_PASSWORD && isAdminPassword(password))
}

export function adminCookieOptions() {
  return { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict' as const,
    path: '/', maxAge: MAX_AGE }
}
