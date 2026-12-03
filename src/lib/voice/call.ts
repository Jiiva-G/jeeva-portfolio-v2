// A minimal WebRTC client for the voice assistant backend (voice-agent: Pipecat SmallWebRTC).
// Written in place of Pipecat's browser SDK, whose transport loads a script from Daily's CDN at
// runtime; this one needs no third-party code, so the site's CSP only has to allow the API origin.
//
// Protocol, as implemented by the server (pipecat-ai 1.17.0):
//   POST {api}/start {token}                      → {sessionId, maxSeconds, iceConfig?}
//   POST {api}/sessions/{id}/api/offer {sdp,type,pc_id,restart_pc} → {sdp,type,pc_id}
//   GET  {api}/sessions/{id}/live: held open for the whole call. The backend runs on Cloud Run,
//        which only sees HTTP requests; this keeps the instance from being stopped mid-call and
//        keeps its CPU allocated (request-based billing) until the call's summary is saved.
//   503 {error:"warming_up"} from /start: the server is still loading its models after a cold
//        start, and the token hasn't been used yet, so the same request is retried.
//   One sendrecv audio transceiver (index 0): our mic out, the bot's voice back.
//   Data channel: "ping" every second (the server drops a client silent for 3 s),
//   RTVI JSON messages {label:"rtvi-ai", type, id, data}, and {type:"signalling", message}.
//   Voice only: the server sends speaking states and app messages (the confirmation card), never
//   transcripts. App messages: server-message {type:"message-card"|"time-up", ...}; ours are
//   client-message {t:"message-confirm"|"message-cancel", d}, answered by a server-response.

export type CallStatus = "connecting" | "live" | "ended" | "error";

export type CallErrorCode =
  | "mic_denied"
  | "mic_unavailable"
  | "verification_failed"
  | "verification_expired"
  | "rate_limited"
  | "daily_limit"
  | "busy"
  | "unavailable"
  | "connection_failed";

export class CallError extends Error {
  constructor(
    readonly code: CallErrorCode,
    readonly retryAfter?: number,
  ) {
    super(code);
  }
}

export type CallEvents = {
  onStatus?: (status: CallStatus) => void;
  onBotSpeaking?: (speaking: boolean) => void;
  onUserSpeaking?: (speaking: boolean) => void;
  /** An app message from the server (the confirmation card, time-up). */
  onServerMessage?: (data: Record<string, unknown>) => void;
  /** The server's session length, so the panel can show time left. */
  onLimit?: (maxSeconds: number) => void;
  /** Connecting is taking a while (the server is probably starting from cold). */
  onSlow?: () => void;
  onError?: (error: CallError) => void;
};

const RTVI_LABEL = "rtvi-ai";
const RTVI_VERSION = "2.4.0";
const PING_MS = 1000;
// Long enough for a TURN-over-TLS allocation on networks that block UDP.
const ICE_GATHERING_TIMEOUT_MS = 4000;
const SLOW_START_MS = 3000;
const WARMING_RETRIES = 3;
const SERVER_ERRORS = new Set<CallErrorCode>(["verification_failed", "verification_expired", "rate_limited", "daily_limit", "busy", "unavailable"]);

function newId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2);
}

async function postJson(url: string, body: unknown, signal: AbortSignal): Promise<Response> {
  return fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal });
}

function waitForIceGathering(pc: RTCPeerConnection, timeoutMs: number): Promise<void> {
  if (pc.iceGatheringState === "complete") return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => {
      pc.removeEventListener("icegatheringstatechange", check);
      clearTimeout(timer);
      resolve();
    };
    const check = () => pc.iceGatheringState === "complete" && done();
    // Enough time for host, STUN and TURN candidates; send what we have after that.
    const timer = setTimeout(done, timeoutMs);
    pc.addEventListener("icegatheringstatechange", check);
  });
}

export class VoiceCall {
  private pc: RTCPeerConnection | null = null;
  private channel: RTCDataChannel | null = null;
  private mic: MediaStream | null = null;
  private audio: HTMLAudioElement | null = null;
  private ping: ReturnType<typeof setInterval> | null = null;
  private abort = new AbortController();
  private status: CallStatus | null = null;
  private sessionId = "";
  private pcId: string | null = null;
  private replies = new Map<string, (data: unknown) => void>();

  constructor(
    private readonly api: string,
    private readonly events: CallEvents = {},
  ) {}

