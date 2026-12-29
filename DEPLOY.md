# DateSafelyGuide — deploy snapshot

Updated 2026-09-13 (Europe/Skopje): **Cam intent rewrite** of `cam.html` (YT soft traffic → Cam CPA).
Synced from `dating-safety-guide-2026` branch `fix/cam-intent-rewrite` (commit 05f26c6).

**Owner:** Bob. Live host: `www.datesafelyguide.com` (Hermes Vercel / hermeskrismartin).

## Preferred ship path (cam.html only)

Merge PR: https://github.com/MartinAltGit/dating-safety-guide-2026/pull/19  
GitHub → Vercel production on `MartinAltGit/dating-safety-guide-2026` master.

Independent of skipped PR #18 (sitewide CTA `/go` retarget).

## Manual fallback (Hermes account)

```bash
cd /workspace/datesafelyguide-deploy
# vercel link once (pick hermeskrismartin / datesafelyguide-*)
vercel --prod
```

Do **not** deploy an incomplete tree. Env vars already on live project: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SITE_NAME`.

## Post-deploy verify (cam intent)

```bash
curl -sI 'https://www.datesafelyguide.com/cam.html' | head -5   # 200
curl -sL 'https://www.datesafelyguide.com/cam.html' | grep -o 'Curious about live video chat'
curl -sL 'https://www.datesafelyguide.com/cam.html' | grep -o 'Continue to live video chat'
curl -sL 'https://www.datesafelyguide.com/cam.html' | grep -E 'target=videouploads|target=posts'
```

## Related (still open / skipped)

- PR #18 sitewide CTA retarget: https://github.com/MartinAltGit/dating-safety-guide-2026/pull/18 (Kris skipped; do not block cam.html on it)
