export const TIP_PRESETS = [300, 500, 1000, 2500] as const
export const DEFAULT_TIP_CENTS = 500
export const MAX_TIP_CENTS = 99_999_999

export function validTipCents(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 100 && value <= MAX_TIP_CENTS
}

export function parseTipDollars(value: string): number | null {
  if (!/^\d{1,6}(?:\.\d{0,2})?$/.test(value.trim())) return null
  const [whole, fraction = ''] = value.trim().split('.')
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'))
  return validTipCents(cents) ? cents : null
}

export function formatTipAmount(cents: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD',
    minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 }).format(cents / 100)
}

export function tipJarLevel(amountDollars: number) {
  const fill = amountDollars > 0 ? Math.min(0.94, 0.2 + 0.23 * Math.log(1 + amountDollars)) : 0.12
  return Math.round(256 - 198 * fill)
}

export function restoreTipSelection(saved: unknown, canceledCents: unknown = null): { preset: number | null; custom: string } {
  const value = saved as { preset?: unknown; custom?: unknown } | null
  const custom = value?.preset === null && typeof value.custom === 'string' && value.custom.length <= 12 ? value.custom : null
  if (validTipCents(canceledCents)) {
    if (custom !== null && parseTipDollars(custom) === canceledCents) return { preset: null, custom }
    return TIP_PRESETS.includes(canceledCents as typeof TIP_PRESETS[number])
      ? { preset: canceledCents, custom: '' } : { preset: null, custom: (canceledCents / 100).toFixed(2) }
  }
  if (custom !== null) return { preset: null, custom }
  if (TIP_PRESETS.includes(value?.preset as typeof TIP_PRESETS[number])) return { preset: value!.preset as number, custom: '' }
  return { preset: DEFAULT_TIP_CENTS, custom: '' }
}
