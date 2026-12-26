'use client'

import { useEffect, useState, type CSSProperties } from 'react'
import { usePathname } from 'next/navigation'
import { startChristmasThemeClock } from '@/lib/christmas-theme'

export function ChristmasTheme() {
  const pathname = usePathname()
  const [paused, setPaused] = useState(false)
  useEffect(startChristmasThemeClock, [])
  useEffect(() => {
    const update = () => setPaused(document.visibilityState === 'hidden')
    update()
    document.addEventListener('visibilitychange', update)
    return () => document.removeEventListener('visibilitychange', update)
  }, [])
  if (pathname?.startsWith('/admin')) return null
  return (
    <div className="orthodle-snowfall" aria-hidden="true" data-paused={paused}>
      {Array.from({ length: 36 }, (_, index) => (
        <span key={index} style={{
          left: `${(index * 47 + 13) % 100}%`,
          width: `${7 + (index % 5) * 2}px`,
          height: `${7 + (index % 5) * 2}px`,
          animationDuration: `${12 + (index % 9)}s`,
          animationDelay: `${-(index * 2.7)}s`,
          '--snow-drift': `${-45 + (index % 7) * 15}px`,
          '--snow-opacity': 0.5 + (index % 4) * 0.09,
        } as CSSProperties}>
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3">
            <path className="orthodle-snow-outline" d="M8 1v14M2 4l12 8M2 12l12-8M6 3l2 2 2-2M6 13l2-2 2 2" />
            <path d="M8 1v14M2 4l12 8M2 12l12-8M6 3l2 2 2-2M6 13l2-2 2 2" />
          </svg>
        </span>
      ))}
    </div>
  )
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
