'use client'

import { useEffect, useState } from 'react'
import { fetchAdmin } from '@/lib/admin-session-client'

type Period = { label: string; clicks: number; views: number }

export function SupportAnalytics() {
  const [periods, setPeriods] = useState<Period[] | null>(null)
  const [error, setError] = useState('')
  const [setupRequired, setSetupRequired] = useState(false)
  const [loading, setLoading] = useState(false)

  async function refresh(signal?: AbortSignal) {
    setLoading(true); setError('')
    try {
      const response = await fetchAdmin('/api/support/analytics', { cache: 'no-store', signal })
      const result = await response.json()
      if (signal?.aborted) return
      setSetupRequired(result.setupRequired === true)
      if (!response.ok || !Array.isArray(result.periods)) throw new Error(result.error || 'Could not load support counts.')
      setPeriods(result.periods)
    } catch (reason) {
      if (!signal?.aborted) setError(reason instanceof Error ? reason.message : 'Could not load support counts.')
    } finally { if (!signal?.aborted) setLoading(false) }
  }

  useEffect(() => {
    const controller = new AbortController()
    void refresh(controller.signal)
    return () => controller.abort()
  }, [])

  return <section className="rounded-xl border border-[#ded7ca] bg-[#fbfaf7] p-3" aria-labelledby="support-analytics-title">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 id="support-analytics-title" className="font-serif text-lg font-bold">Support interest</h3>
      <button type="button" onClick={() => void refresh()} disabled={loading} className="min-h-11 rounded-lg border border-[#ded7ca] px-3 text-xs font-semibold disabled:opacity-50">{loading ? 'Loading…' : 'Refresh'}</button>
    </div>
    {error && <p role="status" className="mt-2 text-sm text-[#8a5a2b]">{setupRequired ? 'Setup required: run supabase-support-analytics.sql in Supabase. Counts will begin after setup; earlier visits cannot be reconstructed.' : error}</p>}
    {periods && <div className="mt-3 overflow-x-auto"><table className="w-full text-left text-xs">
      <thead><tr><th className="py-2 pr-3">Period</th><th className="px-2 py-2">Support clicks</th><th className="px-2 py-2">Tip page views</th></tr></thead>
      <tbody>{periods.map(period => <tr key={period.label} className="border-t border-[#ded7ca]"><th scope="row" className="py-3 pr-3 font-medium">{period.label}</th><td className="px-2 py-3 tabular-nums">{period.clicks.toLocaleString()}</td><td className="px-2 py-3 tabular-nums">{period.views.toLocaleString()}</td></tr>)}</tbody>
    </table></div>}
    <p className="mt-3 text-xs leading-5 text-[#637268]">One count per browser, event type and UTC day. Longer periods add daily counts, not unique people. Direct page visits may have no link click. These are interest counts, not completed tips. No background polling.</p>
  </section>
}
