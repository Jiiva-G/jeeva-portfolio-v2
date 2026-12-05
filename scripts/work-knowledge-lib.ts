// Shared, side-effect-free pieces of the work-knowledge pipeline (scripts/draft-work-knowledge.ts)
// and its review gate (scripts/build-voice-knowledge.ts). Tested in work-knowledge.test.ts.
//
// Pipeline: ChatGPT / Claude export (local folder, never committed) → local redaction and skipping
// → Claude drafts public-safe items → knowledge/work.draft.md → Jeeva reviews and saves it as
// knowledge/work.md with `reviewed: true` → only then does the knowledge build include it.

import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

// ── Exports ──────────────────────────────────────────────────────────────────

export type Turn = { role: "user" | "assistant"; text: string };
export type Conversation = {
  id: string; // stable local id (c1, c2…): only this, never the title, is sent as a reference
  source: "chatgpt" | "claude";
  title: string;
  start: string; // YYYY-MM-DD
  end: string; // YYYY-MM-DD (last update)
  turns: Turn[];
  account?: string; // the export's top-level folder (e.g. "aboss"): which chat account it came from
};

const day = (d: Date) => (Number.isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 10));

function chatgptText(content: unknown): string {
  // content.parts holds strings, or objects for images/files (skipped).
  const parts = (content as { parts?: unknown[] } | undefined)?.parts ?? [];
  return parts.filter((p): p is string => typeof p === "string").join("\n").trim();
}

type ChatGPTNode = {
  message?: { author?: { role?: string }; content?: { content_type?: string; parts?: unknown[] } } | null;
  parent?: string | null;
};
type ClaudeMessage = { sender?: string; text?: unknown; content?: { type?: string; text?: unknown }[] };

/** One ChatGPT export conversation (has `mapping`): the branch ending at current_node, in order. */
export function parseChatGPT(raw: Record<string, unknown>): Omit<Conversation, "id"> | null {
  const mapping = raw.mapping as Record<string, ChatGPTNode> | undefined;
  if (!mapping) return null;
  const turns: Turn[] = [];
  let node = (raw.current_node as string | undefined) ?? Object.keys(mapping).at(-1);
  const seen = new Set<string>();
  while (node && mapping[node] && !seen.has(node)) {
    seen.add(node);
    const msg = mapping[node].message;
    const role = msg?.author?.role;
    if ((role === "user" || role === "assistant") && msg?.content?.content_type === "text") {
      const text = chatgptText(msg.content);
      if (text) turns.unshift({ role, text });
    }
    node = mapping[node].parent ?? undefined;
  }
  const secs = (v: unknown) => (typeof v === "number" ? new Date(v * 1000) : new Date(NaN));
  return {
    source: "chatgpt",
    title: String(raw.title ?? ""),
    start: day(secs(raw.create_time)),
    end: day(secs(raw.update_time ?? raw.create_time)),
    turns,
  };
}

/** One Claude export conversation (has `chat_messages`). */
export function parseClaude(raw: Record<string, unknown>): Omit<Conversation, "id"> | null {
  const messages = raw.chat_messages as ClaudeMessage[] | undefined;
  if (!Array.isArray(messages)) return null;
  const turns: Turn[] = [];
  for (const m of messages) {
    const role = m?.sender === "human" ? "user" : m?.sender === "assistant" ? "assistant" : null;
    if (!role) continue;
    let text = typeof m.text === "string" ? m.text : "";
    if (!text && Array.isArray(m.content)) {
      text = m.content.flatMap((b) => (b?.type === "text" && typeof b.text === "string" ? [b.text] : [])).join("\n");
    }
    if (text.trim()) turns.push({ role, text: text.trim() });
  }
  return {
    source: "claude",
    title: String(raw.name ?? ""),
    start: day(new Date(String(raw.created_at ?? ""))),
    end: day(new Date(String(raw.updated_at ?? raw.created_at ?? ""))),
    turns,
  };
}

