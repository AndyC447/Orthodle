'use client'

import { useEffect, useState } from 'react'

let cached: { ready: boolean; expires: number } | null = null
let pending: Promise<boolean> | null = null

export async function loadTipCheckoutReady() {
  if (cached && cached.expires > Date.now()) return cached.ready
  if (!pending) pending = fetch('/api/support/checkout-status').then(async response => {
    if (!response.ok) throw new Error('Unavailable')
    const { ready } = await response.json()
    cached = { ready: ready === true, expires: Date.now() + 300_000 }
    return cached.ready
  }).catch(() => { cached = { ready: false, expires: Date.now() + 30_000 }; return false })
    .finally(() => { pending = null })
  return pending
}

export function useTipCheckoutReady(initial?: boolean) {
  const [ready, setReady] = useState(initial === true)
  useEffect(() => {
    if (initial !== undefined) { setReady(initial); return }
    let active = true
    void loadTipCheckoutReady().then(value => { if (active) setReady(value) })
    return () => { active = false }
  }, [initial])
  return ready
}
