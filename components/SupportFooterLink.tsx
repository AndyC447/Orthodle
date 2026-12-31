'use client'

import { SupportTrackedLink } from '@/components/SupportTrackedLink'
import { useTipCheckoutReady } from '@/lib/tip-checkout-client'

export function SupportFooterLink() {
  const ready = useTipCheckoutReady()
  if (!ready) return null
  return <div className="tip-footer-support"><SupportTrackedLink href="/support" className="tip-footer-link">Feeling generous? Support Orthodle!</SupportTrackedLink></div>
}