/** Every *.json under `dir` that is an array of ChatGPT or Claude conversations. */
export function loadExports(dir: string): { conversations: Conversation[]; files: string[]; unrecognized: string[] } {
  const files: string[] = [];
  const unrecognized: string[] = [];
  const conversations: Conversation[] = [];
  const walk = (d: string) => {
    for (const name of readdirSync(d)) {
      const p = join(d, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (name.toLowerCase().endsWith(".json")) files.push(p);
    }
  };
  walk(dir);
  for (const file of files.sort()) {
    let data: unknown;
    try {
      data = JSON.parse(readFileSync(file, "utf8"));
    } catch {
      unrecognized.push(file);
      continue;
    }
    if (!Array.isArray(data) || !data.length || typeof data[0] !== "object") {
      unrecognized.push(file); // users.json, projects.json, settings…: not conversations
      continue;
    }
    let found = 0;
    const parts = relative(dir, file).split(/[\\/]/);
    const account = parts.length > 1 ? parts[0] : undefined;
    for (const raw of data as Record<string, unknown>[]) {
      const c = parseChatGPT(raw) ?? parseClaude(raw);
      if (c && c.turns.length) {
        conversations.push({ id: `c${conversations.length + 1}`, ...c, ...(account ? { account } : {}) });
        found++;
      }
    }
    if (!found) unrecognized.push(file);
  }
  return { conversations, files, unrecognized };
}

// ── Local protection, before anything leaves the machine ─────────────────────

const REDACTIONS: [RegExp, string][] = [
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g, "[REDACTED-KEY]"],
  [/\b(?:sk|pk|rk)[-_](?:live|test|ant|proj)?[-_]?[A-Za-z0-9_-]{16,}\b/g, "[REDACTED-SECRET]"],
  [/\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/g, "[REDACTED-SECRET]"],
  [/\b(?:ghp|gho|ghs|ghu|github_pat|glpat|xox[abpr])[-_][A-Za-z0-9_-]{10,}\b/g, "[REDACTED-SECRET]"],
  [/\bAIza[0-9A-Za-z_-]{30,}\b/g, "[REDACTED-SECRET]"],
  [/\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{5,}\b/g, "[REDACTED-TOKEN]"],
  [/\b(?:password|passwd|pwd|secret|api[_-]?key|token|bearer)\s*[:=]\s*\S+/gi, "[REDACTED-CREDENTIAL]"],
  [/\b[A-Za-z][A-Za-z0-9+.-]*:\/\/[^\s:@/]+:[^\s@/]+@/g, "[REDACTED-URL-CREDENTIAL]@"],
  [/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "[REDACTED-EMAIL]"],
  [/(?:\+?\d{1,3}[\s-]?)?(?:\(?\d{2,5}\)?[\s-]?)\d{3,5}[\s-]?\d{4,6}\b/g, "[REDACTED-NUMBER]"],
  [/\b\d{4}\s?\d{4}\s?\d{4}\b/g, "[REDACTED-NUMBER]"], // Aadhaar-like
  [/\b[A-Z]{5}\d{4}[A-Z]\b/g, "[REDACTED-ID]"], // PAN-like
  [/\b(?:\d{1,3}\.){3}\d{1,3}\b/g, "[REDACTED-IP]"],
  [/\bhttps?:\/\/[^\s)>\]]+/g, "[URL]"], // internal links, tickets, dashboards
  [/\b[A-Za-z0-9+/]{40,}={0,2}(?![A-Za-z0-9+/=])/g, "[REDACTED-BLOB]"],
];

export function redact(text: string): { text: string; count: number } {
  let count = 0;
  let out = text;
  for (const [re, label] of REDACTIONS) {
    out = out.replace(re, () => {
      count++;
      return label;
    });
  }
  return { text: out, count };
}

// Conversations about these are skipped whole, locally: they never go to the API.
export const SKIP_TOPICS =
  /\b(salary|ctc|payslip|pay slip|appraisal|increment|offer letter|resignation|notice period|hike|compensation|bank account|ifsc|aadhaar|aadhar|pan card|passport|medical|diagnos|prescription|therapy|loan|emi|credit card|tax return|itr)\b/i;

export function skipReason(c: Conversation): string | null {
  if (SKIP_TOPICS.test(c.title)) return "sensitive topic in title";
  const userText = c.turns.filter((t) => t.role === "user").map((t) => t.text).join(" ");
  const hits = userText.match(new RegExp(SKIP_TOPICS.source, "gi"))?.length ?? 0;
  if (hits >= 2) return "sensitive topic in messages";
  return null;
}

/** The text sent for one conversation: visitor-side (user) turns kept longer than replies. */
export function conversationText(c: Conversation, userChars = 1500, assistantChars = 400): { text: string; redactions: number } {
  let redactions = 0;
  const lines = c.turns.map((t) => {
    const cut = t.text.slice(0, t.role === "user" ? userChars : assistantChars);
    const r = redact(cut);
    redactions += r.count;
    return `${t.role === "user" ? "ME" : "AI"}: ${r.text}`;
  });
  const title = redact(c.title);
  redactions += title.count;
  const account = c.account ? ` account="${c.account.replace(/[^\w .-]/g, "")}"` : "";
  return {
    text: `<conversation id="${c.id}" dates="${c.start} to ${c.end}"${account} title="${title.text.replace(/"/g, "'")}">\n${lines.join("\n")}\n</conversation>`,
    redactions,
  };
}

