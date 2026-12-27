'use client'

import { useEffect } from 'react'
import { startChristmasThemeClock } from '@/lib/christmas-theme'

export function ChristmasTheme() {
  useEffect(startChristmasThemeClock, [])
  return null
}

export function ChristmasLights({ variant = 'case' }: { variant?: 'case' | 'logo' }) {
  const offsets = variant === 'logo' ? [0, 3, 5, 5, 3, 0] : [0, 2, 4, 5, 6, 7, 7, 6, 5, 4, 2, 0]
  return (
    <div className={variant === 'logo' ? 'orthodle-christmas-logo-lights' : 'orthodle-christmas-lights'} aria-hidden="true">
      <svg viewBox="0 0 700 20" preserveAspectRatio="none" fill="none">
        <path d="M0 3 Q350 19 700 3" />
      </svg>
      <div className="orthodle-christmas-bulbs">
        {offsets.map((offset, index) => (
          <span key={index} style={{
            color: ['#b42d43', '#d1a746', '#437b5c'][index % 3],
            top: `${offset}px`,
          }} />
        ))}
      </div>
    </div>
  )
}
