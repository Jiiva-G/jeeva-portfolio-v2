import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, Loader2, Mic, MicOff, PhoneOff, Subtitles, X } from "lucide-react";
import { loadTurnstile, TURNSTILE_SITE_KEY } from "@/lib/turnstile";
import { cn } from "@/lib/utils";
import { CONSENT_TEXT, onOpenVoiceAssistant, VOICE_API_URL, VOICE_TURNSTILE_ACTION } from "@/lib/voice/config";
import type { CallError, CallErrorCode, VoiceCall } from "@/lib/voice/call";

type Phase = "intro" | "connecting" | "live" | "ended" | "error";
type Captcha = "loading" | "ready" | "unavailable";
type Caption = { who: "bot" | "you"; text: string };

function errorText(code: CallErrorCode, retryAfter?: number): string {
  switch (code) {
    case "mic_denied":
      return "Microphone access is blocked. Allow it for this site in your browser settings, then try again.";
    case "mic_unavailable":
      return "No microphone was found. Connect one and try again.";
    case "verification_failed":
    case "verification_expired":
      return "The verification didn't go through. Complete it again, then start.";
    case "rate_limited": {
      const minutes = retryAfter ? Math.max(1, Math.ceil(retryAfter / 60)) : null;
      return `You've reached the limit of chats for this hour.${minutes ? ` Try again in about ${minutes} min,` : ""} or use the contact form.`;
    }
    case "daily_limit":
      return "The assistant has reached today's limit. Please use the contact form instead.";
    case "busy":
      return "The assistant is talking with other visitors. Try again in a minute.";
    case "connection_failed":
      return "The audio couldn't connect. Check your network and try again.";
    default:
      return "The assistant isn't available right now. Please use the contact form instead.";
  }
}