// ── Draft items and markdown ─────────────────────────────────────────────────

export const CATEGORIES = ["role", "project", "achievement", "technology", "workflow", "skill"] as const;
export type Item = {
  category: (typeof CATEGORIES)[number];
  company: string; // employer the work was for, "" if unclear
  public_client: string; // a well-known public client named in the item, "" if none (always flagged)
  title: string;
  summary: string;
  technologies: string[];
  start: string; // YYYY-MM or ""
  end: string; // YYYY-MM, "present" or ""
  confidence: "high" | "medium" | "low";
  needs_review: boolean;
  review_reason: string;
  conversation_ids: string[];
};

export const ITEMS_SCHEMA = {
  type: "object",
  properties: {
    items: {
      type: "array",
      items: {
        type: "object",
        properties: {
          category: { type: "string", enum: [...CATEGORIES] },
          company: { type: "string" },
          public_client: { type: "string" },
          title: { type: "string" },
          summary: { type: "string" },
          technologies: { type: "array", items: { type: "string" } },
          start: { type: "string" },
          end: { type: "string" },
          confidence: { type: "string", enum: ["high", "medium", "low"] },
          needs_review: { type: "boolean" },
          review_reason: { type: "string" },
          conversation_ids: { type: "array", items: { type: "string" } },
        },
        required: ["category", "company", "public_client", "title", "summary", "technologies", "start", "end", "confidence", "needs_review", "review_reason", "conversation_ids"],
        additionalProperties: false,
      },
    },
  },
  required: ["items"],
  additionalProperties: false,
} as const;

export const REVIEW_MARK = "[REVIEW]";
const HEADINGS: Record<Item["category"], string> = {
  role: "Role",
  project: "Projects",
  achievement: "Outcomes and impact",
  technology: "Technologies and tools",
  workflow: "How he works",
  skill: "Skills",
};

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** "2026-10" → "October 2026" (spoken well); anything else as is. */
function month(d: string): string {
  const m = d.match(/^(\d{4})-(\d{2})$/);
  return m && MONTHS[Number(m[2]) - 1] ? `${MONTHS[Number(m[2]) - 1]} ${m[1]}` : d;
}

function when(i: Item): string {
  if (!i.start && !i.end) return "date unknown";
  if (i.start && i.end && i.start !== i.end) return `${month(i.start)} to ${month(i.end)}`;
  return month(i.start || i.end);
}

function bullet(i: Item): string {
  const tech = i.technologies.length ? ` Technologies: ${i.technologies.join(", ")}.` : "";
  return `- **${i.title}** (${when(i)}): ${i.summary}${tech}`;
}

