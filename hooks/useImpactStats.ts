'use client'

import { useEffect, useState } from 'react'
import { impactRefreshWindow, impactRefreshWindowEnd } from '@/lib/impact-refresh'

export type ImpactStats = {
  usersReached: number
  uniqueUsers: number
  combinedDailyUsers: number
  totalGuesses: number
  archiveGuesses: number
  countriesReached: number
  topCities: string[]
  caseCount: number
  stale?: boolean
}

let latestSnapshot: ImpactStats | null = null
let latestWindow = -Infinity
const pending = new Map<number, Promise<ImpactStats>>()
const listeners = new Set<(snapshot: ImpactStats) => void>()
let revision = 0
let manualRequest: Promise<ImpactStats> | null = null

function validateSnapshot(value: ImpactStats) {
  if (!Number.isFinite(value.combinedDailyUsers) || !Number.isFinite(value.uniqueUsers)) {
    throw new Error('Invalid audience stats')
  }
  return value
}

async function refreshImpactSnapshot(password: string) {
  manualRequest ??= (async () => {
    const response = await fetch('/api/impact-stats', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      cache: 'no-store',
      body: JSON.stringify({ password }),
    })
    const data = await response.json()
    if (!response.ok) throw new Error(data.error || 'Could not refresh the snapshot.')
    const next = validateSnapshot(data)
    revision++
    latestSnapshot = next
    latestWindow = impactRefreshWindow()
    for (const listener of listeners) listener(next)
    return next
  })().finally(() => { manualRequest = null })
  return manualRequest
}

async function fetchImpactSnapshot(windowId: number) {
  if (latestSnapshot && latestWindow === windowId) return latestSnapshot
  const existing = pending.get(windowId)
  if (existing) return existing
  const startedRevision = revision
  const request = (async () => {
    const response = await fetch('/api/impact-stats')
    if (!response.ok) throw new Error('Could not load impact stats')
    const next = validateSnapshot(await response.json())
    if (startedRevision !== revision && latestSnapshot) return latestSnapshot
    if (windowId >= latestWindow) {
      latestSnapshot = next
      latestWindow = windowId
    }
    return next
  })().finally(() => { pending.delete(windowId) })
  pending.set(windowId, request)
  return request
}

export function useImpactStats(enabled = true) {
  const [metrics, setMetrics] = useState<ImpactStats | null>(() => latestSnapshot)
  const [loading, setLoading] = useState(!latestSnapshot)
  const [error, setError] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    let inFlight = false
    let timer: number
    const receive = (next: ImpactStats) => {
      setMetrics(next)
      setError(false)
      setLoading(false)
    }
    listeners.add(receive)
    async function refresh() {
      if (cancelled || inFlight || document.visibilityState === 'hidden') return
      inFlight = true
      const windowId = impactRefreshWindow()
      try {
        const next = await fetchImpactSnapshot(windowId)
        if (cancelled || impactRefreshWindow() !== windowId) return
        setMetrics(previous => JSON.stringify(previous) === JSON.stringify(next) ? previous : next)
        setError(Boolean(next.stale))
      } catch {
        if (!cancelled) setError(true)
      } finally {
        if (!cancelled) setLoading(false)
        inFlight = false
        if (impactRefreshWindow() !== windowId) void refresh()
      }
    }
    function scheduleRefresh() {
      const now = Date.now()
      timer = window.setTimeout(() => {
        void refresh()
        scheduleRefresh()
      }, impactRefreshWindowEnd(impactRefreshWindow(now)) - now)
    }
    void refresh()
    scheduleRefresh()
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      cancelled = true
      listeners.delete(receive)
      window.clearTimeout(timer)
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [enabled])

  async function refresh(password: string) {
    if (!enabled || refreshing) return
    setRefreshing(true)
    try {
      await refreshImpactSnapshot(password)
    } finally {
      setRefreshing(false)
    }
  }
  return { metrics, loading, error, refreshing, refresh }
}
