---
reviewed: true
sources_through: 2026-12-03
generated: 2026-12-05
---

# Work knowledge

<!-- How to review: this file becomes part of the PUBLIC voice assistant's knowledge.
     Read every line, set `reviewed: true` above and save as knowledge/work.md.
     The knowledge build refuses the file while reviewed is false or any [REVIEW] mark remains. -->

## ABOSS

### Role

- **AI/ML Software Developer**: He works at ABOSS across an AI chatbot platform, identity and single sign-on, voice and video products, websites and infrastructure.

### Projects

- **Branded social media visual content** (June 2026 to August 2026): He used AI image generation to design branded LinkedIn banners and carousel slides in consistent enterprise styles. Technologies: AI image generation.
- **Migration from ChromaDB to Qdrant** (July 2026): He completed the move of documents from the older ChromaDB vector database to Qdrant, using a script to find the accounts whose documents had been left behind and migrating them. Technologies: ChromaDB, Qdrant, Python.
- **Telegram live browser automation** (October 2026): He fixed a Telegram bot's browser automation so it launches Chrome itself and shows each browsing step live with screenshots, verified end to end with Playwright. Technologies: Playwright, MCP, Telegram Bot API, Chrome.
- **Alpha Voice meeting system** (October 2026 to November 2026): He set up Alpha Voice on an on-premise Linux machine and a mini PC with its own Wi-Fi network and captive portal fixes. He integrated meeting minutes, full-session recordings, email delivery through Amazon SES, live captions, translation with Sarvam and Google speech services, and reliability fixes for API keys and minutes. Technologies: Ubuntu, nginx, Tailscale, Node.js, TypeScript, ffmpeg, Amazon SES, Sarvam, Google Cloud Speech-to-Text, WebSocket, systemd, mediasoup.
- **Central single sign-on and identity platform** (October 2026 to November 2026): He built and rolled out a central Keycloak identity platform with multi-tenant organizations, invitations, a product registry, entitlements, signed webhooks and user suspension, bringing single sign-on to the code editor product, a learning platform over SAML, the Upskily store, CodeCraft and other applications. He added email-first self-signup, password reset, transactional email, Cloudflare Turnstile bot protection, automatic account provisioning and logout fixes. He took it to a secure, production-grade deployment on Kubernetes with encrypted backups, a continuous integration release gate and container vulnerability scanning. Technologies: Keycloak, OpenID Connect, SAML, PKCE, NestJS, Kubernetes, Helm, PostgreSQL, Redis, Cloudflare Workers, Cloudflare D1, Cloudflare Turnstile, Cloudflare Zero Trust, ZeptoMail, GitHub Actions, k6, Trivy, gitleaks.
- **Upskily website, checkout and voice agent** (October 2026 to November 2026): He updated the Upskily education website with a new theme, course catalogue and search optimization, and audited course data for integration. He worked on checkout email verification and a Learning list fix, and released successive versions of a Gemini Live phone voice agent. Technologies: Next.js, Cloudflare Workers, Gemini Live, Plivo, Razorpay, Google Search Console.
- **Platform releases, CRM billing and webhook fixes** (October 2026 to November 2026): He deployed several platform releases on Cloudflare Workers with rollback versions and read-only checks. He integrated CRM bills, orders and payments for signed-in users, moved changes to a reviewed pull-request workflow, and fixed webhook delivery with a narrow network policy. Technologies: Cloudflare Workers, Wrangler, GitHub, Kubernetes, TypeScript.
- **Alpha Vision video analytics platform** (October 2026 to December 2026): He drove the staged build of an AI video analytics platform for cameras, including person detection and tracking, live WebRTC video overlays, and a secure, production-grade deployment. Technologies: Go, Python, TypeScript, NATS, PostgreSQL, Docker Compose, YOLO11, WebRTC, Cloudflare Tunnel, Tailscale.
- **Government task routing and voice agent migration** (October 2026 to November 2026): He tuned an AI flow that routes letters and circulars to the right department and officer for a district administration office, validating each release with production tests. He also migrated an existing voice agent to the organization's platform and tested it with simulated calls, and planned meeting intelligence for a government client. Technologies: Cloudflare D1, SQL, Postman, Asterisk, Sarvam, LLM prompts.
- **Employee portal approver routing** (November 2026): He changed the employee portal so leave, permission and work requests go to a single fixed approver, enforced on the server and verified by automated tests. He also reviewed plans for voice agent callback and demo reminder features. Technologies: Python.
- **Tamil transcription quality investigation** (December 2026): He investigated poor Tamil transcripts from customer test meetings, ruled out a language setting problem, and found audio causes such as hum, long silences and uneven levels. He fixed the audio pipeline, added a hum filter, and reprocessed recordings tested against backups. Technologies: Node.js, TypeScript, Linux.

## Neorains

### Role

- **AI/ML Software Developer**: He works at Neorains on the Stobay AI agent platform, covering backend services, the web app, deployment, the Muse AI virtual try-on product, and an offline on-premise AI document assistant.

### Projects

