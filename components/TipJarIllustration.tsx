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
      <g data-tip-femur transform="translate(110 161) rotate(60) scale(.095) translate(-300 -395)" stroke="#878571" strokeWidth="20" strokeLinecap="round" strokeLinejoin="round">
        <path d="M278 78C295 83 308 88 315 67C324 40 347 30 367 37C394 45 405 70 399 91C394 112 382 118 365 112C345 105 338 123 332 151C302 279 294 443 307 636C309 666 316 679 337 679C351 678 353 684 352 702C352 729 343 749 327 754C309 760 292 743 276 736C258 728 247 740 229 736C205 731 196 713 203 692C208 676 225 670 237 657C259 631 258 579 261 514C262 409 270 300 269 216L263 152C262 136 242 121 239 107C233 85 261 63 281 66C297 67 304 82 293 81Z" fill="#f6f4ea" />
      </g></>}
  </svg>
}
