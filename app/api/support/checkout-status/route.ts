import { NextResponse } from 'next/server'
import { tipCheckoutReady, tipCheckoutIssues } from '@/lib/tip-checkout'

export const dynamic = 'force-dynamic'

export async function GET() {
  const preview = process.env.VERCEL_ENV === 'preview'
  return NextResponse.json({
    ready: tipCheckoutReady(),
    ...(preview ? { diagnosticVersion: 1, issues: tipCheckoutIssues(), branch: process.env.VERCEL_GIT_COMMIT_REF || null } : {}),
  }, { headers: { 'Cache-Control': 'private, no-store' } })
}
