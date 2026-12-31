'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { RefreshCw } from 'lucide-react'
import type { ExampleSnapshot } from '@/lib/impact-examples'
import { ImpactExamples } from '@/components/ImpactExamples'
import { ImpactProfile, IMPACT_CASE_NOTE } from '@/components/ImpactProfile'
import { useImpactStats, type ImpactStats } from '@/hooks/useImpactStats'
import { Header } from '@/components/Header'
import { LiveStatNumber } from '@/components/LiveStatNumber'
import { PublicFooter } from '@/components/PublicFooter'
import { SectionNavigation, SectionSwipeContent } from '@/components/SectionNavigation'
import { useSectionPreview } from '@/components/SectionPreviewContext'
import { restoreAdminSession } from '@/lib/admin-session-client'

const ABOUT_TEXT_STORAGE_KEY = 'orthodle_admin_impact_about_text_v1'
const TOP_CITIES_STORAGE_KEY = 'orthodle_live_stat_impact_top_cities_v1'
const DEFAULT_ABOUT_TEXT = `I built Orthodle as a way to combine my interest in website design, teaching, daily puzzle games, and orthopedic learning.

Many case ideas come from diagnoses I came across during my sub internships. The patients and details are fictional, and the images come from outside sources credited with each case. Building each case helps me study the pathology more deeply, sharpen the teaching point, and turn that learning into something useful for other learners.`
const EMPTY_IMPACT_STATS: ImpactStats = {
  usersReached: 0,
  uniqueUsers: 0,
  combinedDailyUsers: 0,
  totalGuesses: 0,
  archiveGuesses: 0,
  countriesReached: 0,
  topCities: [],
  caseCount: 0,
}

function readCachedTopCities() {
  if (typeof window === 'undefined') return []

  try {
    const cached = window.localStorage.getItem(TOP_CITIES_STORAGE_KEY)
    const parsed = cached ? JSON.parse(cached) : []
    return Array.isArray(parsed)
      ? parsed.filter(city => typeof city === 'string' && city.trim()).slice(0, 6)
      : []
  } catch {
    return []
  }
}

