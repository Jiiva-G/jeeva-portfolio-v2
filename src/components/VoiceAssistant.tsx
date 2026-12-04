import { useEffect, useRef, useState } from "react";
import { AlertCircle, Check, Loader2, Mic, MicOff, PhoneOff, X } from "lucide-react";
import { loadTurnstile, TURNSTILE_SITE_KEY } from "@/lib/turnstile";
import { cn } from "@/lib/utils";
import { CARD_LIMITS, cardErrors, toCardFields, type CardField, type CardFields } from "@/lib/voice/card";
import { CONSENT_TEXT, onOpenVoiceAssistant, VOICE_API_URL, VOICE_TURNSTILE_ACTION, wakeVoiceServer } from "@/lib/voice/config";
import { speakInLine } from "@/lib/voice/languages";
import type { CallError, CallErrorCode, VoiceCall } from "@/lib/voice/call";

type Phase = "intro" | "connecting" | "live" | "ended" | "error";
type Captcha = "loading" | "ready" | "unavailable";
type CardState = { fields: CardFields; serverErrors: Partial<Record<CardField, string>>; busy: boolean; notice: string | null };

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

const FIELD_LABELS: Record<CardField, string> = {
  visitor_name: "Name",
  contact: "Email or phone",
  purpose: "What it's about",
  urgency: "Urgency",
  follow_up: "When to reply",
};

/**
 * "Talk to my AI assistant": a floating launcher on every scene, and a small non-modal panel for the
 * voice call. Voice only: no transcripts are shown. When the visitor leaves a message, the details
 * appear here as an editable card; only Confirm sends it. The call code (src/lib/voice/call.ts)
 * loads only when a visitor presses Start. Hidden when the site is built without VITE_VOICE_API_URL.
 */
