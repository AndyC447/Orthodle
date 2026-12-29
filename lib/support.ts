export type SupportProvider = 'stripe' | 'paypal' | 'venmo' | 'cashapp' | 'kofi' | 'buymeacoffee'
export type SupportConfig = Partial<Record<SupportProvider, string>>
export type SupportOption = {
  provider: SupportProvider
  label: string
  detail: string
  url: string
}

export function readSupportConfig(): SupportConfig {
  // Public payment links only, never API keys. Explicit names allow Next to inline them in client entry points.
  return {
    stripe: process.env.NEXT_PUBLIC_SUPPORT_STRIPE_URL,
    paypal: process.env.NEXT_PUBLIC_SUPPORT_PAYPAL_URL,
    venmo: process.env.NEXT_PUBLIC_SUPPORT_VENMO_URL,
    cashapp: process.env.NEXT_PUBLIC_SUPPORT_CASHAPP_URL,
    kofi: process.env.NEXT_PUBLIC_SUPPORT_KOFI_URL,
    buymeacoffee: process.env.NEXT_PUBLIC_SUPPORT_BUYMEACOFFEE_URL,
  }
}

export function validateSupportUrl(provider: SupportProvider, value?: string): string | null {
  if (!value?.trim() || value.length > 2048) return null
  try {
    const url = new URL(value.trim())
    if (url.protocol !== 'https:' || url.username || url.password || url.port || url.hash) return null
    const host = url.hostname.toLowerCase()
    let valid = false
    if (provider === 'stripe') {
      valid = host === 'buy.stripe.com' && /^\/[a-zA-Z0-9_]+\/?$/.test(url.pathname)
      if (process.env.NODE_ENV === 'production' && url.pathname.startsWith('/test_')) return null
    } else if (provider === 'paypal') {
      valid = ((host === 'paypal.me' || host === 'www.paypal.me') && /^\/[a-zA-Z0-9._-]+\/?$/.test(url.pathname)) ||
        ((host === 'paypal.com' || host === 'www.paypal.com') && /^\/(paypalme|ncp\/payment)\/[a-zA-Z0-9._-]+\/?$/.test(url.pathname))
    } else if (provider === 'venmo') {
      valid = ['venmo.com', 'www.venmo.com', 'account.venmo.com'].includes(host) &&
        (/^\/u\/[a-zA-Z0-9_-]+\/?$/.test(url.pathname) ||
          (url.pathname === '/code' && /^\d+$/.test(url.searchParams.get('user_id') || '')))
    } else if (provider === 'cashapp') {
      valid = host === 'cash.app' && /^\/\$[a-zA-Z0-9]{1,20}\/?$/.test(url.pathname) && /[a-zA-Z]/.test(url.pathname.slice(2))
    } else if (provider === 'kofi') {
      valid = ['ko-fi.com', 'www.ko-fi.com'].includes(host) && /^\/[a-zA-Z0-9_]+\/?$/.test(url.pathname) &&
        !['account', 'home', 'login', 'signup', 'settings'].includes(url.pathname.split('/')[1].toLowerCase())
    } else if (provider === 'buymeacoffee') {
      valid = ['buymeacoffee.com', 'www.buymeacoffee.com'].includes(host) && /^\/[a-zA-Z0-9_]+\/?$/.test(url.pathname) &&
        !['about', 'app', 'dashboard', 'explore', 'login', 'signup', 'settings'].includes(url.pathname.split('/')[1].toLowerCase())
    }
    return valid ? url.href : null
  } catch {
    return null
  }
}

export function getSupportOptions(config = readSupportConfig()): SupportOption[] {
  const providers: Array<Omit<SupportOption, 'url'>> = [
    { provider: 'stripe', label: 'Card or wallet', detail: 'Apple Pay / Google Pay where available' },
    { provider: 'paypal', label: 'PayPal', detail: 'Continue with PayPal' },
    { provider: 'venmo', label: 'Venmo', detail: 'Continue with Venmo' },
    { provider: 'cashapp', label: 'Cash App', detail: 'Continue with Cash App' },
    { provider: 'kofi', label: 'Ko-fi', detail: 'One-time support through Ko-fi' },
    { provider: 'buymeacoffee', label: 'Buy Me a Coffee', detail: 'One-time support, no account required' },
  ]
  return providers.flatMap(option => {
    const url = validateSupportUrl(option.provider, config[option.provider])
    return url ? [{ ...option, url }] : []
  })
}

export function getPrimarySupportOption(options: SupportOption[]): SupportOption | undefined {
  const priority: SupportProvider[] = ['stripe', 'buymeacoffee', 'kofi', 'paypal', 'venmo', 'cashapp']
  return priority.map(provider => options.find(option => option.provider === provider)).find(Boolean)
}