export function PublicImpactPage({ adminMode = false, initialExamples = null }: { adminMode?: boolean; initialExamples?: ExampleSnapshot | null }) {
  const isPreview = useSectionPreview()
  const { metrics: loadedMetrics, loading, error: statsError, refreshing, refresh } = useImpactStats(!isPreview)
  const metrics = loadedMetrics || EMPTY_IMPACT_STATS
  const [cachedTopCities, setCachedTopCities] = useState<string[]>([])
  const [aboutText, setAboutText] = useState(DEFAULT_ABOUT_TEXT)
  const [aboutDraft, setAboutDraft] = useState(DEFAULT_ABOUT_TEXT)
  const [aboutStatus, setAboutStatus] = useState('')
  const [refreshStatus, setRefreshStatus] = useState('')

  useEffect(() => {
    setCachedTopCities(readCachedTopCities())
  }, [])

  async function refreshActivity() {
    if (!adminMode || isPreview) return
    setRefreshStatus('')
    try {
      if (!await restoreAdminSession()) throw new Error('Admin session expired. Return to admin to sign in.')
      await refresh('')
      setRefreshStatus('Users, learner guesses, and archive plays updated.')
    } catch (error) {
      setRefreshStatus(error instanceof Error ? error.message : 'Could not refresh the snapshot.')
    }
  }

  useEffect(() => {
    if (!adminMode || typeof window === 'undefined') return
    const savedText = window.localStorage.getItem(ABOUT_TEXT_STORAGE_KEY)
    if (!savedText) return
    setAboutText(savedText)
    setAboutDraft(savedText)
  }, [adminMode])

  const statCards = [
    {
      label: 'Total users',
      value: metrics.combinedDailyUsers,
      cacheKey: 'orthodle_live_stat_combined_daily_users_v2',
    },
    {
      label: 'Published cases',
      value: metrics.caseCount,
      cacheKey: 'orthodle_live_stat_impact_published_cases_v1',
    },
    {
      label: 'Learner guesses',
      value: metrics.totalGuesses,
      cacheKey: 'orthodle_live_stat_impact_learner_guesses_v1',
    },
    {
      label: 'Archive plays',
      value: metrics.archiveGuesses,
      cacheKey: 'orthodle_live_stat_impact_archive_plays_v2',
    },
    {
      label: 'Countries reached',
      value: metrics.countriesReached,
      cacheKey: 'orthodle_live_stat_impact_countries_reached_v1',
    },
  ]
  const displayedTopCities =
    metrics.topCities.length > 0 ? metrics.topCities : cachedTopCities

  useEffect(() => {
    if (loading || metrics.topCities.length === 0 || typeof window === 'undefined') return
    setCachedTopCities(metrics.topCities)
    window.localStorage.setItem(TOP_CITIES_STORAGE_KEY, JSON.stringify(metrics.topCities))
  }, [loading, metrics.topCities])

  function saveAboutText() {
    const nextText = aboutDraft.trim() || DEFAULT_ABOUT_TEXT
    setAboutText(nextText)
    setAboutDraft(nextText)
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(ABOUT_TEXT_STORAGE_KEY, nextText)
    }
    setAboutStatus('About text updated.')
  }

  function resetAboutText() {
    setAboutText(DEFAULT_ABOUT_TEXT)
    setAboutDraft(DEFAULT_ABOUT_TEXT)
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(ABOUT_TEXT_STORAGE_KEY)
    }
    setAboutStatus('About text reset.')
  }

  return (
    <main data-arcade-surface={!adminMode ? '' : undefined} className={`app-surface orthodle-page-frame overflow-x-clip ${!adminMode ? 'bone-arcade' : ''}`}>
      {!isPreview && <Header />}
      {!adminMode && !isPreview && <SectionNavigation active="/impact" />}
      <SectionSwipeContent path="/impact" enabled={!adminMode}>

      <section className={adminMode
        ? 'public-page-shell mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8'
        : 'orthodle-content-column orthodle-eras-page mx-auto w-full max-w-[700px] px-4 pt-0 pb-3 sm:px-0 sm:pb-8'}>
        {adminMode ? (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <Link
              href="/admin"
              className="inline-flex h-9 items-center justify-center rounded-[10px] border border-[#ded7ca] bg-white px-3.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#637268] transition hover:bg-[#fbfaf7]"
            >
              Back to admin
            </Link>
            <div className="rounded-[10px] border border-[#ead9b7] bg-[#fffaf1] px-3 py-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[#a24d24]">
              Showcase editor
            </div>
          </div>
        ) : null}

        {!adminMode ? (
          <div className="impact-public-layout">
            <ImpactProfile aboutText={aboutText} metrics={statCards} loading={loading || !loadedMetrics}
              topCities={displayedTopCities} statsError={statsError}>
              <ImpactExamples initialExamples={initialExamples} />
            </ImpactProfile>
          </div>
        ) : (
        <div className="rounded-[28px] border border-[#e7e1d6] bg-white px-3 py-4 shadow-[0_14px_34px_rgba(16,32,24,0.06)] sm:px-7 sm:py-7">
          <div className={adminMode ? 'grid gap-4 sm:gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-start' : 'grid min-w-0 gap-6'}>
            <div className="min-w-0">
              <div className={adminMode ? 'max-w-2xl space-y-3' : 'space-y-3'}>
                {aboutText.split(/\n{2,}/).map(paragraph => (
                  <p key={paragraph} className="public-body text-[15px] leading-7 text-[#4f5e55] sm:text-[16px]">
                    {paragraph}
                  </p>
                ))}
              </div>
              <div className={adminMode ? 'public-card public-section mt-5 max-w-2xl rounded-[18px] border border-[#dce8e1] bg-[#f7fbf8] px-4 py-3 lg:mt-12' : 'mt-5 border-t border-[#dce8e1] pt-4'}>
                <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#1f6448]">
                  Contact
                </div>
                <p className="public-body mt-1.5 text-[13px] leading-6 text-[#4f5e55] sm:text-[14px]">
                  Have content ideas, feedback, or anything else you&apos;d like to share?
                  Reach me at{' '}
                  <a
                    href="mailto:contact@orthodle.com"
                    className="font-bold text-[#1f6448] underline decoration-[#1f6448]/25 underline-offset-4 transition hover:text-[#102018]"
                  >
                    contact@orthodle.com
                  </a>
                  .
                </p>
              </div>

              {adminMode ? (
                <div className="mt-5 rounded-[16px] border border-[#e7e1d6] bg-[#fcfbf8] p-3">
                  <label className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#637268]">
                    Edit about text
                  </label>
                  <textarea
                    value={aboutDraft}
                    onChange={event => {
                      setAboutDraft(event.target.value)
                      setAboutStatus('')
                    }}
                    rows={5}
                    className="mt-2 w-full resize-y rounded-[12px] border border-[#ded7ca] bg-white px-3 py-2.5 text-[13px] leading-6 text-[#102018] outline-none transition focus:border-[#1f6448] focus:ring-2 focus:ring-[#1f6448]/10"
                  />
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="text-[11px] font-medium text-[#637268]">{aboutStatus}</div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={resetAboutText}
                        className="inline-flex h-9 items-center justify-center rounded-[10px] border border-[#ded7ca] bg-white px-3 text-[11px] font-bold text-[#637268] transition hover:bg-[#fbfaf7]"
                      >
                        Reset
                      </button>
                      <button
                        type="button"
                        onClick={saveAboutText}
                        className="inline-flex h-9 items-center justify-center rounded-[10px] bg-[#1f6448] px-3 text-[11px] font-bold text-white transition hover:bg-[#18543c]"
                      >
                        Save text
                      </button>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>

            <div className={adminMode ? 'public-card rounded-[22px] border border-[#dce8e1] bg-[#f7fbf8] p-4' : 'min-w-0 border-t border-[#dce8e1] pt-4'}>
              <div className="flex items-center justify-between gap-3">
                <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#637268]">
                  Live snapshot
                </div>
                {adminMode && !isPreview && (
                  <button
                    type="button"
                    disabled={refreshing}
                    onClick={() => void refreshActivity()}
                    title="Update users, learner guesses, and archive plays. Cases and countries refresh daily."
                    className="flex min-h-11 items-center gap-1.5 px-1 text-xs font-semibold text-[#1f6448] disabled:opacity-50"
                  >
                    <RefreshCw size={13} aria-hidden="true" />
                    {refreshing ? 'Refreshing…' : 'Refresh activity'}
                  </button>
                )}
              </div>
              {adminMode && refreshStatus && <p role="status" className="mt-1 text-xs text-[#637268]">{refreshStatus}</p>}
              <div className={adminMode ? 'mt-3 grid grid-cols-2 gap-2' : 'mt-5 grid grid-cols-2 gap-x-6 gap-y-7'}>
                {statCards.map(card => (
                  <div
                    key={card.label}
                    title={card.label === 'Total users' ? 'Each browser is counted once per reporting day. Returning on another day counts again.' : undefined}
                    className={`${adminMode ? 'rounded-[16px] border border-[#dfe5dd] bg-white px-3 py-3' : 'min-w-0'} ${
                      card.label === 'Countries reached' ? 'col-span-2' : ''
                    }`}
                  >
                    <div className="font-serif tabular-nums text-[28px] font-bold leading-none text-[#102018] sm:text-[32px]">
                      <LiveStatNumber
                        value={card.value}
                        loading={loading || !loadedMetrics}
                        placeholder={card.label === 'Total users' ? 9494 : null}
                        cacheKey={card.cacheKey}
                      />
                    </div>
                    <div className="mt-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[#637268]">
                      {card.label}
                    </div>
                  </div>
                ))}
              </div>
              <p role="status" className="sr-only">{statsError ? 'Snapshot temporarily out of date. Retrying…' : ''}</p>
              {(
                <div className={adminMode ? 'mt-3 rounded-[16px] border border-[#dfe5dd] bg-white px-3 py-3' : 'mt-6 border-t border-[#dce8e1] pt-4'}>
                  <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#637268]">
                    Top user zones
                  </div>
                  <div className="mt-2 grid gap-1.5 text-[13px] font-bold text-[#102018] min-[380px]:grid-cols-2">
                    {[Array.from({ length: 3 }, (_, i) => displayedTopCities[i]), Array.from({ length: 3 }, (_, i) => displayedTopCities[i + 3])].map(
                      (column, columnIndex) => (
                        <ol key={columnIndex} className="grid gap-1.5">
                          {column.map((city, cityIndex) => {
                            const rank = columnIndex * 3 + cityIndex + 1
                            return (
                              <li
                                key={rank}
                                className={adminMode ? 'flex items-center gap-2 rounded-[10px] bg-[#f7fbf8] px-2.5 py-2' : 'flex min-w-0 items-center gap-2 py-1.5'}
                              >
                                <span className="font-serif text-[15px] text-[#1f6448]">
                                  {rank}.
                                </span>
                                <span className="truncate" title={city}>{city || '—'}</span>
                              </li>
                            )
                          })}
                        </ol>
                      )
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
          <ImpactExamples adminMode={adminMode} initialExamples={initialExamples} />
        </div>
        )}

        <div className={adminMode ? 'mt-5 flex flex-wrap justify-center gap-2' : 'impact-actions'}>
          <Link
            href="/"
            className="inline-flex h-10 items-center justify-center rounded-[10px] bg-[#1f6448] px-4 text-[12px] font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.24),0_8px_18px_rgba(31,100,72,0.18)] transition hover:bg-[#18543c]"
          >
            View today&apos;s case
          </Link>
          <Link
            href="/archive"
            className="inline-flex h-10 items-center justify-center rounded-[10px] border border-[#ded7ca] bg-white px-4 text-[12px] font-bold text-[#102018] transition hover:bg-[#fbfaf7]"
          >
            Browse archive
          </Link>
        </div>
        {!adminMode && <aside className="impact-case-note"><p>{IMPACT_CASE_NOTE}</p></aside>}
      </section>

      </SectionSwipeContent>
      {!isPreview && <PublicFooter />}
    </main>
  )
}
