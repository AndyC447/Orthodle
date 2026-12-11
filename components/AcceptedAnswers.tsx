import { getAlternativeAcceptedAnswers } from '@/lib/diagnosis-autocomplete'

export function AcceptedAnswers({ answer, synonyms }: {
  answer: string
  synonyms: string[] | null | undefined
}) {
  const alternatives = getAlternativeAcceptedAnswers(answer, synonyms)
  if (alternatives.length === 0) return null

  return (
    <p className="orthodle-accepted-answers mx-auto mt-2 max-w-[62ch] text-pretty break-words text-[12px] leading-relaxed text-[#deebe5] sm:text-[13px]">
      <span className="font-semibold">Also accepted: </span>
      {alternatives.map((label, index) => (
        <span key={label}>
          {index > 0 && <span aria-hidden="true"> · </span>}
          {index > 0 && <span className="sr-only">; </span>}
          {label}
        </span>
      ))}
    </p>
  )
}
