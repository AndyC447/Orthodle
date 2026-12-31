'use client'

import { useEffect } from 'react'

const pending = new Set<string>()
const ID_KEY = 'orthodle_support_browser_v1'

export async function recordSupportEvent(kind: 'click' | 'view') {
  if (typeof window === 'undefined' || !['orthodle.com', 'www.orthodle.com'].includes(window.location.hostname)) return
  const day = new Date().toISOString().slice(0, 10)
  const key = `orthodle_support_counted_v1_${kind}`
  if (pending.has(kind)) return
  try {
    if (window.localStorage.getItem('orthodle_tracking_disabled') === 'true' || window.localStorage.getItem(key) === day) return
    let visitorId = window.localStorage.getItem(ID_KEY)
    if (!visitorId) { visitorId = window.crypto.randomUUID(); window.localStorage.setItem(ID_KEY, visitorId) }
    pending.add(kind)
    const response = await fetch('/api/support/analytics', {
      method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind, visitorId }),
    })
    if (response.ok) {
      const result = await response.json()
      if (result.recorded) window.localStorage.setItem(key, day)
    }
  } catch { /* Analytics never blocks navigation or checkout. */ }
  finally { pending.delete(kind) }
}

export function recordSupportClick() { void recordSupportEvent('click') }
export function useSupportPageView() { useEffect(() => { void recordSupportEvent('view') }, []) }
