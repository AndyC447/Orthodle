export const LEGAL_EFFECTIVE_DATE = 'December 29, 2026'

export type LegalSection = { title: string; paragraphs?: string[]; bullets?: string[] }

export const privacySections: LegalSection[] = [
  { title: 'What we collect', bullets: [
    'When you play: guesses, results, streaks and which cases you opened. We also count each browser once a day to measure visits.',
    'When you visit: page paths, browser and device details, language, timezone, theme and approximate location (city, region and country). Hosting and payment providers may process IP addresses and technical logs.',
    'When you sign up for the daily email: your email address, signup source, reminder preferences and delivery history.',
    'When you create a login or profile: your username, securely hashed password, display name, icon, progress and any groups you join.',
    'When you send feedback, submit a case, answer a survey or email us: what you send, associated browser or account identifiers, and your email address if you email us.',
    'When you leave a tip: Stripe holds the transaction and contact information. Orthodle receives the checkout session identifier, amount and payment status to confirm your tip. We never receive your full card number.',
    'When you follow a support link or view the tip page: we count these interactions using a pseudonymous browser identifier, event type and day. Repeat interactions from the same browser are counted once per event type per day; these are not verified counts of people or payments.',
  ], paragraphs: ['Please do not send us patient information or other health information.'] },
  { title: 'How we use it', bullets: [
    'Run the game, save your progress and show stats and leaderboards.',
    'Send the daily email if you asked for it.',
    'Process tips and answer messages.',
    'Understand how the site is used, fix problems and prevent abuse.',
  ] },
  { title: 'What other people can see', paragraphs: ['If you use groups, your display name, icon, group and scores can appear on public leaderboards. Choose a name you are comfortable sharing. We also publish overall totals, such as visits, guesses and top cities, that do not name anyone.'] },
  { title: 'Who we share it with', paragraphs: ['We do not sell your personal information, and we do not show ads. We share information only with:', 'Stripe handles payment details under its own privacy policy.'], bullets: [
    'Companies that help run the site: Vercel (hosting and Web Analytics), Supabase (database), Stripe (payments) and Resend (email delivery).',
    'Authorities or others, when the law requires it or to protect people, our rights or the site.',
    'A new operator, if Orthodle is ever transferred. This policy would continue to apply to your information.',
  ] },
  { title: 'Browser storage and tracking', paragraphs: [
    'Orthodle uses cookies or similar browser storage to remember your progress, settings, login and choices such as hiding the tip card. Clearing your browser data may erase progress that is not saved to a login. A temporary checkout cookie connects your browser to your Stripe checkout session.',
    'We do not use advertising trackers or track you across unrelated websites. The site does not automatically change its behavior in response to standard browser Do Not Track signals. Vercel Web Analytics provides separate, cookie-free traffic statistics.',
    'Some case images load directly from other websites, including Radiopaedia, Orthobullets, AO Foundation and other sources credited with cases. Links may also take you to other websites. Those sites can receive details such as your IP address and have their own policies.',
  ] },
  { title: 'How long we keep it', paragraphs: ['We keep information while it is needed to run the services described above. Unsubscribing stops daily emails but does not automatically erase the saved subscription record. Account, gameplay and feedback records are not automatically deleted when you stop using the site. Contact us with a deletion request. Payment providers may retain transaction records for legal, tax and accounting reasons.'] },
  { title: 'Your choices', bullets: [
    'Unsubscribe from the daily email using the link in any daily reminder.',
    'Reset saved stats on the stats page. This clears this browser\'s local history, not server-side records.',
    'Ask to see, correct or delete information by emailing contact@orthodle.com. Include your username if you have one. We may need to confirm the request is yours and identify the records involved. Some records may need to be retained for legal or security reasons.',
  ], paragraphs: ['Depending on where you live, you may have other privacy rights. Contact us and we will respond as the law requires.'] },
  { title: 'Visitors outside the United States', paragraphs: ['Your information may be stored and processed in the United States, where privacy laws may differ from those where you live.'] },
  { title: 'Children', paragraphs: ['Orthodle is not meant for children under 13, and we do not knowingly collect their information. If you think a child has given us information, email us so we can investigate and address it.'] },
  { title: 'Security', paragraphs: ['We take reasonable steps to protect your information, but no website is completely secure. Use a password you do not use anywhere else.'] },
  { title: 'Changes', paragraphs: ['If we change this policy, we will post the new version here and update the date above. We will post a notice on the site for important changes.'] },
  { title: 'Contact', paragraphs: ['Questions or requests: contact@orthodle.com'] },
]