- **WooCommerce chatbot plugin image rendering fix** (July 2026 to August 2026): He traced broken product images in a chatbot on a live online store to a bug in the server-side formatting that turns model output into HTML. The fix protected web addresses inside image tags and handled product names containing brackets. Technologies: Python, WooCommerce, WordPress, Regular expressions.
- **Chatbot agent builder and chat interface fixes** (July 2026 to August 2026): He fixed several problems in the agent builder: suggested questions resetting with the document, lead-capture ordering, landing page streaming, and progress messages that did not show in the app chat. He also fixed suggested questions generating in the wrong language for non-English documents. Technologies: React, Next.js, TypeScript, Server-sent events, Flask.
- **Backend logging, scheduler and API key fixes** (July 2026 to August 2026): He reworked backend logging so debug flags behave predictably, and redesigned a rescrape scheduler to query only due items instead of checking constantly. He also fixed API key generation that failed because of cross-origin request handling. Technologies: Python, Flask, Firestore, Docker, cron, CORS, Next.js.
- **Telegram bot, analytics SDK and deployment troubleshooting** (July 2026 to August 2026): He found that a missing backend setting stopped a Telegram chatbot from replying, then worked on raw HTML in replies and a typing indicator. He also diagnosed an analytics SDK version mismatch, changed a retrieval evaluation model, and troubleshot an authentication gate and a failing automated deployment. Technologies: Telegram Bot API, Python, Docker, PostHog, RAGAS, GitHub Actions, SSH.
- **Stobay search, error handling and semantic cache** (August 2026): He added document search and agent document selection, moved provider failures to toast notifications, and fixed non-English file downloads. He also designed and rolled out a staged semantic answer cache that stores only quality-checked answers and is cleared when documents change. Technologies: Next.js, Flask, Firestore, Redis, Qdrant, RAGAS, Python.
- **MCP services consolidation and deployment** (August 2026): He merged the MCP server deployments into a single process with path-based routing, reducing pods and memory use. He retired old workflows, prepared a DevOps handover, and verified infrastructure changes before release. Technologies: Python, FastMCP, Starlette, Docker, Kubernetes, GitHub Actions.
- **Embedded chat request investigation** (August 2026): He traced repeated API requests from one embedded chat page to a broken public embed rather than a code loop, and reverted a caching mitigation that was not a true root-cause fix. Technologies: Flask, React, Python.
- **Stobay dashboard, data sources and help assistant** (August 2026 to September 2026): He redesigned the Data Sources experience with real backend folder support and onboarding, fixed upload cancel and delete so processing truly stops, and improved progress indicators. He also shaped the dashboard, inbox and agent screens, embedded a streaming Help Assistant widget, and fixed Workspace Chat table rendering, copy and bulk delete. Technologies: React, Next.js, TypeScript, Firestore, Server-Sent Events.
- **AMC Pro activation admin feature and widget fix** (September 2026): He turned a manual onboarding script into an internal admin feature that activates AMC Pro subscriptions with confirmation checks and tests. He also fixed the Help Assistant widget to always load in the light theme. Technologies: Flask, React, Vite, Firestore, TypeScript.
- **Stobay marketing and brand film** (September 2026 to December 2026): He planned varied LinkedIn content for Stobay and directed a coding agent to record product screen clips for a short AI-assisted brand film, skipping clips that could expose customer data. Technologies: Claude Code, Veo.
- **Kaleidos Healthcare website, CRM blog and booking** (November 2026): He added an online consultation booking form to the Kaleidos Healthcare clinic website and wired its blog to CRM-published posts with sanitised content. He also improved article pages with structured data and FAQs, and deployed websites on Cloudflare Workers. Technologies: Cloudflare Workers, Next.js, TypeScript, React, GitHub Actions, CRM API, JSON-LD.
- **Muse AI virtual try-on product** (November 2026): He built a QR-based virtual try-on app with admin and customer portals, consent flow, Google Vertex AI try-on behind usage limits, and a self-hosted FASHN VTON model as a second provider. He fixed refusals for children's products, and took it live with Docker, PostgreSQL and a Cloudflare tunnel. Technologies: Next.js, TypeScript, PostgreSQL, Google Vertex AI, FASHN VTON, Docker, Cloudflare Tunnel, ngrok, Playwright.
- **Secure GPU development environment** (November 2026): He prepared GPU servers for a secure, production-grade deployment of an offline chatbot platform. Technologies: Ubuntu, Proxmox, Docker, NVIDIA GPU.
- **Offline on-premise Stobay AI box** (November 2026 to December 2026): He built an offline, on-premise version of Stobay with Postgres, Redis, Qdrant and SeaweedFS in a secure, production-grade deployment. He added a document-processing worker with retries and crash recovery, least-privilege storage, scheduled backups with restore drills, and local embedding and language models on GPUs. Technologies: Docker Compose, PostgreSQL, Redis, Qdrant, SeaweedFS, Python, FastAPI, Tailscale, Proxmox, Qwen3, BGE-M3.

## Across both companies

### How he works

- **AI-assisted delivery with full ownership**: He uses AI coding assistants to speed up delivery, while owning design, code review, testing, security checks and production approval himself. Technologies: Claude Code, Git, GitHub, GitHub Actions, Docker, Postman.

### Technologies and tools

- **Core technology stack**: He has worked hands-on with Python and Flask backends, React and Next.js front ends, retrieval-augmented generation with Qdrant, Keycloak identity, Kubernetes and Helm, Docker, Cloudflare Workers, and GPU-hosted models. Technologies: Python, Flask, React, Next.js, Qdrant, Keycloak, Kubernetes, Helm, Docker, Cloudflare Workers, GitHub Actions.

## Personal projects

- **Personal 3D portfolio website** (October 2026 to December 2026): He built an immersive three-dimensional personal portfolio with a downloadable resume, hardened accessibility, security headers and search optimization, and added a contact form with email and Telegram alerts protected by spam checks. Technologies: React, TypeScript, Three.js, Vite, Cloudflare Pages, Resend, Telegram Bot API, Cloudflare Turnstile, Playwright.
- **AI voice assistant on jeevag.in** (November 2026 to December 2026): He built a real-time voice agent that answers questions about his work and takes messages, with on-screen confirmation and Telegram delivery. Technologies: Python, Pipecat, Sarvam STT/TTS, Claude, WebRTC, Cloudflare TURN, Google Cloud Run, Firestore, Cloud Scheduler.
