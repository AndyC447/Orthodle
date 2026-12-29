import 'server-only'
import { createHash, randomBytes } from 'node:crypto'
import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from './supabase-admin'

export const ACCOUNT_COOKIE = 'orthodle_account_v2'
export const SESSION_SECONDS = 30 * 24 * 60 * 60
export const privateHeaders = { 'Cache-Control': 'private, no-store' }

export class AccountError extends Error {
  constructor(message: string, public status = 401) { super(message) }
}

export function accountErrorResponse(error: unknown) {
  return NextResponse.json({ error: error instanceof AccountError ? error.message : 'This service is temporarily unavailable. Please try again.' },
    { status: error instanceof AccountError ? error.status : 503, headers: privateHeaders })
}

export function requireSameOrigin(request: Request) {
  const origin = request.headers.get('origin')
  if (!origin || origin !== new URL(request.url).origin || request.headers.get('sec-fetch-site') === 'cross-site') {
    throw new AccountError('Please make this request from Orthodle.', 403)
  }
}

export async function readLimitedText(request: Request, maxBytes = 8192) {
  if (Number(request.headers.get('content-length') || 0) > maxBytes) throw new AccountError('Request too large.', 413)
  const reader = request.body?.getReader()
  if (!reader) return ''
  const chunks: Uint8Array[] = []
  let size = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > maxBytes) { await reader.cancel(); throw new AccountError('Request too large.', 413) }
      chunks.push(value)
    }
    return Buffer.concat(chunks).toString('utf8')
  } finally { reader.releaseLock() }
}

export async function readAccountJson(request: Request) {
  try { return JSON.parse(await readLimitedText(request)) }
  catch (error) {
    if (error instanceof AccountError) throw error
    throw new AccountError('Invalid request.', 400)
  }
}

export function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex')
}

function sessionToken(request: Request) {
  const token = request.headers.get('cookie')?.split(';').map(part => part.trim())
    .find(part => part.startsWith(`${ACCOUNT_COOKIE}=`))?.slice(ACCOUNT_COOKIE.length + 1) || ''
  return /^[a-f0-9]{64}$/.test(token) ? token : null
}

export async function getAccountId(request: Request): Promise<string | null> {
  const token = sessionToken(request)
  if (!token) return null
  const { data, error } = await getSupabaseAdmin().from('account_sessions')
    .select('account_id').eq('token_hash', hashToken(token))
    .gt('expires_at', new Date().toISOString()).maybeSingle()
  if (error) throw error
  return data?.account_id || null
}

export async function requireAccount(request: Request) {
  const id = await getAccountId(request)
  if (!id) throw new AccountError('Please sign in again to continue.')
  return id
}

export function accountCookieOptions() {
  return { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax' as const,
    path: '/', maxAge: SESSION_SECONDS }
}

export async function revokeAccountSession(request: Request) {
  const token = sessionToken(request)
  if (!token) return
  const { error } = await getSupabaseAdmin().from('account_sessions').delete().eq('token_hash', hashToken(token))
  if (error) throw error
}

export async function issueAccountSession(request: Request, response: NextResponse, accountId: string) {
  await revokeAccountSession(request)
  const token = randomBytes(32).toString('hex')
  const { error } = await getSupabaseAdmin().from('account_sessions').insert({
    token_hash: hashToken(token), account_id: accountId,
    expires_at: new Date(Date.now() + SESSION_SECONDS * 1000).toISOString(),
  })
  if (error) throw error
  response.cookies.set(ACCOUNT_COOKIE, token, accountCookieOptions())
}

export async function consumeRateLimit(key: string, limit: number, windowSeconds: number) {
  const { data, error } = await getSupabaseAdmin().rpc('consume_account_rate_limit', {
    p_key: hashToken(key), p_limit: limit, p_window_seconds: windowSeconds,
  })
  if (error) throw error
  if (data !== true) throw new AccountError('Too many attempts. Please try again later.', 429)
}

export function requestAddress(request: Request) {
  // Only trust the deployment proxy's address header, not caller-selected forwarding headers.
  return process.env.VERCEL ? request.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim() || 'unknown' : 'local'
}
