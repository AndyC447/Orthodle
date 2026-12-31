import { LiveStatNumber } from '@/components/LiveStatNumber'
import type { ReactNode } from 'react'
import { SupportTrackedLink } from '@/components/SupportTrackedLink'

type ImpactMetric = { label: string; value: number; cacheKey: string }
export const IMPACT_CASE_NOTE = 'The patients and details are fictional, and the images come from outside sources credited with each case.'

export function ImpactProfile({ aboutText, metrics, loading, topCities, statsError, children }: {
  aboutText: string
  metrics: ImpactMetric[]
  loading: boolean
  topCities: string[]
  statsError: boolean
  children?: ReactNode
}) {
  const paragraphs = aboutText.split(/\n{2,}/).map(text => text.trim()).filter(Boolean)
  const caseNote = IMPACT_CASE_NOTE
  const hasStructuredStory = paragraphs.length === 2 && paragraphs[1].includes(caseNote)
  return (
    <article className="impact-profile" aria-labelledby="impact-profile-title">
      <div className="impact-introduction">
        <h1 id="impact-profile-title" className="impact-profile-title font-serif">About Orthodle</h1>
        {hasStructuredStory ? <>
          <div className="impact-story-grid impact-copy">
            <section className="impact-story-block">
              <h2 className="impact-story-label">Why I built it</h2>
              <p>{paragraphs[0]}</p>
            </section>
            <section className="impact-story-block">
              <h2 className="impact-story-label">How cases take shape</h2>
              <p>{paragraphs[1].replace(caseNote, '').replace(/\s{2,}/g, ' ').trim()}</p>
            </section>
          </div>
        </> : <div className="impact-copy">
          {paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
        </div>}
      </div>

      <section className="impact-snapshot" aria-labelledby="impact-snapshot-title">
        <h2 id="impact-snapshot-title" className="impact-section-title font-serif">Live snapshot</h2>
        <dl className="impact-metrics">
          {metrics.map(metric => (
            <div key={metric.label} className="impact-metric"
              title={metric.label === 'Total users' ? 'Each browser is counted once per reporting day. Returning on another day counts again.' : undefined}>
              <dt className="impact-metric-label">{metric.label}</dt>
              <dd className="impact-metric-value font-serif">
                <LiveStatNumber value={metric.value} loading={loading}
                  placeholder={metric.label === 'Total users' ? 9494 : null} cacheKey={metric.cacheKey} />
              </dd>
            </div>
          ))}
        </dl>
        <p role="status" className="sr-only">{statsError ? 'Snapshot temporarily out of date. Retrying…' : ''}</p>
      </section>

      <div className="impact-details">
        <section className="impact-geography" aria-labelledby="impact-cities-title">
          <h2 id="impact-cities-title" className="impact-section-title font-serif">Top user zones</h2>
          <ol className="impact-cities" role="list">
            {Array.from({ length: 6 }, (_, index) => (
              <li key={index}>
                <span className="impact-city-rank font-serif" aria-hidden="true">{index + 1}.</span>
                <span className="impact-city-name">{topCities[index] || '—'}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="impact-contact" aria-labelledby="impact-contact-title">
          <h2 id="impact-contact-title" className="impact-contact-label">Contact</h2>
          <a href="mailto:contact@orthodle.com">contact@orthodle.com</a>
          <div className="impact-support-block">
            <h3 className="impact-contact-label">Support</h3>
            <SupportTrackedLink href="/support" className="impact-support-link">Support Orthodle</SupportTrackedLink>
          </div>
        </section>
      </div>
      {children}
      {hasStructuredStory && <aside className="impact-case-note"><p>{caseNote}</p></aside>}
    </article>
  )
}
