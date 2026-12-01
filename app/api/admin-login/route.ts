import { NextResponse } from 'next/server'
import { isAdminPassword } from '@/lib/admin-auth'
import { ADMIN_SESSION_COOKIE, adminCookieOptions, createAdminSession, hasAdminSession } from '@/lib/admin-session'

const headers = { 'Cache-Control': 'private, no-store' }

export async function GET(req: Request) {
  const ok = hasAdminSession(req)
  return NextResponse.json({ ok }, { status: ok ? 200 : 401, headers })
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null)
  if (!isAdminPassword(body?.password)) return NextResponse.json({ ok: false }, { status: 401, headers })
  try {
    const response = NextResponse.json({ ok: true }, { headers })
    response.cookies.set(ADMIN_SESSION_COOKIE, createAdminSession(), adminCookieOptions())
    return response
  } catch {
    return NextResponse.json({ ok: false, error: 'Admin login is temporarily unavailable.' }, { status: 503, headers })
  }
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true }, { headers })
  response.cookies.set(ADMIN_SESSION_COOKIE, '', { ...adminCookieOptions(), maxAge: 0 })
  return response
}
