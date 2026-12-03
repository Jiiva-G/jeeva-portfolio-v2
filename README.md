# Jeeva G — AI/ML Software Developer

A scroll-driven 3D portfolio. Scrolling flies a camera through one continuous 3D world: the portrait core → capability ecosystem → Wayfinder's AR navigation city → Alpha Voice's real-time audio pipeline → Petition Autofill's browser form → the SSO identity constellation → stobay.ai's RAG pipeline → satellite globe and flood-mapping terrain → technology constellation → career timeline → back to the core. All real content lives in semantic HTML on top, and works on its own without WebGL.

## Run

```sh
npm install
npm run dev       # http://localhost:8080
npm run build     # production build → dist/
npm run preview   # serve the production build
npm run lint
```

Append `?2d` to the URL to preview the non-WebGL fallback.

## Where things live

| Path | What |
| --- | --- |
| `src/data/portfolio.ts` | **All content** — profile, links, capabilities, systems (with company attribution, links and in-progress work), stack, experience, education. Edit here; nothing is duplicated elsewhere. |
| `src/lib/sceneStore.ts` | `STAGES` — the order of the 3D journey — and `VIEW_SHIFT`, which also decides which side each system's text sits on. A system's `stage` must increase down the page. |
| `src/components/scenes/` | One component per scene (Hero, Capability, Systems, Stack, Experience, Contact). Each block declares the 3D `stage` it shows. |
| `src/components/three/sceneData.ts` | Where each scene lives in the world and the layout of its objects. |
| `src/components/three/cameraPath.ts` | Camera choreography: keyframes per stage and the off-axis framing beside the text. |
| `src/components/three/formations.ts` | Connective particle formations per stage. |
| `src/components/three/objects/` | One component per 3D environment (portrait core, RAG pipeline, geo, navigation, audio, timeline…). |
| `src/components/three/World.tsx` | Camera rig, particle morphing, lights and scene assembly. |
| `public/profile/` | Portrait (WebP 1024/640 + JPEG fallback). Replace these files to update the photo. |
| `public/projects/alpha-vision-cctv.webp` | Alpha Vision's camera view, shown in an HTML monitoring panel (`src/components/VisionPanel.tsx`) beside the project text. A **reference frame**, not application output: [Pexels photo 2425131](https://www.pexels.com/photo/2425131/) by Luis Quintero (Pexels License), cropped and graded as CCTV, with the person boxes and track IDs Alpha Vision's detector (YOLO11m + ByteTrack) produced on it. |
| `src/components/SceneLayer.tsx` | WebGL detection, lazy loading, error boundary and 2D fallback. |
| `src/hooks/useSceneScroll.ts` | Converts scroll position into the continuous stage value. |

## Behaviour notes

- **Performance** — three.js is code-split and loaded after first paint. Particle count, pixel ratio and antialiasing drop on touch / low-memory devices.
- **Reduced motion** — the canvas renders only on scroll (no idle animation), the custom cursor and parallax are disabled, and CSS / framer-motion animations are minimised.
- **Fallback** — if WebGL is unavailable, fails to load, or the context is lost, a static 2D backdrop replaces it; content and navigation are unaffected.
- **Resume download** — set `profile.resumeUrl` in `src/data/portfolio.ts` to a PDF in `public/` to show a Resume button in the hero.

## Deploy (Cloudflare Pages)

