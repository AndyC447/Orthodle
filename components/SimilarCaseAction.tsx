'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { fetchAdminPages } from '@/lib/admin-dashboard'
import { loadArchiveCatalog } from '@/lib/archive-catalog'
import { findSimilarCase, type SimilarCase } from '@/lib/case-learning'
import { getCompletedCaseKeys, getSessionId, todayISO } from '@/lib/utils'

export function SimilarCaseAction({ current }: { current: SimilarCase }) {
  const [next, setNext] = useState<SimilarCase | null>(null)
  useEffect(() => {
    let cancelled = false
    setNext(null)
    if (!current.category?.trim()) return
    async function load() {
      const today = todayISO()
      const session = getSessionId()
      const [catalog, guesses] = await Promise.all([
        loadArchiveCatalog(today),
        fetchAdminPages<{ case_id: string; is_correct: boolean }>((from, to) => supabase.from('guesses').select('case_id, is_correct')
          .eq('session_id', session).order('id').range(from, to)),
      ])
      const match = findSimilarCase(catalog.cases, current, guesses, [...getCompletedCaseKeys()], today)
      if (!cancelled) setNext(match)
    }
    // Recommendations are optional; failures must not interrupt the completed case.
    void load().catch(() => { if (!cancelled) setNext(null) })
    return () => { cancelled = true }
  }, [current.id, current.category, current.level])
  if (!next) return null
  return <div className="mx-auto mt-2 w-full max-w-[460px] text-center">
    <Link href={`/?${new URLSearchParams({ case: next.id, date: next.case_date, level: next.level })}`} className="orthodle-primary-button orthodle-solved-action orthodle-micro-press orthodle-thumb-confirm orthodle-tap-ripple w-full rounded-lg border px-4 py-2 font-semibold">Try a similar case →</Link>
  </div>
}
