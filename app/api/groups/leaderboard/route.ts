import { NextResponse } from 'next/server'
import { unstable_cache } from 'next/cache'
import { getSupabaseAdmin } from '@/lib/supabase-admin'
import { buildGroupAggregatesFromRows, fetchAllRows } from '@/lib/groups-leaderboard'
import { DEFAULT_GROUP_SCORING_SETTINGS, normalizeGroupScoringSettings } from '@/lib/group-scoring'

type GroupRow = {
  id: string
  name: string
  icon: string | null
  join_code: string
  creator_session_id: string
  created_at: string
}

type GroupMemberRow = {
  id: string
  group_id: string
  session_id: string
  display_name: string
  icon: string | null
  created_at: string
}

type GuessRow = {
  session_id: string
  case_id: string | null
  is_correct: boolean | null
  created_at: string
}

type CaseRow = {
  id: string
  case_date: string
  level: 'med_student' | 'resident' | 'attending'
  answer: string
  category: string | null
}

type GroupScoringSettingsRow = {
  solve_points: number
  first_try_points: number
  streak_points: number
  efficiency_baseline: number
  efficiency_points_per_guess: number
  teamwork_bonus_per_member: number
  teamwork_bonus_max: number
}

const loadLeaderboard = unstable_cache(async (windowMode: 'week' | 'all-time', startIso: string, endIso: string) => {
    const supabaseAdmin = getSupabaseAdmin()

    const { data: groupsData, error: groupsError } = await supabaseAdmin
      .from('groups')
      .select('id, name, icon, join_code, creator_session_id, created_at')
      .order('created_at', { ascending: false })

    if (groupsError) {
      throw groupsError
    }

    const groups = ((groupsData || []) as GroupRow[]) || []

    const { data: membersData, error: membersError } = await supabaseAdmin
      .from('group_members')
      .select('id, group_id, session_id, display_name, icon, created_at')
      .order('created_at', { ascending: true })

    if (membersError) {
      throw membersError
    }

    const members = ((membersData || []) as GroupMemberRow[]) || []
    const { data: scoringData } = await supabaseAdmin
      .from('group_scoring_settings')
      .select(
        'solve_points, first_try_points, streak_points, efficiency_baseline, efficiency_points_per_guess, teamwork_bonus_per_member, teamwork_bonus_max'
      )
      .eq('id', 'default')
      .maybeSingle()

    const scoringRow = (scoringData as GroupScoringSettingsRow | null) || null
    const scoringSettings = normalizeGroupScoringSettings(
      scoringRow
        ? {
            solvePoints: scoringRow.solve_points,
            firstTryPoints: scoringRow.first_try_points,
            streakPoints: scoringRow.streak_points,
            efficiencyBaseline: scoringRow.efficiency_baseline,
            efficiencyPointsPerGuess: scoringRow.efficiency_points_per_guess,
            teamworkBonusPerMember: scoringRow.teamwork_bonus_per_member,
            teamworkBonusMax: scoringRow.teamwork_bonus_max,
          }
        : DEFAULT_GROUP_SCORING_SETTINGS
    )
    const memberSessionIds = Array.from(new Set(members.map(member => member.session_id)))

    if (memberSessionIds.length === 0) {
      return { aggregates: [] }
    }

    const guessRows = await fetchAllRows<GuessRow>(async (from, to) => {
      let query = supabaseAdmin
        .from('guesses')
        .select('session_id, case_id, is_correct, created_at')
        .in('session_id', memberSessionIds)
        .order('created_at', { ascending: true })
        .order('id')
        .range(from, to)

      if (windowMode === 'week' && startIso && endIso) {
        query = query.gte('created_at', startIso).lte('created_at', endIso)
      }

      const { data, error } = await query

      if (error) throw error
      return (data || []) as GuessRow[]
    })

    const caseIds = Array.from(
      new Set(guessRows.map(row => row.case_id).filter((value): value is string => Boolean(value)))
    )

    const caseLookup: Record<string, CaseRow> = {}

    if (caseIds.length > 0) {
      const { data: caseData, error: caseError } = await supabaseAdmin
        .from('cases')
        .select('id, case_date, level, answer, category')
        .in('id', caseIds)

      if (caseError) {
        throw caseError
      }

      for (const row of ((caseData || []) as CaseRow[])) {
        caseLookup[row.id] = row
      }
    }

    const aggregates = buildGroupAggregatesFromRows(
      groups,
      members,
      guessRows,
      caseLookup,
      scoringSettings
    )
    return { aggregates }
}, ['groups-leaderboard-v2'], { revalidate: 15 * 60 })

const pending = new Map<string, ReturnType<typeof loadLeaderboard>>()

export async function GET(req: Request) {
  const url = new URL(req.url)
  const windowMode = url.searchParams.get('window') || 'week'
  const noStore = { 'Cache-Control': 'no-store' }
  let startIso = ''
  let endIso = ''
  if (windowMode !== 'week' && windowMode !== 'all-time') {
    return NextResponse.json({ error: 'Invalid leaderboard window.' }, { status: 400, headers: noStore })
  }
  if (windowMode === 'week') {
    const start = Date.parse(url.searchParams.get('startIso') || '')
    const end = Date.parse(url.searchParams.get('endIso') || '')
    // A missing/invalid weekly range must never turn into an all-history download.
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start || end - start > 8 * 86_400_000) {
      return NextResponse.json({ error: 'Choose a valid week.' }, { status: 400, headers: noStore })
    }
    startIso = new Date(start).toISOString()
    endIso = new Date(end).toISOString()
  }
  try {
    const key = JSON.stringify([windowMode, startIso, endIso])
    let request = pending.get(key)
    if (!request) {
      request = loadLeaderboard(windowMode, startIso, endIso).finally(() => { pending.delete(key) })
      pending.set(key, request)
    }
    return NextResponse.json(await request, {
      headers: { 'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=60' },
    })
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Could not build the group leaderboard right now.'

    return NextResponse.json({ error: message }, { status: 503, headers: noStore })
  }
}
