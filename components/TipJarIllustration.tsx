'use client'

import { useId } from 'react'
import { tipJarLevel } from '@/lib/tip-amount'

export function TipJarIllustration({ amount = 5, small = false }: { amount?: number; small?: boolean }) {
  const id = useId().replace(/:/g, '')
  const coins = `tipcoins-${id}`, clip = `tipjar-${id}`
  return <svg role="img" aria-label="A glass tip jar filling with coins" viewBox="0 0 220 270" className={`tip-jar-art${small ? ' tip-jar-art-small' : ''}`}>
    <defs>
      <pattern id={coins} width="32" height="28" patternUnits="userSpaceOnUse">
        <rect width="32" height="28" fill="var(--tip-coin-shadow)" />
        <g fill="var(--tip-gold)" stroke="var(--tip-coin-outline)" strokeWidth="1.6"><circle cx="0" cy="7" r="12" /><circle cx="32" cy="7" r="12" /><circle cx="16" cy="21" r="12" /><circle cx="16" cy="-7" r="12" /></g>
        <g fill="none" stroke="var(--tip-coin-shadow)" strokeWidth="1.4"><circle cx="0" cy="7" r="7.5" /><circle cx="32" cy="7" r="7.5" /><circle cx="16" cy="21" r="7.5" /></g>
      </pattern>
      <clipPath id={clip}><path d="M52 58C30 68 22 84 22 106v118c0 20 12 32 32 32h112c20 0 32-12 32-32V106c0-22-8-38-30-48z" /></clipPath>
    </defs>
    <path d="M52 58C30 68 22 84 22 106v118c0 20 12 32 32 32h112c20 0 32-12 32-32V106c0-22-8-38-30-48z" fill="var(--tip-glass)" />
    <g clipPath={`url(#${clip})`}><rect data-tip-jar-fill x="16" y={small ? 150 : tipJarLevel(amount)} width="190" height="260" fill={`url(#${coins})`} /></g>
    <path d="M52 58C30 68 22 84 22 106v118c0 20 12 32 32 32h112c20 0 32-12 32-32V106c0-22-8-38-30-48z" fill="none" stroke="var(--tip-green)" strokeWidth={small ? 8 : 5} />
    <rect x="44" y="34" width="132" height="24" rx="9" fill="var(--tip-card)" stroke="var(--tip-green)" strokeWidth={small ? 8 : 5} />
    <path d="M40 112v72" stroke="var(--tip-card)" strokeWidth="6" strokeLinecap="round" />
    {!small && <><rect x="58" y="132" width="104" height="58" rx="8" fill="var(--tip-card)" stroke="var(--tip-green)" strokeWidth="3" />
      <g transform="translate(110 161) rotate(-32)" fill="none" stroke="var(--tip-ink)" strokeWidth="3.4" strokeLinejoin="round"><path d="M-17 -5.500 C-19 -14 -30 -13 -29 -5 C-36 -2 -34 8 -27 7 C-24 13 -17 11 -17 5.500 L17 5.500 C17 11 24 13 27 7 C34 8 36 -2 29 -5 C30 -13 19 -14 17 -5.500 Z" /></g></>}
  </svg>
}
