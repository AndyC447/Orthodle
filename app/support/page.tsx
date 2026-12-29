import type { Metadata } from 'next'
import { Header } from '@/components/Header'
import { PublicFooter } from '@/components/PublicFooter'
import { SupportContent } from '@/components/SupportContent'
import { tipCheckoutReady } from '@/lib/tip-checkout'

export const metadata: Metadata = {
  title: 'Support Orthodle',
  description: 'Help cover hosting, maintenance, and continued development of Orthodle.',
  alternates: { canonical: '/support' },
  robots: { index: false, follow: true },
}

export default function SupportPage() {
  return (
    <main data-arcade-surface className="app-surface bone-arcade orthodle-page-frame">
      <Header />
      <SupportContent checkoutReady={tipCheckoutReady()} />
      <PublicFooter />
    </main>
  )
}
