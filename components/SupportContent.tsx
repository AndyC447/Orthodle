'use client'

import Link from 'next/link'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowLeft } from 'lucide-react'
import { TipJarIllustration } from '@/components/TipJarIllustration'
import { DEFAULT_TIP_CENTS, formatTipAmount, parseTipDollars, restoreTipSelection, TIP_PRESETS, validTipCents } from '@/lib/tip-amount'
import { dismissTipJar } from '@/lib/tip-dismissal'

const AMOUNT_STORAGE = 'orthodle_tip_amount_v1'
const CHECKOUT_ERROR = "Checkout didn't open. Please try again."

export function SupportContent({ checkoutReady = false }: { checkoutReady?: boolean }) {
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
    try { stored = JSON.parse(window.sessionStorage.getItem(AMOUNT_STORAGE) || 'null') } catch { /* Default amount remains usable. */ }
    const selection = restoreTipSelection(stored, query.get('checkout') === 'canceled' ? Number(query.get('amount')) : null)
    setPreset(selection.preset); setCustom(selection.custom)
    if (selection.preset === null && parseTipDollars(selection.custom) === null) setShowError(true)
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
    <Link href="/" className="tip-back"><ArrowLeft size={15} aria-hidden="true" /> Back to the case</Link>
    <div className={`tip-donation-panel${confirmedAmount !== null ? ' tip-thank-you' : ''}`}>
      <div className="tip-donation-jar"><TipJarIllustration amount={(confirmedAmount ?? cents ?? 0) / 100} /></div>
      {confirmedAmount !== null ? <div role="status" className="tip-donation-copy">
        <h1 id="support-title" className="font-serif">Thank you.</h1>
        <p>Your {formatTipAmount(confirmedAmount)} tip goes toward keeping Orthodle online. A receipt is on its way to your email.</p>
        <Link href="/" className="tip-primary-button">Back to the case</Link>
      </div> : <div className="tip-donation-copy">
        <h1 id="support-title" className="font-serif">Keep Orthodle running.</h1>
        <p>Orthodle is free and built by one medical student. If it&apos;s part of your day, a tip helps cover hosting.</p>
        <form onSubmit={openCheckout} noValidate>
          <fieldset className="tip-amounts"><legend className="sr-only">Choose a tip amount in US dollars</legend>
            {TIP_PRESETS.map(value => <button key={value} type="button" aria-pressed={preset === value} disabled={opening || confirming} onClick={() => { setPreset(value); setCustom(''); setShowError(false); setError('') }}>{formatTipAmount(value)}</button>)}
          </fieldset>
          <label htmlFor="tip-custom-amount" className="tip-other-label">Other amount</label>
          <div className={`tip-custom-field${invalidAmount ? ' tip-custom-invalid' : ''}`}><span aria-hidden="true">$</span>
            <input id="tip-custom-amount" inputMode="decimal" autoComplete="off" maxLength={12} value={custom}
              aria-invalid={invalidAmount} aria-describedby={invalidAmount ? 'tip-amount-error' : undefined} disabled={opening || confirming}
              onChange={event => { setCustom(event.target.value); setPreset(null); setShowError(true); setError('') }} />
          </div>
          {invalidAmount && <p id="tip-amount-error" className="tip-error" role="alert">Enter an amount of $1 or more.</p>}
          <button type="submit" className="tip-primary-button" disabled={!checkoutReady || opening || confirming}>
            {opening ? 'Opening checkout...' : confirming ? 'Confirming your tip...' : cents !== null ? `Tip ${formatTipAmount(cents)}` : 'Leave a tip'}
          </button>
          <p className="tip-checkout-note">One time only. You&apos;ll finish on a secure checkout page.</p>
          {!checkoutReady && <p className="tip-setup-note" role="status">Checkout is being set up. Please check back soon.</p>}
          {error && <p role="alert" className="tip-error">{error}</p>}
        </form>
      </div>}
    </div>
    <div className="tip-faq">
      <section><h2 className="font-serif">Where does it go?</h2><p>Hosting, the domain and the daily email.</p></section>
      <section><h2 className="font-serif">Do I get anything extra?</h2><p>No. Everyone gets the same cases, the full archive and the same stats, whether they tip or not.</p></section>
      <section><h2 className="font-serif">Is it tax deductible?</h2><p>No. Orthodle isn&apos;t a registered charity.</p></section>
      <section><h2 className="font-serif">Tipped by mistake?</h2><p>Email <a href="mailto:contact@orthodle.com">contact@orthodle.com</a> and we&apos;ll sort it out.</p></section>
    </div>
  </section>
}