export const termsSections: LegalSection[] = [
  { title: 'Not medical advice', paragraphs: ['Orthodle is for education and entertainment only. It is not medical advice, does not create a doctor and patient relationship, and should not be used to diagnose or treat anyone. Content may be simplified, incomplete, outdated or wrong. Always rely on qualified professionals, current guidelines and your own clinical training. In an emergency, call 911 or your local emergency number.'] },
  { title: 'No affiliation', paragraphs: ['Orthodle is an independent project. It is not affiliated with the publishers, websites or authors credited or linked on the site unless we say so.'] },
  { title: 'About the cases', paragraphs: ['Case vignettes are written for teaching. They are not descriptions of real patients, and any resemblance to a real person is unintended.'] },
  { title: 'Using the site', paragraphs: ['You must be at least 13 to use Orthodle. Please do not:', 'Keep your password private. You are responsible for activity under your login. We may remove content, names, groups or accounts that break these terms.'], bullets: [
    'Post or send patient information, or anything unlawful, abusive or misleading.',
    'Use a name or group name that impersonates or harasses someone.',
    'Copy cases in bulk, use bots or automated tools to collect content, or manipulate scores.',
    'Try to break, overload or gain unauthorized access to the site.',
  ] },
  { title: 'Tips', bullets: [
    'Tips are optional, one time payments that support the site. They do not unlock features, content or advantages.',
    'Tips are not charitable donations and are not tax deductible as charitable contributions.',
    'Stripe processes payments under its own terms.',
    'Tips are generally final. If you tipped by mistake or see a charge you do not recognize, email contact@orthodle.com and we will try to help.',
  ] },
  { title: 'Content and images', paragraphs: ['The Orthodle name, design, original case text and software belong to Orthodle. You may use the site for personal learning and share links to it. Ask us before copying or republishing our original content.', 'Images and other third party material belong to their owners and remain subject to their rights and applicable terms. A credit does not transfer permission to reuse that material. Check the original source before reusing it.'] },
  { title: 'Image credit and removal requests', paragraphs: ['If you own something on Orthodle and want it credited differently or removed, email contact@orthodle.com with:', 'We will review requests promptly and remove material where appropriate.'], bullets: [
    'The page address or case date, and which image or text you mean.',
    'Your name, contact details and connection to the material.',
    'What you would like us to do.',
  ] },
  { title: 'Feedback', paragraphs: ['If you send us suggestions, we may use them to improve Orthodle without owing you payment.'] },
  { title: 'Links to other sites', paragraphs: ['We link to other websites for reference. We do not control them and are not responsible for their content.'] },
  { title: 'No warranties', paragraphs: ['Orthodle is provided "as is" and "as available," without warranties of any kind, to the fullest extent the law allows. We do not promise that the site will be accurate, error free or always available, or that progress and streaks will never be lost.'] },
  { title: 'Limit of liability', paragraphs: ['To the fullest extent the law allows, Orthodle and its creator are not liable for indirect, incidental, special or consequential damages, or for decisions made using the site. Our total liability for any claim will not exceed the greater of $50 or the amount you tipped in the 12 months before the claim. Some places do not allow these limits, so they may not all apply to you.'] },
  { title: 'Changes', paragraphs: ['We may change or end the site, or update these terms, at any time. We will post new terms here with a new date. Changes apply from that date forward.'] },
  { title: 'Governing law', paragraphs: ['California law applies to these terms, except where the law of your home requires otherwise. If one part of these terms cannot be enforced, the rest still applies.'] },
  { title: 'Contact', paragraphs: ['contact@orthodle.com'] },
]
