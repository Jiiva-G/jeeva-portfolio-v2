/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Public Cloudflare Turnstile site key (build-time). Set in Cloudflare Pages build variables; see .env.example. */
  readonly VITE_TURNSTILE_SITE_KEY?: string;
  /** Voice assistant backend origin, e.g. https://voice-agent-94005200483.asia-south1.run.app. Unset: the assistant isn't shown. */
  readonly VITE_VOICE_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