// Links, redaction placeholders and figures (IDs, amounts, counts, percentages, durations) must not
// reach the public file; versions inside the technologies list are fine.
const FIGURES =
  /https?:\/\/|www\.|\[(?:URL|REDACTED)|\b\d{3,}\b|\d\s?%|[$₹€£]\s?\d|\b\d+(?:\.\d+)?\s?(?:x|ms|sec|secs|seconds|minutes?|hours?|days?|weeks?|months?|users?|customers?|clients?|requests?|k|m|lakhs?|crores?)\b/i;

/** Why this item must be checked by hand before it can be published, or "". */
export function reviewReason(i: Item): string {
  const why: string[] = [];
  if (i.needs_review) why.push(i.review_reason || "flagged by the draft");
  if (i.public_client.trim()) why.push(`client name kept: ${i.public_client.trim()} (confirm it may be named)`);
  if (FIGURES.test(`${i.title} ${i.summary}`)) why.push("contains a link or a figure; remove it");
  if (!i.company.trim()) why.push("company unclear");
  return why.join("; ");
}

/** Markdown for review, grouped by company, then by category (projects in date order). Items that
 *  need a check go under "Needs your review" with a [REVIEW] mark, which blocks publishing. */
export function renderDraft(items: Item[], meta: { generated: string; sourcesThrough: string; title: string }): string {
  const ok = items.filter((i) => !reviewReason(i));
  const flagged = items.filter((i) => reviewReason(i));
  const out = [
    "---",
    "reviewed: false",
    `sources_through: ${meta.sourcesThrough}`,
    `generated: ${meta.generated}`,
    "---",
    "",
    `# ${meta.title}`,
    "",
    "<!-- How to review: this file becomes part of the PUBLIC voice assistant's knowledge.",
    "     1. Read every line. Delete or rewrite anything you wouldn't say to a stranger.",
    "     2. Resolve each [REVIEW] item: rewrite it into a normal section, or delete it.",
    "     3. Set `reviewed: true` above and save as knowledge/work.md.",
    "     The knowledge build refuses the file while reviewed is false or any [REVIEW] mark remains. -->",
    "",
  ];
  const byDate = (a: Item, b: Item) => (a.start || a.end || "9").localeCompare(b.start || b.end || "9");
  const companies = [...new Set(ok.map((i) => i.company.trim()))];
  for (const company of companies) {
    out.push(`## ${company}`, "");
    for (const cat of CATEGORIES) {
      const list = ok.filter((i) => i.company.trim() === company && i.category === cat).sort(byDate);
      if (list.length) out.push(`### ${HEADINGS[cat]}`, "", ...list.map(bullet), "");
    }
  }
  if (flagged.length) {
    out.push("## Needs your review", "");
    for (const i of flagged) {
      const where = [i.company.trim() || "company unclear", HEADINGS[i.category]].join(", ");
      out.push(`- ${REVIEW_MARK} (${where}) ${bullet(i).slice(2)} — why: ${reviewReason(i)}`);
    }
    out.push("");
  }
  return out.join("\n");
}

// ── Front matter and the review gate ─────────────────────────────────────────

export function frontMatter(md: string): { meta: Record<string, string>; body: string } {
  const m = md.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!m) return { meta: {}, body: md };
  const meta: Record<string, string> = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([A-Za-z_]+):\s*(.*)$/);
    if (kv) meta[kv[1]] = kv[2].trim();
  }
  return { meta, body: md.slice(m[0].length) };
}

export const WORK_MAX_CHARS = 16_000; // ≈ 4,000 tokens: keeps the prompt small and replies fast

/** The reviewed text to publish, or an error explaining why the file can't be published. */
export function reviewedWork(md: string): { text: string } | { error: string } {
  const { meta, body } = frontMatter(md);
  if (meta.reviewed !== "true") return { error: "knowledge/work.md is not marked `reviewed: true`" };
  const text = body.replace(/<!--[\s\S]*?-->/g, "").replace(/\n{3,}/g, "\n\n").trim();
  if (text.includes(REVIEW_MARK)) return { error: `knowledge/work.md still contains ${REVIEW_MARK} items` }; // the how-to comment may mention it
  if (!text) return { error: "knowledge/work.md is empty" };
  if (text.length > WORK_MAX_CHARS) {
    return { error: `knowledge/work.md is ${text.length} characters; keep it under ${WORK_MAX_CHARS} (about 4,000 tokens)` };
  }
  return { text };
}

// ── Exclusions chosen by Jeeva before --send ─────────────────────────────────

export type Exclusions = { keywords: string[]; ranges: [string, string][] };

/** "a,b" values from repeated flags → trimmed, lower-cased keywords. */
export function parseKeywords(values: string[]): string[] {
  return values.flatMap((v) => v.split(",")).map((k) => k.trim().toLowerCase()).filter(Boolean);
}

/** "YYYY-MM-DD..YYYY-MM-DD" (either side may be empty: "..2024-12-31", "2025-06-01..") */
export function parseRange(value: string): [string, string] {
  const m = value.match(/^(\d{4}-\d{2}-\d{2})?\.\.(\d{4}-\d{2}-\d{2})?$/);
  if (!m || (!m[1] && !m[2])) throw new Error(`--exclude-dates must look like 2024-01-01..2024-03-31 (got "${value}")`);
  return [m[1] ?? "0000-00-00", m[2] ?? "9999-12-31"];
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Why Jeeva's own exclusions drop this conversation, or null. Keywords match whole words in the
 *  title or any message; a date range drops conversations whose dates overlap it. */
export function excludeReason(c: Conversation, ex: Exclusions): string | null {
  for (const [from, to] of ex.ranges) {
    if (c.start && c.end && c.start <= to && c.end >= from) return `dates ${from}..${to}`;
  }
  if (ex.keywords.length) {
    const haystack = [c.title, ...c.turns.map((t) => t.text)].join("\n");
    for (const k of ex.keywords) {
      if (new RegExp(`(^|[^\\p{L}\\p{N}])${escape(k)}($|[^\\p{L}\\p{N}])`, "iu").test(haystack)) return `keyword "${k}"`;
    }
  }
  return null;
}
