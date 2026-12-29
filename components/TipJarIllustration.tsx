'use client'

import { useId } from 'react'
import { tipJarLevel } from '@/lib/tip-amount'

export function TipJarIllustration({ amount = 5, small = false }: { amount?: number; small?: boolean }) {
  const id = useId().replace(/:/g, '')
  const coins = `tipcoins-${id}`, clip = `tipjar-${id}`
  const glass = `tipglass-${id}`, metal = `tipmetal-${id}`, gold = `tipgold-${id}`, edges = `tipedges-${id}`, label = `tiplabel-${id}`
  return <svg role="img" aria-label="A glass tip jar filling with coins" viewBox="0 0 220 270" className={`tip-jar-art${small ? ' tip-jar-art-small' : ''}`}>
    <defs>
      <linearGradient id={glass} x1="0" y1="0" x2="1" y2=".2">
        <stop stopColor="var(--tip-green)" stopOpacity=".18" /><stop offset=".18" stopColor="var(--tip-glass)" /><stop offset=".5" stopColor="var(--tip-card)" /><stop offset=".82" stopColor="var(--tip-glass)" /><stop offset="1" stopColor="var(--tip-green)" stopOpacity=".22" />
      </linearGradient>
      <linearGradient id={metal} x1="0" y1="0" x2="0" y2="1">
        <stop stopColor="#fff0ba" /><stop offset=".25" stopColor="#dfc17c" /><stop offset=".55" stopColor="#ad8745" /><stop offset=".8" stopColor="#ecd49a" /><stop offset="1" stopColor="#b39455" />
      </linearGradient>
      <radialGradient id={gold} cx=".32" cy=".28" r=".8">
        <stop stopColor="#fff1ba" /><stop offset=".52" stopColor="var(--tip-gold)" /><stop offset="1" stopColor="var(--tip-coin-shadow)" />
      </radialGradient>
      <linearGradient id={edges} x1="0" y1="0" x2="1" y2="0">
        <stop stopColor="#153d2a" stopOpacity=".23" /><stop offset=".2" stopColor="#fff" stopOpacity=".12" /><stop offset=".65" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#153d2a" stopOpacity=".28" />
      </linearGradient>
      <linearGradient id={label} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#fffdf6" /><stop offset="1" stopColor="#f0e7d2" /></linearGradient>
      <pattern id={coins} width="32" height="28" patternUnits="userSpaceOnUse">
        <rect width="32" height="28" fill="var(--tip-coin-shadow)" />
        <g fill={`url(#${gold})`} stroke="var(--tip-coin-outline)" strokeWidth="1.6"><circle cx="0" cy="7" r="12" /><circle cx="32" cy="7" r="12" /><circle cx="16" cy="21" r="12" /><circle cx="16" cy="-7" r="12" /></g>
        <g fill="none" stroke="var(--tip-coin-shadow)" strokeWidth="1.4"><circle cx="0" cy="7" r="7.5" /><circle cx="32" cy="7" r="7.5" /><circle cx="16" cy="21" r="7.5" /></g>
      </pattern>
      <clipPath id={clip}><path d="M52 58C30 68 22 84 22 106v118c0 20 12 32 32 32h112c20 0 32-12 32-32V106c0-22-8-38-30-48z" /></clipPath>
    </defs>
    <ellipse cx="110" cy="257" rx="83" ry="8" fill="var(--tip-green)" opacity=".12" />
    <path d="M52 58C30 68 22 84 22 106v118c0 20 12 32 32 32h112c20 0 32-12 32-32V106c0-22-8-38-30-48z" fill={`url(#${glass})`} />
    <g clipPath={`url(#${clip})`}><rect data-tip-jar-fill x="16" y={small ? 150 : tipJarLevel(amount)} width="190" height="260" fill={`url(#${coins})`} /><rect x="22" y="58" width="176" height="198" fill={`url(#${edges})`} /></g>
    <path d="M52 58C30 68 22 84 22 106v118c0 20 12 32 32 32h112c20 0 32-12 32-32V106c0-22-8-38-30-48z" fill="none" stroke="var(--tip-green)" strokeWidth={small ? 6 : 3} />
    <path d="M35 221C35 241 43 246 61 246H160" fill="none" stroke="#fff" opacity=".4" strokeWidth="3" strokeLinecap="round" />
    <rect x="44" y="32" width="132" height="26" rx="8" fill={`url(#${metal})`} stroke="#a18a54" strokeWidth={small ? 5 : 2} />
    <path d="M52 38H168M52 51H168" stroke="#fff2c6" strokeWidth="1.4" opacity=".65" strokeLinecap="round" />
    <path d="M42 86C36 99 36 116 36 139M36 148V183" fill="none" stroke="#fff" opacity=".8" strokeWidth="5" strokeLinecap="round" />
    <path d="M184 102V213" stroke="#fff" opacity=".25" strokeWidth="2" strokeLinecap="round" />
    {!small && <><rect x="57" y="132" width="106" height="60" rx="8" fill="#183d2b" opacity=".14" transform="translate(0 2)" /><rect x="58" y="132" width="104" height="58" rx="8" fill={`url(#${label})`} stroke="#ac915c" strokeWidth="2" />
      <rect x="62" y="136" width="96" height="50" rx="5" fill="none" stroke="#d4c399" strokeWidth=".8" />
      <g data-tip-femur transform="translate(110 161) rotate(60) scale(.095) translate(-300 -395)" stroke="#878571" strokeWidth="20" strokeLinecap="round" strokeLinejoin="round">
        <path d="M278 78C295 83 308 88 315 67C324 40 347 30 367 37C394 45 405 70 399 91C394 112 382 118 365 112C345 105 338 123 332 151C302 279 294 443 307 636C309 666 316 679 337 679C351 678 353 684 352 702C352 729 343 749 327 754C309 760 292 743 276 736C258 728 247 740 229 736C205 731 196 713 203 692C208 676 225 670 237 657C259 631 258 579 261 514C262 409 270 300 269 216L263 152C262 136 242 121 239 107C233 85 261 63 281 66C297 67 304 82 293 81Z" fill="#f6f4ea" />
      </g></>}
  </svg>
}
