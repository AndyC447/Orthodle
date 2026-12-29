import { NextResponse } from 'next/server'
import { tipCheckoutReady } from '@/lib/tip-checkout'

export async function GET() {
  return NextResponse.json({ ready: tipCheckoutReady() }, { headers: { 'Cache-Control': 'public, max-age=60, s-maxage=300' } })
}
