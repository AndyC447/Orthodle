import type { Metadata } from 'next'
import { LegalPage } from '@/components/LegalPage'
import { privacySections } from '@/lib/legal-content'

export const metadata: Metadata = { title: 'Privacy Policy | Orthodle', description: 'What Orthodle collects, why, and your privacy choices.', alternates: { canonical: '/privacy' } }

export default function PrivacyPage() {
  return <LegalPage title="Privacy Policy" sections={privacySections} intro={[
    'This policy explains what Orthodle (orthodle.com) collects, why, and what choices you have.',
    'Orthodle is a free daily orthopaedic learning game run by an individual. "We" and "us" mean Orthodle.',
  ]} />
}
