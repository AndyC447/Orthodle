import { SupportFooterLink } from '@/components/SupportFooterLink'
import Link from 'next/link'

export function PublicFooter() {
  return (
    <footer className="mx-auto mt-3 w-full max-w-4xl shrink-0 border-t border-[#e7e1d6]/90 px-4 py-3 text-center text-[9px] uppercase tracking-[0.24em] text-[#637268] sm:mt-10 sm:px-6 sm:py-4 sm:text-[9.5px] sm:tracking-[0.25em]">
      <div className="leading-[1.35]">
        For education and entertainment. <Link href="/admin" className="footer-admin-shortcut">Not medical advice.</Link>
        <span className="mt-1 block normal-case tracking-normal">Not affiliated with or endorsed by UCLA Health or the David Geffen School of Medicine at UCLA.</span>
      </div>
      <nav aria-label="Legal" className="mt-1 flex justify-center gap-4 normal-case tracking-normal">
        <Link className="orthodle-privacy-link" href="/privacy">Privacy</Link>
        <Link className="orthodle-privacy-link" href="/terms">Terms</Link>
      </nav>
      <SupportFooterLink />
      <div className="mt-1 tracking-[0.14em] normal-case sm:mt-1.5">
        <a href="mailto:contact@orthodle.com" className="transition hover:text-[#102018]">
          contact@orthodle.com
        </a>
      </div>
    </footer>
  )
}
