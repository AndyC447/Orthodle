# PDF Tip Jar And Stripe Hosted Checkout

## Current Implementation

The owner explicitly approved preparing Stripe hosted checkout. The public address remains `/support`.
This replaces the older static amount guide and multi-provider links on that page, not the dormant
rewards framework. Rewards remain paused, with no archive limits, paid badge or paywall.

Parts 1 and 2 of the provided brief are the design reference:

- The supplied SVG coin jar and exact fill formula, not a generic heart illustration.
- $3, $5, $10 and $25 preset buttons; $5 is selected initially. A custom USD amount clears the preset.
- Minimum $1, up to two decimal places, validated again on the server. The technical upper bound is
  99,999,999 cents, within the provider's eight-digit amount representation.
- Dynamic `Tip $5` button, the exact intro and error copy. The owner subsequently removed the
  checkout note and FAQ sections for a simpler page; this also applies to the thank-you state.
- Cartoon femur on the jar label; serif heading and reading text follow the existing site typography.
- Two-column donation panel on desktop and vertically stacked mobile design; shared fonts and themes.
- Compact gold card immediately after teaching/Case Stats and before replay/share actions, for both wins and misses. Not shown
  during play, in embedded examples or admin previews. Its `Not now` action hides it for 30 days and
  offers Undo. Browser storage failure falls back to the current visit. A verified paid return also
  hides it for 30 days. The provider cannot confirm a closed tab locally until the visitor returns.
- On mobile the small jar stays left of the copy and actions, rather than stacking above them.
  Similar-case and share actions use the same full-width, 40px-high, 12px-text button treatment.
- A footer support link independent of dismissal, hidden with the card until checkout is configured.
  It reads `Feeling generous? Support Orthodle!` on its own line between the disclaimer and email.
- Hidden `/admin` and `/groups` links were removed from the disclaimer. No case or image is modified.

The full missed-case review feature, content/licensing inventory, category/bot audit and comprehensive
admin authorization audit are separate tasks. This change does not claim they are completed.

## Private Deployment Settings

1. Complete Stripe account/payout setup directly with Stripe and use appropriate public Orthodle branding.
2. Set `STRIPE_SECRET_KEY` privately in the host. Start with a Stripe test key in local development
   or a protected Vercel preview. Standard (`sk_`) and restricted (`rk_`) secret keys are supported;
   publishable (`pk_`) keys are not. Production public checkout rejects test keys.
   Prefer a restricted key with Checkout Sessions write access (which includes read) for session
   creation and confirmation. Check Stripe request logs for any additional permissions required
   by the inline price/product and customer-creation options; do not grant unrelated full access.
3. Set a separate `TIP_CHECKOUT_SESSION_SECRET` of at least 32 characters, generated with a secure
   secret manager. Set canonical HTTPS `NEXT_PUBLIC_SITE_URL` (for example `https://orthodle.com`).
4. In Stripe Dashboard > Business > Customer emails, enable **Successful payments** and verify support
   contact details. Then set `STRIPE_TIP_RECEIPTS_ENABLED=true`. The thank-you copy promises email receipts,
   so readiness is deliberately blocked until the owner confirms this setting. Stripe test payments do
   not automatically send live receipt email; use Stripe's manual test-receipt tools.
5. Set `TIP_CHECKOUT_ENABLED=true` only for the test environment first, deploy, and test the full flow.
6. With the owner's approval, verify live checkout, amount/currency, cancel return, receipt and refund
   behavior. Production needs a live key. Enabling these settings is not permission to make a real charge.

The current local environment has no Stripe account connection. Checkout, the real case card and
footer support link therefore remain off. `/support/preview` can show the tip card during development
only, with an explicit preview notice; it never enables payments or exists as a production preview.

Old `NEXT_PUBLIC_SUPPORT_*_URL` values are retained as a separate optional link framework, but do not
activate this Stripe flow or its completion state. No new service has been connected, keys added,
payment made, provider email sent or database migration run in this work.

## Confirmation And Safety

- `/api/support/checkout` rechecks origin, body size, integer cents, minimum amount and request ID.
- Prices, currency, product description, mode and return addresses are generated on the server. Client
  return URLs, subscription choices or price IDs are not trusted.
- A stable idempotency key deduplicates retries; synchronous busy state and disabled controls stop
  ordinary duplicate clicks. A bounded local throttle is a best-effort backstop, not a distributed limit.
  Configure the host's shared rate/WAF protection before public launch if needed for abuse control.
- Card information is entered only on `checkout.stripe.com`. There is no card form or Stripe SDK in
  the browser. Stripe may offer eligible wallets through its hosted checkout.
- The server signs a short-lived HttpOnly/Secure/SameSite cookie binding this browser to the created
  session and amount. The return parameter alone cannot trigger a thank-you message.
- `/api/support/checkout/confirm` retrieves the session from Stripe and checks paid/complete status,
  amount, USD currency, payment mode, live/test mode, browser binding and Orthodle tip metadata.
- Only the confirmed amount is displayed. No customer email, card data, reward or entitlement is
  returned. There is no database or webhook requirement for this tip-only return confirmation.
- If verification fails, the page does not show payment success or suppress the case tip card.
- Cancel returns preserve the amount via browser state and the validated cancel-query value.
- All status and confirmation responses exclude secret keys. Payment/session responses are private,
  uncached and not logged with personal details.

## Verification

`node --test tests/tip-checkout.test.mjs tests/support.test.mjs tests/tip-jar.test.mjs`
checks parsing, SVG/form contracts, session signatures, checkout payloads, paid confirmation,
idempotency, pause/Undo behavior, launch gates and the continued rewards pause.

Sources: [Checkout creation](https://docs.stripe.com/api/checkout/sessions/create),
[session retrieval](https://docs.stripe.com/api/checkout/sessions/retrieve),
[receipts](https://docs.stripe.com/receipts), and
[idempotency](https://docs.stripe.com/api/idempotent_requests).
