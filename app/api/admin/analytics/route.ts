import { NextResponse } from 'next/server'
import { isAdminPassword } from '@/lib/admin-auth'
import { readCompatibilityAnalytics } from '@/lib/analytics-compatibility'

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const headers = { 'Cache-Control': 'private, no-store' }
  if (!process.env.ADMIN_PASSWORD || !isAdminPassword(body?.password)) {
    return NextResponse.json({ error: 'Unlock admin to view analytics.' }, { status: 401, headers })
  }
  try {
    const { summary } = await readCompatibilityAnalytics()
    return NextResponse.json({ summary }, { headers })
  } catch {
    return NextResponse.json({ error: 'Analytics could not load. Please try again.' }, { status: 503, headers })
  }
}
