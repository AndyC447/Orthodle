'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { TipJarIllustration } from '@/components/TipJarIllustration'
import { useTipCheckoutReady } from '@/lib/tip-checkout-client'
import { dismissTipJar, readTipDismissal, syncTipDismissalStorage, TIP_DISMISS_EVENT, TIP_DISMISS_KEY, undoTipDismissal } from '@/lib/tip-dismissal'

export function SupportCallout({ preview = false }: { preview?: boolean }) {
  const ready = useTipCheckoutReady()
  const isPreview = preview && process.env.NODE_ENV === 'development'
  if (!ready && !isPreview) return null
  return <TipJarCard />
}

function TipJarCard() {
  const [loaded, setLoaded] = useState(false)
  const [hidden, setHidden] = useState(true)
  const [dismissedAt, setDismissedAt] = useState<number | null>(null)
  useEffect(() => {
    const update = () => { setHidden(Boolean(readTipDismissal())); setLoaded(true) }
    const storage = (event: StorageEvent) => { if (!event.key || event.key === TIP_DISMISS_KEY) { syncTipDismissalStorage(event.newValue); update() } }
    update()
    window.addEventListener(TIP_DISMISS_EVENT, update)
    window.addEventListener('storage', storage)
    window.addEventListener('focus', update)
    return () => { window.removeEventListener(TIP_DISMISS_EVENT, update); window.removeEventListener('storage', storage); window.removeEventListener('focus', update) }
  }, [])
  if (!loaded) return null
  if (hidden) return dismissedAt ? <div className="tip-design tip-dismissed" role="status">No problem. We won&apos;t ask again for 30 days. <button onClick={() => { if (undoTipDismissal(dismissedAt)) setDismissedAt(null) }}>Undo</button></div> : null
  return <aside className="tip-design tip-jar-card" aria-labelledby="tip-card-heading">
    <TipJarIllustration small />
    <div className="tip-card-copy"><h2 id="tip-card-heading" className="font-serif">Enjoying Orthodle?</h2><p>Built by one med student. Tips help cover hosting costs!</p></div>
    <div className="tip-card-actions"><Link className="tip-gold-button" href="/support">Leave a tip</Link><button className="tip-not-now" onClick={() => setDismissedAt(dismissTipJar())}>Not now</button></div>
  </aside>
}
