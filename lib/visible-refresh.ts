// Background reads run at most once per interval, never in a hidden tab or in parallel.
export function startVisibleRefresh(refresh: () => Promise<unknown>, intervalMs = 30 * 60_000) {
  let lastAttempt = Date.now()
  let running = false
  let disposed = false
  const check = async () => {
    if (disposed || running || document.visibilityState !== 'visible' || Date.now() - lastAttempt < intervalMs) return
    lastAttempt = Date.now()
    running = true
    try { await refresh() } catch { /* Callers retain their last data and surface load errors. */ }
    finally { running = false }
  }
  const timer = window.setInterval(check, intervalMs)
  window.addEventListener('focus', check)
  document.addEventListener('visibilitychange', check)
  return () => {
    disposed = true
    window.clearInterval(timer)
    window.removeEventListener('focus', check)
    document.removeEventListener('visibilitychange', check)
  }
}
