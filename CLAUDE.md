# jeeva-portfolio-v2: context for Claude Code

Jeeva's portfolio site, https://jeevag.in. Built with Vite, React, TypeScript and Tailwind, and
hosted on Cloudflare Pages (production deploys from `main`). It also contains:

- **Contact form:** the Pages Function `functions/api/contact.ts` (logic in
  `server/contact.ts`). It checks Turnstile, then sends with Resend and Telegram.
- **Voice assistant widget:** `src/components/VoiceAssistant.tsx` and `src/lib/voice/*`. It is
  the browser side of the voice-agent backend.
- **Knowledge build:** `scripts/build-voice-knowledge.ts` generates
  `public/voice-knowledge.json` (git-ignored) from `src/data/portfolio.ts`, plus
  `knowledge/work.md` once it is reviewed. It runs before `dev` and `build`.
- **Work-knowledge pipeline:** `scripts/draft-work-knowledge.ts` drafts `knowledge/work.md` from
  Jeeva's ChatGPT and Claude exports. See `knowledge/README.md`.

Sibling repo: `C:\Jeeva_Personal\Development\voice-agent` (the backend; its CLAUDE.md has the
Cloud Run details). Workspace: `C:\Jeeva_Personal\Development\jeeva.code-workspace`.

## Rules (from Jeeva, always apply)

- **Never commit `image.png`** (untracked, his file).
- **Secrets:** never print or ask for secret values. `.dev.vars` and `.env.local` are git-ignored
  and his to fill in.
- Commit only when asked. Pushing to `main` deploys production: do it only when asked.
- Ask before changing anything outside the widget/backend scope of a task.
- The voice bot is public, and `voice-knowledge.json` is downloadable by anyone (`X-Robots-Tag:
  noindex` only keeps it out of search). Nothing private goes into the knowledge.
- For gcloud (backend) work: always `--configuration=personal --project=voice-agent-516609`,
  **never the `default` configuration** (his office account).

## How it connects to the backend

- **`VITE_VOICE_API_URL`** (Pages build variable, production) is
  https://voice-agent-94005200483.asia-south1.run.app. The same origin is in the `connect-src` of
  `public/_headers`. Without the variable the widget is hidden.
- **Turnstile:** `VITE_TURNSTILE_SITE_KEY` (public). The widget uses action `voice`, and the
  contact form has its own action. Secret keys are in Pages and on the backend.
- **Opening the panel** pings the backend's `/health` to wake Cloud Run. The response's
  `languages` sets the "Speak in …" line (English when absent). During a call the widget holds
  `/sessions/{id}/live` open.
- **Audio** is WebRTC; the bot relays through Cloudflare TURN (TLS 443). CSP doesn't govern
  WebRTC.
- **Knowledge:** the backend fetches https://jeevag.in/voice-knowledge.json at startup and daily.
  After the site changes, the backend picks up the new content at its next start or daily refresh.

## Branches

- `main`: production (Cloudflare Pages). Currently at 0e585c3.
- `voice-assistant`: the working branch. It is `main` plus the commit that adds this file, which
  hasn't been pushed. Its remote copy is behind.

## Run, test, build

```powershell
npm run dev                  # http://localhost:8080; also regenerates public/voice-knowledge.json
npm run build                # production build; fails if knowledge/work.md exists but isn't reviewed
npm run lint
npm run typecheck
npm run test:contact
npm run test:voice-knowledge
npm run test:voice-card
npx wrangler pages dev dist  # with the contact function (needs .dev.vars)
```

Rollback (production): Cloudflare Pages → Deployments → pick the previous deployment → Rollback,
then `git revert` on `main`.

## Pending tasks (as of 2026-12-04)

- **Rate-limit check:** Jeeva runs the X-Forwarded-For / per-IP check from the jeevag.in
  console (voice-agent DEPLOY.md "Verify"). Expected: 200, 200, 429.
- **Work knowledge:**
  1. Jeeva exports ChatGPT and Claude data to `C:\Jeeva_Personal\ai-exports\…`, outside every
     repo.
  2. `npm run work:draft -- --export "<folder>"`: a dry run with cost per model. Narrow it with
     `--exclude-keyword`, `--exclude-dates` and `--list`.
  3. Run it again with `--send`.
  4. He reviews and saves `knowledge/work.md` with `reviewed: true`. Commit only after his
     review. Then the backend needs commit 48ce497 deployed (see voice-agent CLAUDE.md).
- **GitHub repo for voice-agent:** pending; the backend has no remote yet.
- **Old copy of this repo:** `C:\Users\riyak\Downloads\jeeva-g-folio-stories-38-main\jeeva-g-folio-stories-38-main`
  is a leftover to delete (this folder is the real one).
