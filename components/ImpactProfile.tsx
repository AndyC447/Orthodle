import { LiveStatNumber } from '@/components/LiveStatNumber'

type ImpactMetric = { label: string; value: number; cacheKey: string }

export function ImpactProfile({ aboutText, metrics, loading, topCities, statsError }: {
  aboutText: string
  metrics: ImpactMetric[]
  loading: boolean
  topCities: string[]
  statsError: boolean
}) {
  return (
    <article className="impact-profile" aria-labelledby="impact-profile-title">
      <div className="impact-introduction">
        <h1 id="impact-profile-title" className="impact-profile-title font-serif">About Orthodle</h1>
        <div className="impact-copy">
          {aboutText.split(/\n{2,}/).map(paragraph => <p key={paragraph}>{paragraph}</p>)}
        </div>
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

        <footer className="impact-contact">
          <h2 className="impact-contact-label">Contact</h2>
          <p>For content ideas or feedback:</p>
          <a href="mailto:contact@orthodle.com">contact@orthodle.com</a>
        </footer>
      </div>
    </article>
  )
}
