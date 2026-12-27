'use client'

import { useEffect, type CSSProperties } from 'react'
import { startNewYearThemeClock } from '@/lib/new-year-theme'

export function NewYearTheme() {
  useEffect(startNewYearThemeClock, [])
  return null
}

export function NewYearDecor({ variant = 'case' }: { variant?: 'case' | 'logo' }) {
  return (
    <span className={`orthodle-new-year-${variant}-decor`} aria-hidden="true">
      <svg viewBox="0 0 240 28" fill="none" stroke="currentColor" strokeWidth="1.2">
        <path d="M18 2v20M8 12h20M11 5l14 14M11 19L25 5M208 5v16M200 13h16M202 7l12 12M202 19l12-12M112 4v12M106 10h12" />
        <circle cx="18" cy="12" r="12" strokeDasharray="1 7" />
        <circle cx="208" cy="13" r="11" strokeDasharray="1 7" />
        <path d="M58 18h3M155 5h3M173 21h3" strokeWidth="2" />
      </svg>
    </span>
  )
}

const bursts = [
  { x: 23, y: 25, delay: 0, color: '#bd8b2d' },
  { x: 77, y: 29, delay: 0.42, color: '#438f85' },
  { x: 50, y: 18, delay: 0.84, color: '#c47a58' },
]
const sparks = Array.from({ length: 32 }, (_, index) => {
  const angle = index * Math.PI * 2 / 32
  const radius = 0.64 + (index % 3) * 0.18
  return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius, tail: (index % 4) * 0.025 }
})

// Mounted only for a newly solved case, inside the existing viewport celebration layer.
export function NewYearFireworks() {
  return (
    <div className="orthodle-new-year-fireworks" aria-hidden="true">
      {bursts.map((burst, index) => (
        <div key={index} className="orthodle-firework" style={{
          left: `${burst.x}%`, top: `${burst.y}vh`,
          '--firework-delay': `${burst.delay}s`, '--firework-color': burst.color,
        } as CSSProperties}>
          <span className="orthodle-firework-launch" />
          <div className="orthodle-firework-sparks">
            {sparks.map((spark, sparkIndex) => (
              <span key={sparkIndex} className="orthodle-firework-spark" style={{
                '--spark-x': spark.x, '--spark-y': spark.y,
                animationDelay: `${burst.delay + 0.36 + spark.tail}s`,
              } as CSSProperties} />
            ))}
          </div>
        </div>
      ))}
      <div className="orthodle-new-year-greeting">Happy New Year!</div>
    </div>
  )
}
