import type { Metadata } from 'next'
import { LegalPage } from '@/components/LegalPage'
import { termsSections } from '@/lib/legal-content'

export const metadata: Metadata = { title: 'Terms of Use | Orthodle', description: 'Terms for using Orthodle and making optional tips.', alternates: { canonical: '/terms' } }

export default function TermsPage() {
  return <LegalPage title="Terms of Use" sections={termsSections} intro={[
    'These terms apply when you use Orthodle (orthodle.com). By using the site, you agree to them. If you do not agree, please do not use it.',
  ]} />
}
