import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase-admin'
import { isAdminRequest } from '@/lib/admin-session'

export async function POST(req: Request) {
  try {
    const { password, caseId } = await req.json()
    if (!isAdminRequest(req, password)) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
    }

    if (typeof caseId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(caseId)) {
      return NextResponse.json({ error: 'Invalid case id.' }, { status: 400 })
    }

    const supabaseAdmin = getSupabaseAdmin()
    const { data, error } = await supabaseAdmin.from('cases').delete().eq('id', caseId).select('id')

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    if (!data?.length) {
      return NextResponse.json({ error: 'Case not found. Refresh the schedule and try again.' }, { status: 404 })
    }

    return NextResponse.json({ ok: true })
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Could not delete case right now.'

    return NextResponse.json({ error: message }, { status: 500 })
  }
}
