import type { Metadata } from 'next'
import { getCachedImpactExamples } from '@/lib/impact-examples-server'
import { PublicImpactPage } from '@/components/PublicImpactPage'

export const metadata: Metadata = {
  title: 'Interviews | Orthodle',
  description:
    'About Orthodle, a daily orthopedics case-learning platform created by a fourth-year medical student at UCLA. Explore its reach, published cases, and teaching examples.',
}

// Include the curated examples in the initial HTML, without a client loading phase.
export const dynamic = 'force-dynamic'

export default async function ImpactPage() {
  const initialExamples = await getCachedImpactExamples().catch(() => null)
  return <PublicImpactPage initialExamples={initialExamples} />
}