function formatTime(seconds: number) {
  const s = Math.max(0, seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/**
 * "Talk to my AI assistant": a floating launcher on every scene, and a small non-modal panel for the
 * voice call. The call code (src/lib/voice/call.ts) loads only when a visitor presses Start.
 * Hidden entirely when the site was built without VITE_VOICE_API_URL.
 */
export default function VoiceAssistant() {
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState<Phase>("intro");
  const [error, setError] = useState<string | null>(null);
  const [botSpeaking, setBotSpeaking] = useState(false);
  const [userSpeaking, setUserSpeaking] = useState(false);
  const [muted, setMuted] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [captions, setCaptions] = useState<Caption[]>([]);
  const [showCaptions, setShowCaptions] = useState(true);
  const [contactInView, setContactInView] = useState(false);

  const [token, setToken] = useState<string | null>(null);
  const [captcha, setCaptcha] = useState<Captcha>(TURNSTILE_SITE_KEY ? "loading" : "unavailable");
  const [widgetHost, setWidgetHost] = useState<HTMLDivElement | null>(null);
  const widgetId = useRef<string | null>(null);

  const call = useRef<VoiceCall | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  // Opened from elsewhere (the Contact section's link).
  useEffect(
    () =>
      onOpenVoiceAssistant((el) => {
        opener.current = el;
        setOpen(true);
      }),
    [],
  );

  // The Contact section has its own entry point and a footer in the launcher's corner: step aside there.
  useEffect(() => {
    const contact = document.getElementById("contact");
    if (!contact) return;
    const io = new IntersectionObserver(([entry]) => setContactInView(entry.isIntersecting), { threshold: 0.15 });
    io.observe(contact);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (open) heading.current?.focus();
  }, [open]);

  // Turnstile, while the intro is on screen. Tokens are single-use: a fresh one per attempt.
  useEffect(() => {
    if (!widgetHost || !TURNSTILE_SITE_KEY) return;
    let cancelled = false;
    setCaptcha("loading");
    setToken(null);
    loadTurnstile()
      .then((ts) => {
        if (cancelled) return;
        widgetId.current = ts.render(widgetHost, {
          sitekey: TURNSTILE_SITE_KEY,
          action: VOICE_TURNSTILE_ACTION,
          theme: "dark",
          size: "flexible",
          appearance: "interaction-only",
          "refresh-expired": "auto",
          "response-field": false,
          callback: (t) => setToken(t),
          "expired-callback": () => setToken(null),
          "timeout-callback": () => setToken(null),
          "error-callback": () => setToken(null),
        });
        setCaptcha("ready");
      })
      .catch(() => !cancelled && setCaptcha("unavailable"));
    return () => {
      cancelled = true;
      if (widgetId.current && window.turnstile) window.turnstile.remove(widgetId.current);
      widgetId.current = null;
    };
  }, [widgetHost]);

  // Countdown while live.
  useEffect(() => {
    if (phase !== "live" || secondsLeft === null) return;
    const t = setInterval(() => setSecondsLeft((s) => (s === null ? s : Math.max(0, s - 1))), 1000);
    return () => clearInterval(t);
  }, [phase, secondsLeft === null]); // eslint-disable-line react-hooks/exhaustive-deps

  // Hang up if the visitor leaves the page.
  useEffect(() => {
    const hangUp = () => call.current?.end();
    window.addEventListener("pagehide", hangUp);
    return () => {
      window.removeEventListener("pagehide", hangUp);
      hangUp();
    };
  }, []);

  const addCaption = useCallback((c: Caption) => setCaptions((list) => [...list, c].slice(-4)), []);

  const start = async () => {
    setError(null);
    setCaptions([]);
    setMuted(false);
    setBotSpeaking(false);
    setUserSpeaking(false);
    setSecondsLeft(null);
    setPhase("connecting");
    const { VoiceCall } = await import("@/lib/voice/call");
    const c = new VoiceCall(VOICE_API_URL, {
      onStatus: (s) => {
        if (s === "live") setPhase("live");
        if (s === "ended") setPhase("ended");
      },
      onBotSpeaking: setBotSpeaking,
      onUserSpeaking: setUserSpeaking,
      onBotText: (text) => addCaption({ who: "bot", text }),
      onUserText: (text) => addCaption({ who: "you", text }),
      onLimit: setSecondsLeft,
      onError: (e: CallError) => {
        setError(errorText(e.code, e.retryAfter));
        setPhase("error");
      },
    });
    call.current = c;
    const usedToken = token ?? "";
    // The token is spent either way; get a new one ready for "Try again".
    setToken(null);
    if (widgetId.current && window.turnstile) window.turnstile.reset(widgetId.current);
    await c.start(usedToken);
  };

  const hangUp = () => {
    call.current?.end();
    call.current = null;
  };

  const close = () => {
    hangUp();
    setOpen(false);
    setPhase((p) => (p === "connecting" || p === "live" ? "ended" : p === "ended" || p === "error" ? "intro" : p));
    (opener.current ?? launcher.current)?.focus();
    opener.current = null;
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    call.current?.setMuted(next);
  };

  if (!VOICE_API_URL) return null;

  const inCall = phase === "connecting" || phase === "live";
  // With a site key configured the backend requires a token, so wait for one. Only a build without a
  // site key (local development) may start without verification.
  const canStart = !TURNSTILE_SITE_KEY || Boolean(token);
  const status =
    phase === "connecting"
      ? "Connecting… allow the microphone if your browser asks."
      : phase === "live"
        ? muted
          ? "You're muted."
          : botSpeaking
            ? "The assistant is speaking."
            : userSpeaking
              ? "Listening…"
              : "Your turn: go ahead and talk."
        : "";

  return (
    <>
      {!open && !contactInView && (
        <button
          ref={launcher}
          type="button"
          aria-haspopup="dialog"
          onClick={() => {
            opener.current = launcher.current;
            setOpen(true);
          }}
          className={cn(
            "fixed right-4 z-40 inline-flex min-h-[48px] items-center gap-2.5 rounded-full border border-accent/35 bg-surface/90 pl-3.5 pr-4 text-sm font-medium text-ink shadow-[0_18px_50px_-20px_rgb(var(--accent)/0.7)] backdrop-blur-md transition-colors hover:border-accent-bright/60 hover:bg-surface sm:right-6",
            "bottom-[max(1rem,env(safe-area-inset-bottom))] sm:bottom-6",
          )}
        >
          <span className="relative flex h-7 w-7 items-center justify-center rounded-full bg-accent/20 text-accent-bright">
            <Mic size={15} aria-hidden="true" />
            <span aria-hidden="true" className="absolute inset-0 rounded-full border border-accent-bright/40 motion-safe:animate-ping motion-safe:[animation-duration:2.6s]" />
          </span>
          <span className="hidden sm:inline">Talk to my AI assistant</span>
          <span className="sm:hidden">Ask my AI</span>
        </button>
      )}

      {open && (
        <section
          role="dialog"
          aria-modal="false"
          aria-labelledby="voice-title"
          onKeyDown={(e) => e.key === "Escape" && close()}
          className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-[60] flex max-h-[min(34rem,calc(100svh-6rem))] flex-col overflow-hidden rounded-2xl border border-accent/25 bg-surface/95 shadow-[0_30px_80px_-30px_rgb(var(--accent)/0.6)] backdrop-blur-xl sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[23rem]"
        >
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-accent-bright/60 to-transparent" />

          <header className="flex items-start justify-between gap-3 px-5 pb-3 pt-4">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-accent-bright">AI assistant · voice</p>
              <h2 id="voice-title" ref={heading} tabIndex={-1} className="mt-1.5 text-[17px] font-semibold tracking-[-0.01em] text-ink outline-none">
                Talk to Jeeva&rsquo;s AI assistant
              </h2>
            </div>
            <button
              type="button"
              onClick={close}
              aria-label={inCall ? "End the call and close" : "Close"}
              className="-mr-1.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-white/5 hover:text-ink"
            >
              <X size={17} aria-hidden="true" />
            </button>
          </header>

          <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5">
            {(phase === "intro" || phase === "error" || phase === "ended") && (
              <>
                {phase === "ended" && (
                  <p className="mb-4 rounded-lg border border-line bg-bg/60 px-3.5 py-3 text-[13.5px] leading-relaxed text-ink">
                    Call ended. If you left a message, Jeeva will get it.
                  </p>
                )}
                {phase === "error" && error && (
                  <p role="alert" className="mb-4 flex gap-2.5 rounded-lg border border-red-400/30 bg-red-500/10 px-3.5 py-3 text-[13.5px] leading-relaxed text-ink">
                    <AlertCircle size={16} className="mt-0.5 shrink-0 text-red-300" aria-hidden="true" />
                    {error}
                  </p>
                )}
                <p className="text-[14px] leading-relaxed text-muted">
                  Ask about Jeeva&rsquo;s work, or leave a message for him. Speak in English, தமிழ் or Tanglish. Calls last up to 3 minutes.
                </p>
                <p className="mt-3 rounded-lg border border-line bg-bg/50 px-3.5 py-2.5 text-[12.5px] leading-relaxed text-ink/85">{CONSENT_TEXT}</p>

                <div ref={setWidgetHost} className="mt-3 min-h-0" />
                {captcha === "loading" && TURNSTILE_SITE_KEY && <p className="mt-2 font-mono text-[11px] text-muted">Loading verification…</p>}
                {captcha === "unavailable" && TURNSTILE_SITE_KEY && (
                  <p className="mt-2 text-[12.5px] text-muted">The verification couldn&rsquo;t load. Check your connection or ad blocker, then reopen this panel.</p>
                )}

                <button
                  type="button"
                  onClick={start}
                  disabled={!canStart}
                  className="mt-4 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-ink px-5 text-[14px] font-medium text-bg transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Mic size={16} aria-hidden="true" />
                  {phase === "intro" ? "Start talking" : "Start again"}
                </button>
                <p className="mt-2 text-center font-mono text-[10.5px] text-muted">Starting turns on your microphone.</p>
              </>
            )}

            {inCall && (
              <>
                <div className="flex items-center gap-3.5 rounded-xl border border-line bg-bg/60 px-4 py-3.5">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-colors",
                      phase === "connecting" && "border-line-strong text-muted",
                      phase === "live" && botSpeaking && "border-accent-bright/70 bg-accent/25 text-accent-bright",
                      phase === "live" && !botSpeaking && "border-accent/40 text-ink",
                    )}
                  >
                    {phase === "connecting" ? <Loader2 size={17} className="motion-safe:animate-spin" /> : muted ? <MicOff size={17} /> : <Mic size={17} />}
                    {phase === "live" && (botSpeaking || userSpeaking) && !muted && (
                      <span className="absolute inset-0 rounded-full border border-accent-bright/50 motion-safe:animate-ping" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] text-ink" aria-live="polite">
                      {status}
                    </p>
                    {phase === "live" && secondsLeft !== null && (
                      <p className="mt-0.5 font-mono text-[11px] text-muted">
                        <span className="sr-only">Time left: </span>
                        {formatTime(secondsLeft)} left
                      </p>
                    )}
                  </div>
                </div>

                {phase === "live" && showCaptions && captions.length > 0 && (
                  <ol aria-label="Captions" className="mt-3 space-y-1.5 text-[13px] leading-snug">
                    {captions.map((c, i) => (
                      <li key={i} className={cn(c.who === "bot" ? "text-ink/90" : "text-muted")}>
                        <span className="mr-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-accent-bright/80">{c.who === "bot" ? "AI" : "You"}</span>
                        {c.text}
                      </li>
                    ))}
                  </ol>
                )}

                <div className="mt-4 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={toggleMute}
                    disabled={phase !== "live"}
                    aria-pressed={muted}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-line-strong px-4 text-[13px] text-ink transition-colors hover:bg-white/5 disabled:opacity-50"
                  >
                    {muted ? <MicOff size={15} aria-hidden="true" /> : <Mic size={15} aria-hidden="true" />}
                    {muted ? "Unmute" : "Mute"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCaptions((v) => !v)}
                    aria-pressed={showCaptions}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-line-strong px-4 text-[13px] text-ink transition-colors hover:bg-white/5"
                  >
                    <Subtitles size={15} aria-hidden="true" /> Captions
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      hangUp();
                      setPhase("ended");
                    }}
                    className="ml-auto inline-flex min-h-[44px] items-center gap-2 rounded-full bg-red-500/90 px-4 text-[13px] font-medium text-white transition-colors hover:bg-red-500"
                  >
                    <PhoneOff size={15} aria-hidden="true" /> End
                  </button>
                </div>
              </>
            )}
          </div>
        </section>
      )}
    </>
  );
}
