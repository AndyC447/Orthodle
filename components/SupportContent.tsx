'use client'

import Link from 'next/link'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowLeft } from 'lucide-react'
import { TipJarIllustration } from '@/components/TipJarIllustration'
import { TipThankYouCelebration } from '@/components/TipThankYouCelebration'
import { DEFAULT_TIP_CENTS, formatTipAmount, parseTipDollars, restoreTipSelection, TIP_PRESETS, validTipCents } from '@/lib/tip-amount'
import { dismissTipJar } from '@/lib/tip-dismissal'
import { useSupportPageView } from '@/lib/support-analytics-client'

const AMOUNT_STORAGE = 'orthodle_tip_amount_v1'
const CHECKOUT_ERROR = "Checkout didn't open. Please try again."

export function SupportContent({ checkoutReady = false }: { checkoutReady?: boolean }) {
  useSupportPageView()
  const [preset, setPreset] = useState<number | null>(DEFAULT_TIP_CENTS)
  const [custom, setCustom] = useState('')
  const [restored, setRestored] = useState(false)
  const [showError, setShowError] = useState(false)
  const [error, setError] = useState('')
  const [opening, setOpening] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [confirmedAmount, setConfirmedAmount] = useState<number | null>(null)
  const busy = useRef(false)
  const attempt = useRef<{ cents: number; id: string } | null>(null)
  const cents = preset ?? parseTipDollars(custom)
  const invalidAmount = showError && cents === null

  useEffect(() => {
    const query = new URLSearchParams(window.location.search)
    let stored: { preset?: number | null; custom?: string } | null = null
    try { stored = JSON.parse(window.sessionStorage.getItem(AMOUNT_STORAGE) || 'null') } catch { /* Start with no amount selected. */ }
    const selection = restoreTipSelection(stored, query.get('checkout') === 'canceled' ? Number(query.get('amount')) : null)
    setPreset(selection.preset); setCustom(selection.custom)
    setShowError(Boolean(selection.custom.trim()) && parseTipDollars(selection.custom) === null)
    setRestored(true)
    if (query.get('checkout') !== 'success') return
    const sessionId = query.get('session_id')
    if (!sessionId || !/^cs_[a-zA-Z0-9_]+$/.test(sessionId)) return
    let active = true
    setConfirming(true)
    fetch('/api/support/checkout/confirm', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sessionId }) }).then(async response => {
      const data = await response.json()
      if (!active) return
      if (!response.ok) throw new Error('Could not confirm your tip yet. Please try again.')
      if (!data.confirmed || !validTipCents(data.amountCents)) { setError('No completed tip could be confirmed. If you paid, check your receipt or contact us.'); return }
      setConfirmedAmount(data.amountCents)
      dismissTipJar('paid')
      window.history.replaceState(null, '', window.location.pathname)
    }).catch(reason => { if (active) setError(reason instanceof Error ? reason.message : CHECKOUT_ERROR) })
      .finally(() => { if (active) setConfirming(false) })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!restored) return
    try { window.sessionStorage.setItem(AMOUNT_STORAGE, JSON.stringify({ preset, custom })) } catch { /* In-page state still preserves the choice. */ }
  }, [preset, custom, restored])

  async function openCheckout(event: FormEvent) {
    event.preventDefault()
    if (busy.current) return
    setShowError(true); setError('')
    if (!validTipCents(cents) || !checkoutReady) return
    busy.current = true; setOpening(true)
    try {
      if (!attempt.current || attempt.current.cents !== cents) attempt.current = { cents, id: window.crypto.randomUUID() }
      const response = await fetch('/api/support/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amountCents: cents, requestId: attempt.current.id }) })
      const data = await response.json()
      if (!response.ok) throw new Error(CHECKOUT_ERROR)
      const url = new URL(data.url)
      if (url.protocol !== 'https:' || url.hostname !== 'checkout.stripe.com') throw new Error(CHECKOUT_ERROR)
      window.location.assign(url.href)
    } catch { setError(CHECKOUT_ERROR); busy.current = false; setOpening(false) }
  }

  return <section className="tip-design tip-donation-page" aria-labelledby="support-title">
    {confirmedAmount !== null && <TipThankYouCelebration />}
    <Link href="/" className="tip-back"><ArrowLeft size={15} aria-hidden="true" /> Back to the case</Link>
    <div className={`tip-donation-panel${confirmedAmount !== null ? ' tip-thank-you' : ''}`}>
      <div className="tip-donation-jar"><TipJarIllustration amount={(confirmedAmount ?? cents ?? 0) / 100} /></div>
      {confirmedAmount !== null ? <div role="status" className="tip-donation-copy">
        <h1 id="support-title" className="font-serif">Thank you!</h1>
        <p className="font-serif">Your {formatTipAmount(confirmedAmount)} tip goes toward keeping Orthodle online. A receipt is on its way to your email.</p>
        <Link href="/" className="tip-primary-button orthodle-home-tab-active font-serif">Back to the case</Link>
      </div> : <div className="tip-donation-copy">
        <div className="tip-donation-intro">
        <h1 id="support-title" className="font-serif">Keep Orthodle running.</h1>
        <p className="font-serif">Orthodle is free and built by one medical student. If it&apos;s part of your day, a tip helps cover hosting and is greatly appreciated!</p>
        </div>
        <form onSubmit={openCheckout} noValidate>
          <fieldset className="tip-amounts"><legend className="sr-only">Choose a tip amount in US dollars</legend>
            {TIP_PRESETS.map(value => <button key={value} type="button" className={`font-serif ${preset === value ? 'orthodle-home-tab-active' : 'orthodle-home-tab'}`} aria-pressed={preset === value} disabled={opening || confirming} onClick={() => { setPreset(value); setCustom(''); setShowError(false); setError('') }}>{formatTipAmount(value)}</button>)}
          </fieldset>
          <label htmlFor="tip-custom-amount" className="sr-only">Other amount</label>
          <div className={`tip-custom-field${invalidAmount ? ' tip-custom-invalid' : ''}`}><span aria-hidden="true">$</span>
            <input id="tip-custom-amount" inputMode="decimal" autoComplete="off" placeholder="Other amount" maxLength={12} value={custom}
              aria-invalid={invalidAmount} aria-describedby={invalidAmount ? 'tip-amount-error' : undefined} disabled={opening || confirming}
              onChange={event => { setCustom(event.target.value); setPreset(null); setShowError(true); setError('') }} />
          </div>
          {invalidAmount && <p id="tip-amount-error" className="tip-error" role="alert">Choose a tip amount or enter $1 or more.</p>}
          <button type="submit" className="tip-primary-button orthodle-home-tab-active font-serif" disabled={!checkoutReady || opening || confirming}>
            {opening ? 'Opening checkout...' : confirming ? 'Confirming your tip...' : cents !== null ? `Tip ${formatTipAmount(cents)}` : 'Leave a tip'}
          </button>
          <nav className="tip-checkout-legal" aria-label="Checkout legal information">
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
          </nav>
          {!checkoutReady && <p className="tip-setup-note" role="status">Checkout is being set up. Please check back soon.</p>}
          {error && <p role="alert" className="tip-error">{error}</p>}
        </form>
      </div>}
    </div>
  </section>
}
