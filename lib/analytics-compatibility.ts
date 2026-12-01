import 'server-only'
import { revalidateTag, unstable_cache } from 'next/cache'
import { fetchAdminPages } from './admin-dashboard'
import { analyticsDateISO } from './audience-stats'
import { buildAnalyticsSnapshot } from './analytics-snapshot'
import { impactRefreshWindow } from './impact-refresh'
import { getExcludedStatsSessionIds } from './stats-exclusions'
import { getSupabaseAdmin } from './supabase-admin'

const TAG = 'analytics-compatibility-v1'
const pending = new Map<string, Promise<ReturnType<typeof buildAnalyticsSnapshot>>>()

async function loadReport(reportingDay: string) {
  const db = getSupabaseAdmin()
  const signal = AbortSignal.timeout(25_000)
  const [visits, guesses, cases, excluded] = await Promise.all([
    fetchAdminPages<Parameters<typeof buildAnalyticsSnapshot>[0][number]>((from, to) =>
      db.from('visits').select('session_id, created_at, geo_country, geo_city').order('id').range(from, to).abortSignal(signal), 1000),
    fetchAdminPages<Parameters<typeof buildAnalyticsSnapshot>[1][number]>((from, to) =>
      db.from('guesses').select('session_id, created_at, case_id, is_correct').order('id').range(from, to).abortSignal(signal), 1000),
    fetchAdminPages<Parameters<typeof buildAnalyticsSnapshot>[2][number]>((from, to) =>
      db.from('cases').select('id, case_date, level').order('id').range(from, to).abortSignal(signal), 1000),
    getExcludedStatsSessionIds(),
  ])
  return buildAnalyticsSnapshot(visits, guesses, cases, reportingDay, new Set(excluded))
}

// Failed scans are shared too: an outage must not restart a history download for every visitor.
const readAttempt = unstable_cache(async (_windowId: number, reportingDay: string, _retryWindow: number) => {
  try { return { snapshot: await loadReport(reportingDay) } }
  catch { return { snapshot: null } }
}, ['analytics-compatibility-attempt-v1'], { revalidate: 300, tags: [TAG] })

const readCached = unstable_cache(async (windowId: number, reportingDay: string) => {
  const { snapshot } = await readAttempt(windowId, reportingDay, Math.floor(Date.now() / 300_000))
  if (!snapshot) throw new Error('Analytics are temporarily unavailable. Please try again shortly.')
  return snapshot
}, [TAG], { revalidate: 86_400, tags: [TAG] })

export async function readCompatibilityAnalytics(refresh = false) {
  const windowId = impactRefreshWindow()
  const day = analyticsDateISO(new Date().toISOString())!
  const key = `${windowId}:${day}`
  const current = pending.get(key)
  if (refresh) {
    await current?.catch(() => {})
    revalidateTag(TAG, { expire: 0 })
  } else if (current) return current
  const request = readCached(windowId, day).finally(() => {
    if (pending.get(key) === request) pending.delete(key)
  })
  pending.set(key, request)
  return request
}
