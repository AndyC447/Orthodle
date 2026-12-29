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
      <g data-tip-femur transform="translate(111 161) rotate(55) scale(.84)" stroke="#234c39" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M-6-15C-7-11-12-9-16-12C-21-15-19-22-14-24C-9-26-5-22-5-18L3-13L5-20C6-24 11-24 12-20L10-12C7-5 6 5 8 13L12 22C14 27 9 31 5 28L3 25C1 30-5 30-7 26C-9 22-4 18-2 14C0 6 1-5-1-9Z" fill="#fff5d8" />
        <path d="M-5-18L3-13M3 25L3 20" fill="none" strokeWidth="2" />
        <path d="M4-6C2 1 2 8 3 13" fill="none" stroke="#d4c298" strokeWidth="2" />
      </g></>}
  </svg>
}
