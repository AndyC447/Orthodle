'use client'

import Link from 'next/link'
import { useTipCheckoutReady } from '@/lib/tip-checkout-client'

export function SupportFooterLink() {
  const ready = useTipCheckoutReady()
  if (!ready) return null
  return <Link href="/support" className="tip-footer-link">Support Orthodle</Link>
}
