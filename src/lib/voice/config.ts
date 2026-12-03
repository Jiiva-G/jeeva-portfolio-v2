// Voice assistant settings shared by the launcher, the panel and the Contact section.

/** Backend origin (voice-agent), baked in at build time. Empty: the assistant isn't offered. */
export const VOICE_API_URL = (import.meta.env.VITE_VOICE_API_URL ?? "").trim().replace(/\/+$/, "");

/** Turnstile action the backend expects for voice sessions (the contact form uses its own). */
export const VOICE_TURNSTILE_ACTION = "voice";

/**
 * Shown before the microphone starts. Keep in step with the backend's SUMMARY_RETENTION_DAYS
 * (180 days = 6 months).
 */
export const CONSENT_TEXT =
  "This is an AI assistant. A summary of the conversation is sent to Jeeva, and messages are kept for up to 6 months.";

const OPEN_EVENT = "voice-assistant:open";

/** Open the assistant panel from anywhere (e.g. the Contact section's link). */
export function openVoiceAssistant(opener?: HTMLElement | null) {
  window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: { opener: opener ?? null } }));
}

export function onOpenVoiceAssistant(handler: (opener: HTMLElement | null) => void) {
  const listener = (e: Event) => handler((e as CustomEvent<{ opener: HTMLElement | null }>).detail?.opener ?? null);
  window.addEventListener(OPEN_EVENT, listener);
  return () => window.removeEventListener(OPEN_EVENT, listener);
}

let lastWake = 0;

/**
 * Wake the backend when the panel opens. It scales to zero when idle, and a cold start (container
 * plus speech models) takes several seconds; starting it while the visitor reads the consent text
 * hides most of that. The server holds this request open until its models are loaded (that keeps
 * its CPU on). Fire-and-forget, at most once a minute; carries no visitor data.
 */
export function wakeVoiceServer() {
  if (!VOICE_API_URL || Date.now() - lastWake < 60_000) return;
  lastWake = Date.now();
  void fetch(`${VOICE_API_URL}/health`, { cache: "no-store", credentials: "omit" }).catch(() => {});
}