export default function VoiceAssistant() {
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState<Phase>("intro");
  const [error, setError] = useState<string | null>(null);
  const [botSpeaking, setBotSpeaking] = useState(false);
  const [userSpeaking, setUserSpeaking] = useState(false);
  const [muted, setMuted] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [card, setCard] = useState<CardState | null>(null);
  const [graceLeft, setGraceLeft] = useState<number | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [languages, setLanguages] = useState<string[]>(["en"]);
  const [contactInView, setContactInView] = useState(false);
  const [slow, setSlow] = useState(false);

  const [token, setToken] = useState<string | null>(null);
  const [captcha, setCaptcha] = useState<Captcha>(TURNSTILE_SITE_KEY ? "loading" : "unavailable");
  const [widgetHost, setWidgetHost] = useState<HTMLDivElement | null>(null);
  const widgetId = useRef<string | null>(null);

  const call = useRef<VoiceCall | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const cardHeading = useRef<HTMLHeadingElement>(null);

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
    if (!open) return;
    heading.current?.focus();
    // The backend scales to zero: start it while the visitor reads the consent text. Its answer
    // says which languages it speaks (VOICE_LANGUAGES).
    let live = true;
    void wakeVoiceServer().then((l) => live && setLanguages(l));
    return () => {
      live = false;
    };
  }, [open]);

  // When the card appears, move focus to it so keyboard and screen-reader users find it.
  const cardShown = card !== null;
  useEffect(() => {
    if (cardShown) cardHeading.current?.focus();
  }, [cardShown]);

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

  // Countdowns: the call while live, and the card's grace period after time's up.
  useEffect(() => {
    if (phase !== "live" || secondsLeft === null || graceLeft !== null) return;
    const t = setInterval(() => setSecondsLeft((s) => (s === null ? s : Math.max(0, s - 1))), 1000);
    return () => clearInterval(t);
  }, [phase, secondsLeft === null, graceLeft === null]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (graceLeft === null || phase !== "live") return;
    const t = setInterval(() => setGraceLeft((s) => (s === null ? s : Math.max(0, s - 1))), 1000);
    return () => clearInterval(t);
  }, [graceLeft === null, phase]); // eslint-disable-line react-hooks/exhaustive-deps

  // Hang up if the visitor leaves the page.
  useEffect(() => {
    const hangUp = () => call.current?.end();
    window.addEventListener("pagehide", hangUp);
    return () => {
      window.removeEventListener("pagehide", hangUp);
      hangUp();
    };
  }, []);

  const onServerMessage = (data: Record<string, unknown>) => {
    if (data.type === "message-card") {
      setConfirmed(false);
      setCard({ fields: toCardFields(data.fields), serverErrors: {}, busy: false, notice: null });
    } else if (data.type === "time-up") {
      // Time's up while the card is open: no more audio; the card stays for a short while.
      call.current?.setMuted(true);
      setMuted(true);
      setGraceLeft(typeof data.grace_seconds === "number" ? data.grace_seconds : 60);
    }
  };

  const start = async () => {
    setError(null);
    setMuted(false);
    setBotSpeaking(false);
    setUserSpeaking(false);
    setSecondsLeft(null);
    setGraceLeft(null);
    setCard(null);
    setConfirmed(false);
    setSlow(false);
    setPhase("connecting");
    const { VoiceCall } = await import("@/lib/voice/call");
    const c = new VoiceCall(VOICE_API_URL, {
      onStatus: (s) => {
        if (s === "live") setPhase("live");
        if (s === "ended") {
          setPhase("ended");
          setCard(null);
        }
      },
      onBotSpeaking: setBotSpeaking,
      onUserSpeaking: setUserSpeaking,
      onServerMessage,
      onLimit: setSecondsLeft,
      onSlow: () => setSlow(true),
      onError: (e: CallError) => {
        setError(errorText(e.code, e.retryAfter));
        setPhase("error");
        setCard(null);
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
    setCard(null);
    setPhase((p) => (p === "connecting" || p === "live" ? "ended" : p === "ended" || p === "error" ? "intro" : p));
    (opener.current ?? launcher.current)?.focus();
    opener.current = null;
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    call.current?.setMuted(next);
  };

  const editCard = (field: CardField, value: string) =>
    setCard((c) => {
      if (!c) return c;
      // Drop the server's complaint about this field (the live checks below take over). Remove the
      // key rather than setting it to undefined, which would hide the live error when merged.
      const { [field]: _dropped, ...serverErrors } = c.serverErrors;
      return { ...c, fields: { ...c.fields, [field]: value }, serverErrors };
    });

  const submitCard = async (action: "message-confirm" | "message-cancel") => {
    if (!card || !call.current) return;
    setCard({ ...card, busy: true, notice: null });
    const reply = (await call.current.request(action, action === "message-confirm" ? { fields: card.fields } : undefined)) as {
      ok?: boolean;
      errors?: Partial<Record<CardField, string>>;
    } | null;
    if (reply?.ok) {
      setCard(null);
      if (action === "message-confirm") setConfirmed(true);
      return;
    }
    const serverErrors = Object.fromEntries(Object.keys(reply?.errors ?? {}).map((k) => [k, "Please check this."]));
    setCard({ ...card, busy: false, serverErrors, notice: reply ? "Some details need fixing." : "That didn't reach the assistant. Try again." });
  };

  if (!VOICE_API_URL) return null;

  const inCall = phase === "connecting" || phase === "live";
  // With a site key configured the backend requires a token, so wait for one. Only a build without a
  // site key (local development) may start without verification.
  const canStart = !TURNSTILE_SITE_KEY || Boolean(token);
  const errors = card ? { ...cardErrors(card.fields), ...card.serverErrors } : {};
  const cardValid = card ? Object.keys(cardErrors(card.fields)).length === 0 : false;
  const status =
    phase === "connecting"
      ? slow
        ? "Waking up the assistant… this can take up to half a minute the first time."
        : "Connecting… allow the microphone if your browser asks."
      : phase === "live"
        ? graceLeft !== null
          ? "Time's up for the call."
          : muted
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
          className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-[60] flex max-h-[min(40rem,calc(100svh-5rem))] flex-col overflow-hidden rounded-2xl border border-accent/25 bg-surface/95 shadow-[0_30px_80px_-30px_rgb(var(--accent)/0.6)] backdrop-blur-xl sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[23rem]"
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
                    Call ended.{confirmed ? " Your message is on its way to Jeeva." : ""}
                  </p>
                )}
                {phase === "error" && error && (
                  <p role="alert" className="mb-4 flex gap-2.5 rounded-lg border border-red-400/30 bg-red-500/10 px-3.5 py-3 text-[13.5px] leading-relaxed text-ink">
                    <AlertCircle size={16} className="mt-0.5 shrink-0 text-red-300" aria-hidden="true" />
                    {error}
                  </p>
                )}
                <p className="text-[14px] leading-relaxed text-muted">
                  Ask about Jeeva&rsquo;s work, or leave a message for him. {speakInLine(languages)} Calls last up to 3 minutes.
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
                    {phase === "live" && graceLeft === null && secondsLeft !== null && (
                      <p className="mt-0.5 font-mono text-[11px] text-muted">
                        <span className="sr-only">Time left: </span>
                        {formatTime(secondsLeft)} left
                      </p>
                    )}
                  </div>
                </div>

                {confirmed && !card && (
                  <p className="mt-3 flex items-center gap-2 rounded-lg border border-emerald-400/25 bg-emerald-500/10 px-3.5 py-2.5 text-[13px] text-ink" role="status">
                    <Check size={15} className="shrink-0 text-emerald-300" aria-hidden="true" /> Message confirmed. Jeeva will get it.
                  </p>
                )}

                {card && (
                  <form
                    aria-labelledby="voice-card-title"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (cardValid && !card.busy) void submitCard("message-confirm");
                    }}
                    className="mt-3 rounded-xl border border-accent/30 bg-bg/70 p-4"
                    noValidate
                  >
                    <h3 id="voice-card-title" ref={cardHeading} tabIndex={-1} className="text-[14.5px] font-semibold text-ink outline-none">
                      Check your message
                    </h3>
                    <p className="mt-1 text-[12.5px] leading-snug text-muted">
                      {graceLeft !== null
                        ? `Time's up for the call, but you can still confirm for ${graceLeft}s.`
                        : "Speech recognition can get emails wrong. Fix anything, then press Confirm."}
                    </p>

                    <div className="mt-3 space-y-2.5">
                      {(["visitor_name", "contact", "purpose", "urgency", "follow_up"] as CardField[]).map((field) => {
                        const id = `voice-card-${field}`;
                        const err = errors[field];
                        const shared = {
                          id,
                          "aria-invalid": Boolean(err) || undefined,
                          "aria-describedby": err ? `${id}-error` : undefined,
                          disabled: card.busy,
                          className: cn(
                            "mt-1 w-full rounded-lg border bg-surface/80 px-3 py-2 text-[13.5px] text-ink outline-none transition-colors placeholder:text-muted/60 focus:border-accent-bright/70",
                            err ? "border-red-400/60" : "border-line-strong",
                          ),
                        };
                        return (
                          <div key={field}>
                            <label htmlFor={id} className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-muted">
                              {FIELD_LABELS[field]}
                            </label>
                            {field === "urgency" ? (
                              <select {...shared} value={card.fields.urgency} onChange={(e) => editCard("urgency", e.target.value)}>
                                <option value="low">Low</option>
                                <option value="medium">Medium</option>
                                <option value="high">High</option>
                              </select>
                            ) : field === "purpose" ? (
                              <textarea {...shared} rows={2} maxLength={CARD_LIMITS.purpose} value={card.fields.purpose} onChange={(e) => editCard("purpose", e.target.value)} />
                            ) : (
                              <input
                                {...shared}
                                type="text"
                                inputMode={field === "contact" ? "email" : undefined}
                                autoComplete={field === "visitor_name" ? "name" : field === "contact" ? "email" : "off"}
                                maxLength={CARD_LIMITS[field]}
                                value={card.fields[field]}
                                onChange={(e) => editCard(field, e.target.value)}
                              />
                            )}
                            {err && (
                              <p id={`${id}-error`} className="mt-1 text-[11.5px] text-red-300">
                                {err}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {card.notice && (
                      <p role="alert" className="mt-3 text-[12.5px] text-red-300">
                        {card.notice}
                      </p>
                    )}

                    <div className="mt-4 flex gap-2">
                      <button
                        type="submit"
                        disabled={!cardValid || card.busy}
                        className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full bg-ink px-4 text-[13.5px] font-medium text-bg transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {card.busy ? <Loader2 size={15} className="motion-safe:animate-spin" aria-hidden="true" /> : <Check size={15} aria-hidden="true" />}
                        Confirm
                      </button>
                      <button
                        type="button"
                        disabled={card.busy}
                        onClick={() => void submitCard("message-cancel")}
                        className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-line-strong px-4 text-[13.5px] text-ink transition-colors hover:bg-white/5 disabled:opacity-50"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}

                {graceLeft === null && (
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
                      onClick={() => {
                        hangUp();
                        setPhase("ended");
                        setCard(null);
                      }}
                      className="ml-auto inline-flex min-h-[44px] items-center gap-2 rounded-full bg-red-500/90 px-4 text-[13px] font-medium text-white transition-colors hover:bg-red-500"
                    >
                      <PhoneOff size={15} aria-hidden="true" /> End
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      )}
    </>
  );
}
