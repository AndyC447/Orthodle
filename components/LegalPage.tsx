import Link from 'next/link'
import { Header } from '@/components/Header'
import { PublicFooter } from '@/components/PublicFooter'
import { LEGAL_EFFECTIVE_DATE, type LegalSection } from '@/lib/legal-content'

export function LegalPage({ title, intro, sections }: { title: string; intro: string[]; sections: LegalSection[] }) {
  return <main className="app-surface orthodle-page-frame legal-page">
    <Header />
    <article className="orthodle-content-column legal-document mx-auto w-full max-w-[700px] flex-1 px-4 py-6 sm:px-0">
      <Link href="/" className="legal-back">Back to Orthodle</Link>
      <header className="legal-heading">
        <h1 className="font-serif">{title}</h1>
        <p className="legal-date">Effective {LEGAL_EFFECTIVE_DATE}</p>
      </header>
      {intro.map(text => <p key={text}>{text}</p>)}
      <nav aria-label="Legal documents" className="legal-document-links"><Link href="/privacy" aria-current={title === 'Privacy Policy' ? 'page' : undefined}>Privacy Policy</Link><Link href="/terms" aria-current={title === 'Terms of Use' ? 'page' : undefined}>Terms of Use</Link></nav>
      {sections.map(section => <section key={section.title}>
        <h2 className="font-serif">{section.title}</h2>
        {section.paragraphs?.[0] && <LegalParagraph text={section.paragraphs[0]} />}
        {section.bullets && <ul>{section.bullets.map(text => <li key={text}>{text}</li>)}</ul>}
        {section.paragraphs?.slice(1).map(text => <LegalParagraph key={text} text={text} />)}
      </section>)}
    </article>
    <PublicFooter />
  </main>
}

function LegalParagraph({ text }: { text: string }) {
  const parts = text.split('contact@orthodle.com')
  return <p>{parts.map((part, index) => <span key={index}>{index > 0 && <a href="mailto:contact@orthodle.com">contact@orthodle.com</a>}{part}</span>)}</p>
}
