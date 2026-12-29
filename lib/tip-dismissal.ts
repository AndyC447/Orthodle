'use client'

export const TIP_DISMISS_KEY = 'orthodle_tip_jar_dismissal_v1'
export const TIP_DISMISS_EVENT = 'orthodle-tip-jar-dismissal'
export const TIP_HIDE_MS = 30 * 86400_000
type Dismissal = { at: number; reason: 'dismissed' | 'paid' }
let visitDismissal: Dismissal | null = null

function decode(value: string | null): Dismissal | null {
  try {
    const item = JSON.parse(value || 'null')
    return item && Number.isFinite(item.at) && item.at > 0 && ['dismissed', 'paid'].includes(item.reason) ? item : null
  } catch { return null }
}

export function readTipDismissal(now = Date.now()) {
  if (typeof window === 'undefined') return null
  let saved: Dismissal | null = null
  try { saved = decode(window.localStorage.getItem(TIP_DISMISS_KEY)) } catch { /* Visit-only fallback below. */ }
  const result = saved && (!visitDismissal || saved.at >= visitDismissal.at) ? saved : visitDismissal
  return result && result.at <= now && result.at + TIP_HIDE_MS > now ? result : null
}

export function dismissTipJar(reason: Dismissal['reason'] = 'dismissed') {
  const item: Dismissal = { at: Date.now(), reason }
  visitDismissal = item
  try { window.localStorage.setItem(TIP_DISMISS_KEY, JSON.stringify(item)) } catch { /* Keep hidden for this visit. */ }
  window.dispatchEvent(new Event(TIP_DISMISS_EVENT))
  return item.at
}

export function syncTipDismissalStorage(value: string | null) {
  visitDismissal = decode(value)
}

export function undoTipDismissal(at: number) {
  const current = readTipDismissal()
  if (!current || current.reason !== 'dismissed' || current.at !== at) return false
  visitDismissal = null
  try { window.localStorage.removeItem(TIP_DISMISS_KEY) } catch { /* Visit-only fallback was cleared. */ }
  window.dispatchEvent(new Event(TIP_DISMISS_EVENT))
  return true
}