  /** Mic → /start → WebRTC. Resolves once connecting has begun; progress comes through events. */
  async start(token: string): Promise<void> {
    this.setStatus("connecting");
    try {
      // 1. The microphone first: if it's refused, no session or verification token is used up.
      try {
        this.mic = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        });
      } catch (e) {
        const name = (e as DOMException)?.name;
        throw new CallError(name === "NotAllowedError" || name === "SecurityError" ? "mic_denied" : "mic_unavailable");
      }

      // 2. Admission (Turnstile, limits) and per-session ICE servers. A cold server can take
      // several seconds here; say so instead of looking stuck.
      const slow = setTimeout(() => this.events.onSlow?.(), SLOW_START_MS);
      let res: Response | null = null;
      let body: { sessionId?: string; maxSeconds?: number; iceConfig?: { iceServers?: RTCIceServer[] }; error?: string } = {};
      try {
        for (let attempt = 0; attempt <= WARMING_RETRIES; attempt++) {
          res = await postJson(`${this.api}/start`, { token }, this.abort.signal).catch(() => null);
          if (!res) break;
          body = await res.json().catch(() => ({}));
          if (res.status !== 503 || body.error !== "warming_up" || attempt === WARMING_RETRIES) break;
          const wait = Math.min(Number(res.headers.get("Retry-After")) || 5, 10) * 1000;
          await new Promise((r) => setTimeout(r, wait));
          if (this.abort.signal.aborted) return;
        }
      } finally {
        clearTimeout(slow);
      }
      if (!res) throw new CallError("unavailable");
      if (!res.ok || !body.sessionId) {
        const code = SERVER_ERRORS.has(body.error as CallErrorCode) ? (body.error as CallErrorCode) : "unavailable";
        const retry = Number(res.headers.get("Retry-After")) || undefined;
        throw new CallError(code, retry);
      }
      this.sessionId = body.sessionId;
      if (body.maxSeconds) this.events.onLimit?.(body.maxSeconds);

      // 3. Peer connection: one two-way audio transceiver, then the data channel.
      const pc = new RTCPeerConnection({ iceServers: body.iceConfig?.iceServers ?? [] });
      this.pc = pc;
      pc.addTransceiver(this.mic.getAudioTracks()[0], { direction: "sendrecv", streams: [this.mic] });
      pc.ontrack = (e) => this.playBot(e.track);
      pc.onconnectionstatechange = () => {
        if (pc.connectionState === "connected") this.setStatus("live");
        if (pc.connectionState === "failed") this.fail(new CallError("connection_failed"));
        if (pc.connectionState === "closed" && this.status === "live") this.end();
      };
      this.openChannel(pc);

