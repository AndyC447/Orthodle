export function isChristmasSeason(date = new Date()) {
  return (date.getMonth() === 11 && date.getDate() >= 20) ||
    (date.getMonth() === 0 && date.getDate() === 1)
}

export const CHRISTMAS_THEME_BOOTSTRAP_SCRIPT = `
  document.documentElement.dataset.holiday = (${isChristmasSeason.toString()})() ? 'christmas' : 'none';
`

export function startChristmasThemeClock() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return () => {}
  let timer: number | undefined
  const refresh = () => {
    if (timer !== undefined) window.clearTimeout(timer)
    const now = new Date()
    document.documentElement.dataset.holiday = isChristmasSeason(now) ? 'christmas' : 'none'
    const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
    timer = window.setTimeout(refresh, nextMidnight.getTime() - now.getTime() + 100)
  }
  const visible = () => { if (document.visibilityState === 'visible') refresh() }
  refresh()
  window.addEventListener('focus', refresh)
  window.addEventListener('pageshow', refresh)
  document.addEventListener('visibilitychange', visible)
  return () => {
    window.clearTimeout(timer)
    window.removeEventListener('focus', refresh)
    window.removeEventListener('pageshow', refresh)
    document.removeEventListener('visibilitychange', visible)
  }
}
