'use client'

import { useEffect, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'

const COLORS = ['#e6bd64', '#f5dc9b', '#2f8060', '#a6d3ba', '#d78365', '#fff5d8']
const PIECES = Array.from({ length: 210 }, (_, i) => ({
  left: `${(i * 47.31) % 100}%`,
  background: COLORS[i % COLORS.length],
  width: `${6 + i % 6}px`,
  height: `${9 + i % 8}px`,
  animationDelay: `${Math.floor(i / 70) * .6 + (i % 70) * .007}s`,
  animationDuration: `${2.4 + (i % 11) * .1}s`,
  '--tip-drift': `${((i * 37) % 240) - 120}px`,
  '--tip-spin': `${(i % 2 ? -1 : 1) * (360 + i % 5 * 180)}deg`,
} as CSSProperties))

export function TipThankYouCelebration() {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (motion.matches) return
    setVisible(true)
    const stop = () => setVisible(false)
    const timeout = window.setTimeout(stop, 6000)
    motion.addEventListener('change', stop)
    return () => { window.clearTimeout(timeout); motion.removeEventListener('change', stop) }
  }, [])

  if (!visible) return null
  return createPortal(<div className="tip-celebration" aria-hidden="true">
    <div className="tip-celebration-glow" />
    {PIECES.map((style, i) => <span key={i} className={`tip-celebration-piece${i % 11 === 0 ? ' tip-celebration-star' : ''}`} style={style} />)}
  </div>, document.body)
}
