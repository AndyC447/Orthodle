import { NextResponse } from 'next/server'
import { revalidateTag, unstable_cache } from 'next/cache'
import { isAdminPassword } from '@/lib/admin-auth'
import { getSupabaseAdmin } from '@/lib/supabase-admin'
import { getExcludedStatsSessionIds } from '@/lib/stats-exclusions'
import { impactDailyWindow, impactRefreshWindow } from '@/lib/impact-refresh'
import { readCompatibilityAnalytics } from '@/lib/analytics-compatibility'

const ACTIVITY_TAG = 'impact-activity-v1'

async function aggregate(name: 'orthodle_impact_activity' | 'orthodle_impact_daily') {
  const { data, error } = await getSupabaseAdmin().rpc(name, {
    excluded_ids: await getExcludedStatsSessionIds(),
  })
  if (error?.code === 'PGRST202') {
    const snapshot = await readCompatibilityAnalytics()
    return name === 'orthodle_impact_activity' ? snapshot.activity : snapshot.daily
  }
  if (error || !data) throw new Error('Missing impact snapshot.')
  return data
}

const readActivity = unstable_cache(
  (_windowId: number) => aggregate('orthodle_impact_activity'),
  [ACTIVITY_TAG],
  { revalidate: 86_400, tags: [ACTIVITY_TAG] }
)
const readDaily = unstable_cache(
  (_dayId: number) => aggregate('orthodle_impact_daily'),
  ['impact-daily-v1'],
  { revalidate: 172_800 }
)

const pendingActivity = new Map<number, ReturnType<typeof readActivity>>()
const pendingDaily = new Map<number, ReturnType<typeof readDaily>>()
let manualRefresh: Promise<Record<string, unknown>> | null = null

async function loadSnapshot() {
  const windowId = impactRefreshWindow()
  const dayId = impactDailyWindow()
  let activity = pendingActivity.get(windowId)
  if (!activity) {
    activity = readActivity(windowId).finally(() => { pendingActivity.delete(windowId) })
    pendingActivity.set(windowId, activity)
  }
  let daily = pendingDaily.get(dayId)
  if (!daily) {
    daily = readDaily(dayId).finally(() => { pendingDaily.delete(dayId) })
    pendingDaily.set(dayId, daily)
  }
  const [activityStats, dailyStats] = await Promise.all([activity, daily])
  return { ...activityStats, ...dailyStats }
}

const noStore = { 'Cache-Control': 'private, no-store' }
const failure = () => NextResponse.json({ error: 'Could not refresh the snapshot. Please try again.' }, {
  status: 503, headers: noStore,
})

export async function GET() {
  try {
    const stats = await (manualRefresh || loadSnapshot())
    // Short HTTP caching allows an admin refresh to reach other visitors promptly.
    return NextResponse.json(stats, {
      headers: { 'Cache-Control': 'public, max-age=60, s-maxage=60' },
    })
  } catch {
    return failure()
  }
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  if (!process.env.ADMIN_PASSWORD || !isAdminPassword(body?.password)) {
    return NextResponse.json({ error: 'Unlock admin to refresh the snapshot.' }, { status: 401, headers: noStore })
  }
  try {
    manualRefresh ??= (async () => {
      // Finish older reads before expiring the activity cache. Never invalidate daily metrics.
      await Promise.allSettled([...pendingActivity.values()])
      // Invalidates the compatibility snapshot lazily, without downloading it on modern schemas.
      revalidateTag('analytics-compatibility-v1', { expire: 0 })
      revalidateTag(ACTIVITY_TAG, { expire: 0 })
      return loadSnapshot()
    })().finally(() => { manualRefresh = null })
    return NextResponse.json(await manualRefresh, { headers: noStore })
  } catch {
    return failure()
  }
}
