'use client'

import { useId } from 'react'
import { tipJarLevel } from '@/lib/tip-amount'

export function TipJarIllustration({ amount = 5, small = false }: { amount?: number; small?: boolean }) {
  const id = useId().replace(/:/g, '')
  const coins = `tipcoins-${id}`, clip = `tipjar-${id}`
  const glass = `tipglass-${id}`, metal = `tipmetal-${id}`, gold = `tipgold-${id}`, edges = `tipedges-${id}`, label = `tiplabel-${id}`
  const reflection = `tipreflection-${id}`, base = `tipbase-${id}`, shadow = `tipshadow-${id}`
  return <svg role="img" aria-label="A glass tip jar filling with coins" viewBox="0 0 220 270" className={`tip-jar-art${small ? ' tip-jar-art-small' : ''}`}>
    <defs>
      <linearGradient id={glass} x1="0" y1="0" x2="1" y2=".2">
        <stop stopColor="#254e3f" stopOpacity=".65" /><stop offset=".08" stopColor="#a2c2b3" stopOpacity=".8" /><stop offset=".2" stopColor="#fffef4" stopOpacity=".94" /><stop offset=".37" stopColor="var(--tip-glass)" stopOpacity=".58" /><stop offset=".65" stopColor="#c0d4c7" stopOpacity=".35" /><stop offset=".88" stopColor="#6b9881" stopOpacity=".6" /><stop offset="1" stopColor="#254e3f" stopOpacity=".8" />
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
      <linearGradient id={reflection} x1="0" y1="0" x2="1" y2="0"><stop stopColor="#fff" stopOpacity="0" /><stop offset=".45" stopColor="#fff" stopOpacity=".75" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
      <radialGradient id={base}><stop stopColor="#30513e" stopOpacity=".3" /><stop offset="1" stopColor="#30513e" stopOpacity="0" /></radialGradient>
      <filter id={shadow} x="-25%" y="-25%" width="150%" height="160%"><feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#493d21" floodOpacity=".22" /></filter>
      <pattern id={coins} width="32" height="28" patternUnits="userSpaceOnUse">
        <rect width="32" height="28" fill="#98722f" />
        <g fill="#a17932" stroke="#856027" strokeWidth="1"><ellipse cx="0" cy="10" rx="15" ry="7" /><ellipse cx="32" cy="10" rx="15" ry="7" /><ellipse cx="16" cy="24" rx="15" ry="7" /></g>
        <g fill={`url(#${gold})`} stroke="#b3914d" strokeWidth="1"><ellipse cx="0" cy="6" rx="15" ry="7" /><ellipse cx="32" cy="6" rx="15" ry="7" /><ellipse cx="16" cy="20" rx="15" ry="7" /></g>
        <g fill="none" stroke="#fff0bb" strokeOpacity=".65" strokeWidth=".8"><ellipse cx="0" cy="5" rx="11" ry="4" /><ellipse cx="32" cy="5" rx="11" ry="4" /><ellipse cx="16" cy="19" rx="11" ry="4" /></g>
      </pattern>
      <clipPath id={clip}><path d="M52 58C30 68 22 84 22 106v118c0 20 12 32 32 32h112c20 0 32-12 32-32V106c0-22-8-38-30-48z" /></clipPath>
    </defs>
    <ellipse cx="114" cy="258" rx="100" ry="13" fill={`url(#${base})`} />
    <path d="M52 58C30 68 22 84 22 106v118c0 20 12 32 32 32h112c20 0 32-12 32-32V106c0-22-8-38-30-48z" fill={`url(#${glass})`} />
    <g clipPath={`url(#${clip})`}>
      <g data-tip-jar-fill transform={`translate(0 ${small ? 150 : tipJarLevel(amount)})`}>
        <rect x="16" y="0" width="190" height="260" fill={`url(#${coins})`} />
        <ellipse cx="110" cy="2" rx="92" ry="13" fill={`url(#${gold})`} />
        {[48, 79, 110, 141, 172].map((x, i) => <g key={x} transform={`translate(${x} ${i % 2 ? 2 : -2}) rotate(${i % 2 ? -14 : 9})`}><ellipse cy="3" rx="18" ry="8" fill="#ab8139" /><ellipse rx="18" ry="8" fill={`url(#${gold})`} stroke="#ae8a43" /><ellipse rx="13" ry="5" fill="none" stroke="#fff0ba" strokeWidth=".8" /></g>)}
      </g>
      <rect x="22" y="58" width="176" height="198" fill={`url(#${edges})`} />
      <path d="M38 82Q51 68 62 74L58 234Q46 245 39 229Z" fill={`url(#${reflection})`} opacity=".7" />
    </g>
    <path d="M52 58C30 68 22 84 22 106v118c0 20 12 32 32 32h112c20 0 32-12 32-32V106c0-22-8-38-30-48z" fill="none" stroke="var(--tip-green)" strokeOpacity=".8" strokeWidth={small ? 4 : 2} />
    <path d="M29 226Q32 250 58 250H161Q185 250 191 228" fill="none" stroke="#e8f1df" strokeWidth="4" opacity=".75" />
    <path d="M35 221C35 241 43 246 61 246H160" fill="none" stroke="#fff" opacity=".4" strokeWidth="3" strokeLinecap="round" />
    <ellipse cx="110" cy="57" rx="65" ry="7" fill="#66542d" opacity=".2" />
    <rect x="44" y="32" width="132" height="26" rx="8" fill={`url(#${metal})`} stroke="#a18a54" strokeWidth={small ? 3 : 1.5} />
    <ellipse cx="110" cy="33" rx="62" ry="5" fill="#f3e2af" stroke="#bda16b" strokeWidth="1" />
    <path d="M84 32H136" stroke="#6c5b36" strokeWidth="3" strokeLinecap="round" />
    <path d="M52 38H168M52 51H168" stroke="#fff2c6" strokeWidth="1.4" opacity=".65" strokeLinecap="round" />
    <path d="M42 86C36 99 36 116 36 139M36 148V183" fill="none" stroke="#fff" opacity=".8" strokeWidth="5" strokeLinecap="round" />
    <path d="M184 102V213" stroke="#fff" opacity=".25" strokeWidth="2" strokeLinecap="round" />
    {!small && <g filter={`url(#${shadow})`}><rect x="57" y="132" width="106" height="60" rx="8" fill="#183d2b" opacity=".14" transform="translate(0 2)" /><rect x="58" y="132" width="104" height="58" rx="8" fill={`url(#${label})`} stroke="#ac915c" strokeWidth="2" />
      <rect x="62" y="136" width="96" height="50" rx="5" fill="none" stroke="#d4c399" strokeWidth=".8" />
      <g data-tip-femur transform="translate(110 161) rotate(60) scale(.095) translate(-300 -395)" stroke="#878571" strokeWidth="20" strokeLinecap="round" strokeLinejoin="round">
        <path d="M278 78C295 83 308 88 315 67C324 40 347 30 367 37C394 45 405 70 399 91C394 112 382 118 365 112C345 105 338 123 332 151C302 279 294 443 307 636C309 666 316 679 337 679C351 678 353 684 352 702C352 729 343 749 327 754C309 760 292 743 276 736C258 728 247 740 229 736C205 731 196 713 203 692C208 676 225 670 237 657C259 631 258 579 261 514C262 409 270 300 269 216L263 152C262 136 242 121 239 107C233 85 261 63 281 66C297 67 304 82 293 81Z" fill="#f6f4ea" />
      </g></g>}
  </svg>
}
