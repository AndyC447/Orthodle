import { NextResponse } from 'next/server'
import { AccountError, accountErrorResponse, privateHeaders, readAccountJson, requireSameOrigin } from '@/lib/account-session'
import { isConfirmedTip, readTipCheckout, stripeTipRequest, tipCheckoutConfig } from '@/lib/tip-checkout'

export async function POST(req: Request) {
  try {
    requireSameOrigin(req)
    const body = await readAccountJson(req)
    const config = tipCheckoutConfig()
    const binding = config && readTipCheckout(req, config.secret)
    if (!binding || (body?.sessionId !== undefined && body.sessionId !== binding.sessionId)) {
      return NextResponse.json({ confirmed: false }, { headers: privateHeaders })
    }
    const session = await stripeTipRequest(`/${encodeURIComponent(binding.sessionId)}`, config)
    if (!isConfirmedTip(session, binding, config.live)) return NextResponse.json({ confirmed: false }, { headers: privateHeaders })
    // Return no email, customer identity, card details, reward or entitlement.
    return NextResponse.json({ confirmed: true, amountCents: binding.amountCents }, { headers: privateHeaders })
  } catch (error) {
    return accountErrorResponse(error instanceof AccountError ? error : new AccountError('Could not confirm your tip yet. Please try again.', 503))
  }
}