The site is hosted on Cloudflare Pages at jeevag.in. Build command `npm run build`, build output directory `dist`. Pages picks up the `functions/` directory automatically and serves it as Pages Functions (the contact form's `/api/contact`). `public/_redirects` handles client-side routes. `public/_headers` sets long-lived caching for hashed assets, and it is the single source of the site's security headers, including the Content-Security-Policy. Set the secrets and variables listed under [Contact form](#contact-form) in the Pages project settings. If the site URL changes, update the canonical / Open Graph URLs in `index.html`, `public/robots.txt` and `public/sitemap.xml`.

## Contact form

"Get in touch" (and the Contact orbital node) open a form that posts to `POST /api/contact`, a Cloudflare Pages Function (`functions/api/contact.ts` → `server/contact.ts`). The server checks origin, method, content type and size, validates the fields (`shared/contact.ts`), verifies Cloudflare Turnstile, then sends the message by email (Resend) and to Telegram.

| Name | Kind | Where |
| --- | --- | --- |
| `RESEND_API_KEY` | secret | Pages → Settings → Variables and Secrets (encrypted) |
| `TELEGRAM_BOT_TOKEN` | secret | same |
| `TURNSTILE_SECRET_KEY` | secret | same |
| `TELEGRAM_CHAT_ID` | variable | same |
| `CONTACT_TO_EMAIL` | variable (defaults to the fixed recipient) | same |
| `MAIL_FROM_EMAIL` | variable (defaults to `Jeeva Portfolio <contact@notify.jeevag.in>`) | same |
| `VITE_TURNSTILE_SITE_KEY` | public, build-time | Pages build variables (or `.env.local` locally) |

Local development: copy `.dev.vars.example` → `.dev.vars` and `.env.example` → `.env.local` (both git-ignored), `npm run build`, then `npx wrangler pages dev dist`. Tests: `npm run test:contact` (providers mocked) and `npm run typecheck`.

## Voice assistant

A floating "Talk to my AI assistant" button on every scene (it steps aside while the Contact section,
which has its own "Or talk to my AI assistant" link, is on screen) opens a small voice panel:
consent text, Turnstile (action `voice`), then a WebRTC call to the separate `voice-agent` backend,
with listening/speaking states, a countdown, mute and End. Voice only: no transcripts or captions.
When the visitor leaves a message, the details appear as an editable card (`src/lib/voice/card.ts`
validates the email/phone before Confirm is enabled; the backend checks again). Only Confirm sends
the message. If the call's time runs out while the card is open, the card stays for 60 more seconds.

- `src/components/VoiceAssistant.tsx`: launcher and panel.
- `src/lib/voice/call.ts`: a small dependency-free WebRTC client for the backend (Pipecat
  SmallWebRTC + RTVI). Pipecat's own browser transport loads a script from Daily's CDN at runtime,
  which this site's CSP doesn't allow, so this replaces it. Loaded only when a visitor presses Start.
- `src/lib/voice/config.ts`: API URL, consent text, the open-panel event.
- `src/lib/voice/card.ts`: card fields and validation. Tests: `npm run test:voice-card`.
- `VITE_VOICE_API_URL` (build-time, public): the backend origin, the Cloud Run service URL
  (`https://voice-agent-<project-number>.asia-south1.run.app`; Cloud Run can't map a custom domain
  in Mumbai) in the Cloudflare Pages build variables. Unset: the assistant isn't shown at all.
- `public/_headers`: `Permissions-Policy: microphone=(self)`, and `connect-src` must list the same
  origin as `VITE_VOICE_API_URL`. WebRTC audio itself isn't governed by CSP.
- The backend scales to zero. Opening the panel wakes it (`GET /health`); if starting still takes
  a while the panel says it's waking up, and a "still loading" reply is retried. During a call the
  widget keeps one request open (`/sessions/{id}/live`) so Cloud Run doesn't stop the instance.

## Voice assistant knowledge

`npm run build` and `npm run dev` first run `scripts/build-voice-knowledge.ts`, which writes `public/voice-knowledge.json` (git-ignored) from `src/data/portfolio.ts`. The voice assistant backend (separate `voice-agent` repo) fetches it from `https://jeevag.in/voice-knowledge.json` at startup and daily, and answers only from it. Fields are copied by allowlist: the contact email, image and resume paths, and 3D scene data are left out. Tests: `npm run test:voice-knowledge`. The script runs TypeScript directly with Node, which needs Node 22.18 or newer, including in the Cloudflare Pages build.
