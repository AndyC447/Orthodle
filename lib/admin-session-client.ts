let restoring: Promise<boolean> | null = null

export function restoreAdminSession() {
  if (restoring) return restoring
  restoring = (async () => {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 10_000)
    try {
      const current = await fetch('/api/admin-login', { cache: 'no-store', signal: controller.signal })
      if (current.ok) return true
      const password = window.sessionStorage.getItem('orthodle_admin_password')
      if (!password) return false
      // Upgrade an already-unlocked tab without another password prompt.
      const response = await fetch('/api/admin-login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }), cache: 'no-store', signal: controller.signal,
      })
      return response.ok
    } finally {
      clearTimeout(timer)
    }
  })().catch(() => false).then(unlocked => {
    try {
      if (unlocked) window.sessionStorage.setItem('orthodle_admin_unlocked', 'true')
      else window.sessionStorage.removeItem('orthodle_admin_unlocked')
    } catch {}
    return unlocked
  }).finally(() => { restoring = null })
  return restoring
}

export async function fetchAdmin(url: string, init: RequestInit) {
  const response = await fetch(url, init)
  if (response.status !== 401 || !await restoreAdminSession()) return response
  return fetch(url, init)
}
