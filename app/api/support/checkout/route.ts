import { NextResponse } from 'next/server'
import { AccountError, accountErrorResponse, privateHeaders, readAccountJson, requestAddress, requireSameOrigin } from '@/lib/account-session'
import { validTipCents } from '@/lib/tip-amount'
import { allowTipCheckout, createTipCheckoutParams, signTipCheckout, stripeTipRequest, TIP_CHECKOUT_COOKIE, TIP_CHECKOUT_ERROR, tipCheckoutConfig, tipCookieOptions, tipIdempotencyKey } from '@/lib/tip-checkout'

export async function POST(req: Request) {
  try {
    requireSameOrigin(req)
    const body = await readAccountJson(req)
    if (!validTipCents(body?.amountCents)) throw new AccountError('Enter an amount of $1 or more.', 400)
    if (typeof body?.requestId !== 'string' || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(body.requestId)) {
      throw new AccountError(TIP_CHECKOUT_ERROR, 400)
    }
    const config = tipCheckoutConfig()
    if (!config) throw new AccountError('Checkout is being set up. Please check back soon.', 503)
    if (!allowTipCheckout(requestAddress(req))) throw new AccountError('Please wait a few minutes before trying again.', 429)
    const session = await stripeTipRequest('', config, createTipCheckoutParams(body.amountCents, config.site), tipIdempotencyKey(body.requestId, body.amountCents, config.secret))
    const destination = new URL(session.url)
    if (destination.protocol !== 'https:' || destination.hostname !== 'checkout.stripe.com' || !/^cs_/.test(session.id || '') || session.livemode !== config.live) throw new Error('Invalid checkout')
    const response = NextResponse.json({ url: destination.href }, { headers: privateHeaders })
    response.cookies.set(TIP_CHECKOUT_COOKIE, signTipCheckout({ sessionId: session.id, amountCents: body.amountCents, expires: Date.now() + 86400_000 }, config.secret), tipCookieOptions())
    return response
  } catch (error) {
    return accountErrorResponse(error instanceof AccountError ? error : new AccountError(TIP_CHECKOUT_ERROR, 503))
  }
}
