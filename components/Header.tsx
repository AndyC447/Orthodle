'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Heart, Mail, Menu, Moon, Sun } from 'lucide-react'
import { ArcadeModeToggle } from '@/components/ArcadeModeToggle'
import { DailyEmailDialog } from '@/components/DailyEmailDialog'
import { SupportTrackedLink } from '@/components/SupportTrackedLink'

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [dailyEmailOpen, setDailyEmailOpen] = useState(false)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  const [theme, setTheme] = useState<'light' | 'dark'>('light')

  const pathname = usePathname()
  const THEME_STORAGE_KEY = 'orthodle_theme'

  const IMPACT_VISITED_STORAGE_KEY = 'orthodle_visited_impact_page_v1'

  const showPlayLink = pathname !== '/'

  const dateStr = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).toUpperCase()

  useEffect(() => {
    const savedTheme =
      (window.localStorage.getItem(THEME_STORAGE_KEY) as 'light' | 'dark' | null) || 'light'
    setTheme(savedTheme)
    document.documentElement.dataset.theme = savedTheme

  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') return
    if (pathname !== '/impact') return
    window.localStorage.setItem(IMPACT_VISITED_STORAGE_KEY, '1')
  }, [pathname])

  function toggleTheme() {
    const nextTheme = theme === 'dark' ? 'light' : 'dark'
    setTheme(nextTheme)
    document.documentElement.dataset.theme = nextTheme
    window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme)
  }

  useEffect(() => {
    if (!menuOpen) return
    function dismissOnOutsidePress(event: PointerEvent) {
      if (event.target instanceof Node && !menuRef.current?.contains(event.target)) {
        setMenuOpen(false)
      }
    }
    function dismissOnEscape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setMenuOpen(false)
      menuButtonRef.current?.focus({ preventScroll: true })
    }
    document.addEventListener('pointerdown', dismissOnOutsidePress)
    document.addEventListener('keydown', dismissOnEscape)
    return () => {
      document.removeEventListener('pointerdown', dismissOnOutsidePress)
      document.removeEventListener('keydown', dismissOnEscape)
    }
  }, [menuOpen])

  function handleHomeClick() {
    if (typeof window === 'undefined') return
    window.dispatchEvent(new CustomEvent('orthodle:go-home'))
    if (pathname === '/') {
      setMenuOpen(false)
    }
  }

  return (
    <header className={`${pathname.startsWith('/admin') ? '' : 'orthodle-public-header '}sticky top-0 z-40 border-b border-[#e5dfd3]/90 bg-[#f7f4ee]/92 backdrop-blur-xl supports-[backdrop-filter]:bg-[#f7f4ee]/82`}>
      <div className="orthodle-header-inner relative mx-auto flex max-w-5xl items-center justify-between px-4 py-2.5 sm:px-6 sm:py-3">
        <Link
          href="/"
          onClick={handleHomeClick}
          className="text-[#102018]"
        >
          <div className="relative flex items-center gap-2">
            <span aria-hidden="true" className="orthodle-wordmark-dot text-[1.05rem]">●</span>
            <span className="orthodle-wordmark">Orthodle</span>
          </div>
        </Link>

        <div className="pointer-events-none absolute left-1/2 hidden -translate-x-1/2 text-center text-[10px] uppercase tracking-[0.24em] text-[#7a857c] md:block">
          {dateStr}
        </div>

        <div className="flex items-center gap-2">

          <div
            ref={menuRef}
            className="relative -m-2 p-2"
          >
          <button
            ref={menuButtonRef}
            type="button"
            aria-expanded={menuOpen}
            aria-label="Open navigation menu"
            onClick={() => setMenuOpen(prev => !prev)}
            className={`orthodle-ui-icon-button flex h-10 w-10 items-center justify-center ${
              theme === 'dark'
                ? 'border-[#33453c] bg-[#18241f] text-[#f4efe6] hover:bg-[#1d2a24]'
                : 'border-[#ded7ca] bg-white text-[#102018] hover:bg-[#fbfaf7]'
            }`}
          >
            <Menu className="h-[18px] w-[18px]" strokeWidth={2.2} />

          </button>

          {menuOpen && (
            <div
              className={`orthodle-ui-panel fixed left-4 right-4 top-[66px] z-50 max-h-[calc(100dvh-80px)] overflow-y-auto overscroll-contain sm:absolute sm:left-auto sm:right-0 sm:top-[calc(100%+8px)] sm:min-w-[170px] ${
                theme === 'dark'
                  ? 'border-[#33453c] bg-[#18241f]'
                  : 'border-[#e7e1d6] bg-white'
              }`}
            >
              <div className="p-2">
                <Link
                  href="/groups"
                  onClick={() => setMenuOpen(false)}
                  className={`orthodle-ui-menu-item block ${
                    theme === 'dark'
                      ? 'text-[#f4efe6] hover:bg-[#213129]'
                      : 'text-[#102018] hover:bg-[#fbfaf7]'
                  }`}
                >
                  Groups
                </Link>
                {showPlayLink && (
                  <Link
                    href="/"
                    onClick={() => setMenuOpen(false)}
                    className={`orthodle-ui-menu-item block ${
                      theme === 'dark'
                        ? 'text-[#f4efe6] hover:bg-[#213129]'
                        : 'text-[#102018] hover:bg-[#fbfaf7]'
                    }`}
                  >
                    Play
                  </Link>
                )}
                <Link
                  href="/stats"
                  onClick={() => setMenuOpen(false)}
                  className={`orthodle-ui-menu-item block ${
                    theme === 'dark'
                      ? 'text-[#f4efe6] hover:bg-[#213129]'
                      : 'text-[#102018] hover:bg-[#fbfaf7]'
                  }`}
                >
                  Stats
                </Link>
                <Link
                  href="/archive"
                  onClick={() => setMenuOpen(false)}
                  className={`orthodle-ui-menu-item block ${
                    theme === 'dark'
                      ? 'text-[#f4efe6] hover:bg-[#213129]'
                      : 'text-[#102018] hover:bg-[#fbfaf7]'
                  }`}
                >
                  Archive
                </Link>

                {!pathname.startsWith('/admin') && (
                  <div className="mt-1 border-t pt-1" style={{ borderColor: 'var(--line)' }}>
                    <SupportTrackedLink
                      href="/support"
                      onClick={() => setMenuOpen(false)}
                      aria-current={pathname === '/support' ? 'page' : undefined}
                      className={`orthodle-ui-menu-item support-menu-link ${
                        theme === 'dark'
                          ? 'text-[#f4efe6] hover:bg-[#213129]'
                          : 'text-[#102018] hover:bg-[#fbfaf7]'
                      }`}
                    >
                      <span>Support Orthodle</span>
                      <Heart size={15} className="shrink-0" strokeWidth={2} aria-hidden="true" />
                    </SupportTrackedLink>
                  </div>
                )}

                {!pathname.startsWith('/admin') && (
                  <button
                    type="button"
                    aria-haspopup="dialog"
                    onClick={() => {
                      setMenuOpen(false)
                      setDailyEmailOpen(true)
                    }}
                    className={`orthodle-ui-menu-item text-left ${
                      theme === 'dark'
                        ? 'text-[#f4efe6] hover:bg-[#213129]'
                        : 'text-[#102018] hover:bg-[#fbfaf7]'
                    }`}
                  >
                    <span>Daily email</span>
                    <Mail size={15} aria-hidden="true" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    toggleTheme()
                    setMenuOpen(false)
                  }}
                  className={`orthodle-ui-menu-item flex w-full text-left ${
                    theme === 'dark'
                      ? 'text-[#f4efe6] hover:bg-[#213129]'
                      : 'text-[#102018] hover:bg-[#fbfaf7]'
                  }`}
                >
                  <span>{theme === 'dark' ? 'Light mode' : 'Night mode'}</span>
                  {theme === 'dark' ? (
                    <Sun className="h-[15px] w-[15px]" strokeWidth={2} />
                  ) : (
                    <Moon className="h-[15px] w-[15px]" strokeWidth={2} />
                  )}
                </button>
                <ArcadeModeToggle onToggle={() => setMenuOpen(false)}
                  className={`orthodle-ui-menu-item flex w-full text-left ${
                    theme === 'dark'
                      ? 'text-[#f4efe6] hover:bg-[#213129]'
                      : 'text-[#102018] hover:bg-[#fbfaf7]'
                  }`}
                />
              </div>
            </div>
          )}
        </div>
        </div>
      </div>
      {dailyEmailOpen && (
        <DailyEmailDialog
          sourcePath={pathname}
          returnFocusRef={menuButtonRef}
          onDismiss={() => setDailyEmailOpen(false)}
        />
      )}
    </header>
  )
}
