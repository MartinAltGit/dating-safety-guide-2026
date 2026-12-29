# DateSafelyGuide affiliate rewiring

Local changes only; not deployed or pushed. Compared with /workspace/datesafelyguide-deploy/: 105 changed files: 102 modified, 3 added, 0 deleted, excluding this CHANGES.md.

## Changes
- api/go.js routes by offer, adds page/video/click tracking sub-IDs, preserves aff_sub5, applies the FMDA geographic fallback, and enforces cam and Girlfriend GPT guards. api/pb.js reads aff_sub3 before the legacy aff_sub.
- Navigation and sticky CTAs use mainstream dating links. Victim-help pages contain no affiliate offers. Cozy is not placed on any page.
- compare.html is now a mainstream dating-app finder. Its eight partner links use FMDA or WaysToMeet with compare-* tracking.
- cam.html and fullvideo/index.html now use tracked /go links. The cam guard accepts a cam.html referer or explicit p=cam or p=fullvideo. The 18+ labels and robots restrictions remain.
- Brand unified to DateSafelyGuide; URLs preserved.
- YouTube sameAs added to all 169 Organization schema objects. sitemap.html now has a footer with disclosure, privacy, and YouTube links.
- Both broken Match cancellation links now point to cancel/stop-charges.html.
- sitemap.xml adds affiliate-disclosure.html and privacy-policy.html and sets lastmod to 2026-12-29 for all 80 existing entries, all of which changed (82 total).
- Repaired three AI companion links whose tracking suffixes caused them to miss the Girlfriend GPT guard.
- Repaired 21 pre-existing malformed body tags that affected age gates, and a missing opening link on safety/index.html.
- Added disclosure and privacy pages and footer links.

## Verification
- Node tests (node --test tests/go.test.js): 31 passed, 0 failed.
- Link, HTML, victim-page, and affiliate checks: see below.

## Notes
- vercel.json currently redirects /cancel/stop-charges.html to /how-to-cancel-dating-apps.html. The requested path was used and vercel.json was left unchanged.
- cam.html now sends every click to the standard video cam destination, rather than switching social traffic to the posts destination.

```
HTML pages: 93 JSON-LD blocks: 246 Organization objects: 169
References: {'references': 7316, 'internal': 6815, 'file': 5950, 'redirect': 383}
Affiliate/go elements: 233 bad rel: 0
== victim pages
sextortion-help.html 0 
webcam-blackmail.html 0 
online-blackmail.html 0 
get-money-back-from-scam.html 0 
i-sent-money-to-a-scammer.html 0 
how-to-report-dating-scam.html 0 
report-dating-scammer.html 0 
what-is-sextortion.html 1 [(145, 'er. Someone appears on a dating video or a random cam chat, asks you to show yourself, records the window, then messages yo')]
senior-dating-scams.html 0 
elderly-scams.html 0 
```
