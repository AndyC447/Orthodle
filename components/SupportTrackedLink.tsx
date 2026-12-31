'use client'

import Link from 'next/link'
import type { ComponentProps } from 'react'
import { recordSupportClick } from '@/lib/support-analytics-client'

export function SupportTrackedLink({ onClick, ...props }: ComponentProps<typeof Link>) {
  return <Link {...props} onClick={event => {
    onClick?.(event)
    if (!event.defaultPrevented) recordSupportClick()
  }} />
}