      // 4. Offer with all gathered candidates (no trickle needed), then the answer.
      await pc.setLocalDescription(await pc.createOffer());
      await waitForIceGathering(pc, ICE_GATHERING_TIMEOUT_MS);
      await this.negotiate(false);
      void this.holdOpen();
    } catch (e) {
      this.fail(e instanceof CallError ? e : new CallError("connection_failed"));
    }
  }

  /**
   * The keep-alive request: open until the server has finished the call and its summary. Not
   * aborted when the visitor hangs up, so the server keeps its instance while it saves the summary.
   */
  private async holdOpen() {
    try {
      const res = await fetch(`${this.api}/sessions/${encodeURIComponent(this.sessionId)}/live`, { cache: "no-store", credentials: "omit" });
      const reader = res.body?.getReader();
      if (!res.ok || !reader) return;
      while (!(await reader.read()).done) {
        /* comments only; the stream ends when the call is done */
      }
    } catch {
      // A dropped keep-alive doesn't end the call.
    }
  }

  /** Mute or unmute the visitor's microphone (the bot keeps the call). */
  setMuted(muted: boolean) {
    this.mic?.getAudioTracks().forEach((t) => (t.enabled = !muted));
  }

  /**
   * Send an app message (RTVI client-message) and wait for the server's response.
   * Resolves with the response data, or null if there's no answer within the timeout.
   */
  request(t: string, d?: unknown, timeoutMs = 8000): Promise<unknown> {
    if (this.channel?.readyState !== "open") return Promise.resolve(null);
    const id = newId();
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        this.replies.delete(id);
        resolve(null);
      }, timeoutMs);
      this.replies.set(id, (data) => {
        clearTimeout(timer);
        resolve(data);
      });
      this.channel!.send(JSON.stringify({ label: RTVI_LABEL, type: "client-message", id, data: { t, d } }));
    });
  }

  /** Hang up. Safe to call at any time, more than once. */
  end() {
    if (this.status === "ended" || this.status === "error") return this.cleanup();
    if (this.channel?.readyState === "open") this.sendRtvi("disconnect-bot");
    this.setStatus("ended");
    this.cleanup();
  }

  private async negotiate(restart: boolean) {
    const pc = this.pc;
    if (!pc?.localDescription) return;
    const res = await postJson(
      `${this.api}/sessions/${encodeURIComponent(this.sessionId)}/api/offer`,
      { sdp: pc.localDescription.sdp, type: pc.localDescription.type, pc_id: this.pcId, restart_pc: restart },
      this.abort.signal,
    ).catch(() => null);
    if (!res?.ok) throw new CallError("connection_failed");
    const answer = (await res.json()) as { sdp: string; type: RTCSdpType; pc_id: string };
    this.pcId = answer.pc_id;
    await pc.setRemoteDescription({ sdp: answer.sdp, type: answer.type });
  }

  private openChannel(pc: RTCPeerConnection) {
    const channel = pc.createDataChannel("chat", { ordered: true });
    this.channel = channel;
    channel.onopen = () => {
      this.sendRtvi("client-ready", {
        version: RTVI_VERSION,
        about: { library: "jeevag-voice-widget", library_version: "1.0.0", platform: "web" },
      });
      this.ping = setInterval(() => channel.readyState === "open" && channel.send(`ping: ${Date.now()}`), PING_MS);
    };
    channel.onclose = () => this.status === "live" && this.end();
    channel.onmessage = (e) => this.onMessage(e.data);
  }

  private onMessage(raw: unknown) {
    if (typeof raw !== "string") return;
    let msg: { label?: string; type?: string; id?: string; data?: Record<string, unknown>; message?: { type?: string } };
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }
    if (msg.type === "signalling") {
      if (msg.message?.type === "peerLeft") this.end();
      if (msg.message?.type === "renegotiate") void this.renegotiate();
      return;
    }
    if (msg.label !== RTVI_LABEL) return;
    const data = msg.data ?? {};
    switch (msg.type) {
      case "server-message":
        return this.events.onServerMessage?.(data);
      case "server-response": {
        const reply = msg.id ? this.replies.get(msg.id) : undefined;
        if (reply && msg.id) {
          this.replies.delete(msg.id);
          reply(data.d);
        }
        return;
      }
      case "bot-started-speaking":
        return this.events.onBotSpeaking?.(true);
      case "bot-stopped-speaking":
        return this.events.onBotSpeaking?.(false);
      case "user-started-speaking":
        return this.events.onUserSpeaking?.(true);
      case "user-stopped-speaking":
        return this.events.onUserSpeaking?.(false);
    }
  }

  private async renegotiate() {
    try {
      const pc = this.pc;
      if (!pc) return;
      await pc.setLocalDescription(await pc.createOffer());
      await waitForIceGathering(pc, ICE_GATHERING_TIMEOUT_MS);
      await this.negotiate(false);
    } catch {
      this.fail(new CallError("connection_failed"));
    }
  }

  private sendRtvi(type: string, data?: Record<string, unknown>) {
    if (this.channel?.readyState !== "open") return;
    this.channel.send(JSON.stringify({ label: RTVI_LABEL, type, id: newId(), ...(data ? { data } : {}) }));
  }

  private playBot(track: MediaStreamTrack) {
    if (track.kind !== "audio") return;
    if (!this.audio) {
      this.audio = new Audio();
      this.audio.autoplay = true;
    }
    this.audio.srcObject = new MediaStream([track]);
    void this.audio.play().catch(() => {
      // Autoplay refused (rare once the mic is live): the next tap anywhere resumes it.
      const resume = () => void this.audio?.play().catch(() => {});
      window.addEventListener("pointerdown", resume, { once: true });
    });
  }

  private fail(error: CallError) {
    if (this.status === "ended" || this.status === "error") return;
    this.setStatus("error");
    this.events.onError?.(error);
    this.cleanup();
  }

  private setStatus(status: CallStatus) {
    if (this.status === status) return;
    this.status = status;
    this.events.onStatus?.(status);
  }

  private cleanup() {
    this.abort.abort();
    if (this.ping) clearInterval(this.ping);
    this.ping = null;
    this.channel?.close();
    this.channel = null;
    this.pc?.close();
    this.pc = null;
    this.mic?.getTracks().forEach((t) => t.stop());
    this.mic = null;
    if (this.audio) {
      this.audio.pause();
      this.audio.srcObject = null;
    }
  }
}
