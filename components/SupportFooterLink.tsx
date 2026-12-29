'use client'

import Link from 'next/link'
import { useTipCheckoutReady } from '@/lib/tip-checkout-client'

export function SupportFooterLink() {
  const ready = useTipCheckoutReady()
  if (!ready) return null
  return <div className="tip-footer-support"><Link href="/support" className="tip-footer-link">Feeling generous? Support Orthodle!</Link></div>
}
