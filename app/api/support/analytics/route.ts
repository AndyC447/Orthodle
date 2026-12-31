import { createHash } from 'node:crypto'
import { NextResponse } from 'next/server'
import { hasAdminSession } from '@/lib/admin-session'
import { getSupabaseAdmin } from '@/lib/supabase-admin'
import { readAccountJson, requireSameOrigin } from '@/lib/account-session'

const headers = { 'Cache-Control': 'private, no-store' }
const attempts = new Map<string, { count: number; until: number }>()
const missing = (code?: string) => ['42P01', 'PGRST205'].includes(code || '')
const hash = (value: string) => createHash('sha256').update(value).digest('hex')

function allowed(request: Request) {
  const now = Date.now()
  if (attempts.size >= 2000) for (const [key, value] of attempts) if (value.until < now) attempts.delete(key)
  const key = hash(request.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim() || 'unknown')
  if (!attempts.has(key) && attempts.size >= 5000) return false
  const old = attempts.get(key)
  const value = old && old.until > now ? old : { count: 0, until: now + 600_000 }
  value.count++
  attempts.set(key, value)
  return value.count <= 40
}

export async function POST(request: Request) {
  try {
    requireSameOrigin(request)
    const host = new URL(request.url).hostname
    if (!['orthodle.com', 'www.orthodle.com'].includes(host) || process.env.VERCEL_ENV === 'preview' ||
      /bot|crawler|spider|headless|playwright|puppeteer|codex|openai/i.test(request.headers.get('user-agent') || '')) {
      return NextResponse.json({ recorded: false }, { headers })
    }
    if (!allowed(request)) return NextResponse.json({ error: 'Too many requests' }, { status: 429, headers })
    const body = await readAccountJson(request)
    if (!['click', 'view'].includes(body?.kind) || typeof body.visitorId !== 'string' ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.visitorId)) {
      return NextResponse.json({ error: 'Invalid event' }, { status: 400, headers })
    }
    const { error } = await getSupabaseAdmin().from('support_analytics_events').upsert({
      event_day: new Date().toISOString().slice(0, 10), event_kind: body.kind, visitor_hash: hash(body.visitorId.toLowerCase()),
    }, { onConflict: 'event_day,event_kind,visitor_hash', ignoreDuplicates: true })
    if (error) return NextResponse.json({ recorded: false, setupRequired: missing(error.code) }, { status: 503, headers })
    return NextResponse.json({ recorded: true }, { headers })
  } catch { return NextResponse.json({ recorded: false }, { status: 400, headers }) }
}

export async function GET(request: Request) {
  if (!hasAdminSession(request)) return NextResponse.json({ error: 'Admin sign-in required' }, { status: 401, headers })
  try {
    const db = getSupabaseAdmin()
    const now = new Date()
    const today = now.toISOString().slice(0, 10)
    const week = new Date(now.getTime() - 6 * 86400_000).toISOString().slice(0, 10)
    const periods = await Promise.all([
      { label: 'Today (UTC)', since: today }, { label: 'Last 7 days', since: week }, { label: 'Since tracking began', since: '' },
    ].map(async period => {
      const counts = await Promise.all((['click', 'view'] as const).map(async kind => {
        let query = db.from('support_analytics_events').select('*', { count: 'exact', head: true }).eq('event_kind', kind)
        if (period.since) query = query.gte('event_day', period.since)
        const { count, error } = await query
        if (error) throw error
        return count ?? 0
      }))
      return { label: period.label, clicks: counts[0], views: counts[1] }
    }))
    return NextResponse.json({ periods }, { headers })
  } catch (error) {
    const setupRequired = missing((error as { code?: string })?.code)
    return NextResponse.json({ setupRequired, error: setupRequired ? 'Run supabase-support-analytics.sql to enable tracking.' : 'Support counts are temporarily unavailable.' }, { status: 503, headers })
  }
}
