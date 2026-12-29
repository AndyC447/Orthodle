import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Header } from '@/components/Header'
import { SupportCallout } from '@/components/SupportCallout'
import { PublicFooter } from '@/components/PublicFooter'

export const metadata: Metadata = { title: 'Support badge preview', robots: { index: false, follow: false } }

export default function SupportBadgePreview() {
  if (process.env.NODE_ENV !== 'development') notFound()
  return (
    <main data-arcade-surface className="app-surface bone-arcade orthodle-page-frame">
      <Header />
      <div className="orthodle-content-column mx-auto w-full max-w-[700px] flex-1 px-4 py-7 sm:px-0">
        <p className="mb-4 text-center text-[11px]" style={{ color: 'var(--muted)' }}>Design preview only. Payments are not enabled.</p>
        <section className="rounded-[24px] border p-5 sm:p-7" style={{ borderColor: 'var(--line)', background: 'var(--card-strong)', color: 'var(--ink)' }}>
          <div className="rounded-[20px] bg-[#0b4d36] p-5 text-center text-white">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#f0c247]">Correct answer</p>
            <h1 className="mt-2 font-serif text-[27px] font-bold">Prepatellar bursitis</h1>
          </div>
          <div className="mt-5 border-y py-4" style={{ borderColor: 'var(--line)', color: 'var(--muted)' }}>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em]">Quick takeaway</p>
            <p className="mt-3 text-[10px] font-bold uppercase tracking-[0.18em]">Case Stats</p>
          </div>
          <SupportCallout preview />
          <div className="mx-auto mt-2 w-full max-w-[460px] space-y-2">
            <button disabled className="orthodle-primary-button orthodle-solved-action w-full rounded-lg border px-4 py-2 font-semibold">Try a similar case →</button>
            <div className="grid gap-2 sm:grid-cols-2">
              <button disabled className="orthodle-winner-button orthodle-solved-action w-full rounded-lg border px-4 py-2 font-semibold sm:col-span-2">Share the case</button>
              <button disabled className="orthodle-home-secondary-action orthodle-solved-action rounded-lg border px-4 py-2 font-semibold">Browse archive</button>
              <button disabled className="orthodle-home-secondary-action orthodle-solved-action rounded-lg border px-4 py-2 font-semibold">View your stats</button>
            </div>
          </div>
          <p className="mt-5 text-center text-[11px]" style={{ color: 'var(--muted)' }}>Feedback</p>
        </section>
      </div>
      <PublicFooter />
    </main>
  )
}
