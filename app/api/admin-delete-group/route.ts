import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase-admin'
import { isAdminRequest } from '@/lib/admin-session'

export async function POST(req: Request) {
  try {
    const { password, groupId } = await req.json()
    if (!isAdminRequest(req, password)) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
    }

    if (!groupId) {
      return NextResponse.json({ error: 'Missing group id.' }, { status: 400 })
    }

    const supabaseAdmin = getSupabaseAdmin()
    const { error } = await supabaseAdmin.from('groups').delete().eq('id', groupId)

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ ok: true })
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Could not delete group right now.'

    return NextResponse.json({ error: message }, { status: 500 })
  }
}
