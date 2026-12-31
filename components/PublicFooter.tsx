import { SupportFooterLink } from '@/components/SupportFooterLink'
import Link from 'next/link'

export function PublicFooter() {
  return (
    <footer className="public-footer mx-auto w-full max-w-4xl shrink-0">
      <div className="public-footer-disclaimer">
        For education and entertainment. Not medical <Link href="/admin" className="footer-admin-shortcut">advice</Link>.
      </div>
      <div className="public-footer-links">
        <SupportFooterLink />
        <nav aria-label="Legal">
          <Link className="orthodle-privacy-link" href="/privacy">Privacy</Link>
          <Link className="orthodle-privacy-link" href="/terms">Terms</Link>
        </nav>
        <a href="mailto:contact@orthodle.com" className="public-footer-email">
          contact@orthodle.com
        </a>
      </div>
    </footer>
  )
}
