# Legal Copy Audit

Reviewed December 29, 2026 against the published account implementation and the scoped UI release. No user records, subscriptions, images or payment records were changed. This is an implementation audit, not a legal opinion.

The owner approved correcting factual mismatches while holding unverified claims. PDF internal implementation notes are not included on public pages.

## Nine Requested Checks

1. **Data/services:** Vercel Web Analytics is installed globally, in addition to Vercel hosting, Supabase and Stripe. Daily email uses Resend. Fonts are local files. Case submissions, survey answers, feedback messages, language, timezone, theme, signup source and reminder delivery metadata are also collected. Public copy now lists these categories and providers. No ad or dedicated error-tracking SDK was found in tracked dependencies or layout.
2. **Location/IP:** `app/api/visit/route.ts` saves city, region, country and timezone with the browser/account session identifier. Its insert does not save a raw IP. Account creation migrates anonymous visit records to the account identifier, so approximate location may become account-associated. Vercel and Stripe can process IP addresses; provider-side log settings/retention were not independently inspected. No claim of anonymous/unlinkable visits or absence of provider IP processing is published.
3. **Passwords:** Published `app/api/account/auth/route.ts` uses a unique random salt and scrypt, stores `password_hash` and `password_salt`, and does not contain a password logging call. Passwords are submitted over the sign-in request, not stored as plain-text account fields by this code. Unrelated in-progress account/security changes were excluded from this release. Database contents and provider logs were not inspected, so a blanket historical guarantee is held.
4. **Email/unsubscribe:** Resend is used. Production daily sends build a tokenized `/api/reminders/unsubscribe` URL; the template includes the link. That endpoint sets `active=false`. Test-send uses a non-destructive demonstration unsubscribe destination. No actual subscriber was unsubscribed and no email was sent for this audit; real mailbox delivery/end-to-end subscriber behavior is not claimed verified. Unsubscribe retains the saved subscription row, so the PDF's deletion implication was corrected.
5. **Deletion:** No complete account-and-related-record deletion workflow was found. Local stats reset only clears browser history. Account migration touches guesses, visits, feedback, submissions, survey responses, group ownership and memberships; messages can also contain identifiers. Provider/backups and older anonymous identifiers require additional review. Full deletion guarantees and automatic deletion statements are held; public copy provides a contact/request process without claiming automatic erasure. Build and test a scoped operator deletion workflow separately, including subscriptions, messages, memberships, aggregate effects and retained provider records.
6. **Trackers:** No advertising or cross-site tracking integration was found in tracked application code. Vercel describes Web Analytics as cookie-free and not capable of reconstructing browsing across websites. External image hosts and Stripe can process their own request data. The internal `doNotTrack` payload field comes from Orthodle's local storage exclusion setting, NOT `navigator.doNotTrack`; the site does not automatically honor the standard browser signal. Public copy makes this distinction accurately without promising an all-provider opt-out.
7. **Images:** A read-only inventory of 353 cases found external image URLs across 44 hosts, primarily Radiopaedia (175 references), Orthobullets (75), Postimg (28), AO Foundation (18), AAOS (6) and Google image thumbnails (6). Other hosts include Medbullets, Wikimedia, journal publishers and clinic/education sites. No images were downloaded or modified. A URL/credit is not a license audit; rights for each image remain unverified, so the PDF assertion that all are used under appropriate terms was replaced with a neutral rights/permission statement. Inventory counts are references, not necessarily unique images, and may change with the case catalog.
8. **Stripe:** Active checkout sends amount, product description and tip metadata to Stripe and requests customer creation. Orthodle sets a 24-hour signed HttpOnly checkout cookie containing checkout session ID, amount and expiry. Confirmation reads the Stripe session and returns only confirmation and amount. Browser session storage keeps the selected amount; local storage records tip dismissal/payment acknowledgement. The active tip flow does not insert a transaction ledger in Supabase and does not receive full card numbers. Stripe retains transaction/contact information; its own dashboard and retention settings were not audited. Dormant/untracked rewards/webhook code was excluded.
9. **Rewards:** Active tip checkout explicitly states tips unlock no features. Confirmation returns no entitlement. The public archive remains unrestricted by donor status. Dormant rewards/claim work remains untouched and unpublished. No paywall or donor advantage is introduced.

## Published Copy Adjustments

- Use the actual release date, December 29, 2026.
- Name Resend and Vercel Web Analytics and disclose additional collected categories.
- Clarify retained unsubscribe rows and local-only stats reset.
- Describe deletion requests without guaranteeing a verified complete deletion process.
- Distinguish Stripe-held transactions from Orthodle's temporary checkout binding.
- Avoid an unverified claim that every third-party image is correctly licensed.
- Keep the PDF's medical, affiliation, age, tip, contact and governing-law structure; clarify that tips are not tax-deductible charitable contributions.

## Sources

- Owner-provided `Orthodle privacy policy and terms.pdf`, pages 1-7.
- Tracked routes/components named above, `app/layout.tsx`, `lib/tip-checkout.ts`, `lib/utils.ts`, and the reminder send/template implementation.
- [Vercel Web Analytics privacy](https://vercel.com/docs/analytics/privacy-policy)
- [Stripe Privacy Center](https://stripe.com/legal/privacy-center)

## Still On Hold

Full deletion assurance; historical database/log password verification; actual provider retention/region configuration; per-image licenses; and real subscriber unsubscribe testing. No code or legal-copy change can by itself certify legal compliance. The owner should have qualified counsel review the policy and terms, especially liability, retention and international/privacy obligations.

## Subsequent Presentation Update

At the owner's request, the Privacy link inside the tip form was removed. Privacy and Terms remain accessible in the shared footer on the support page. New visits start with no amount selected; session-stored choices are used only to restore a canceled checkout amount. The footer now groups its utility links in a compact row, and the Interviews introduction separates purpose, process and fictional-case/image-credit disclosure without removing that disclosure.

The owner subsequently requested both Privacy and Terms directly below the tip submit button. They are now grouped in a centered, evenly spaced checkout legal navigation row; the shared footer links remain available too.
