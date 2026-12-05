import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { buildVoiceKnowledge, workNotes } from "./build-voice-knowledge.ts";
import {
  conversationText,
  excludeReason,
  loadExports,
  parseKeywords,
  parseRange,
  redact,
  renderDraft,
  reviewedWork,
  reviewReason,
  skipReason,
  WORK_MAX_CHARS,
  type Conversation,
  type Item,
} from "./work-knowledge-lib.ts";

// Made-up exports in the two formats (shapes of ChatGPT's and Claude's conversations.json).
const chatgpt = [
  {
    title: "LMS login",
    create_time: 1735689600, // 2025-01-01
    update_time: 1736035200, // 2025-01-05
    current_node: "c",
    mapping: {
      root: { message: null, parent: null },
      a: { parent: "root", message: { author: { role: "user" }, content: { content_type: "text", parts: ["How do I wire SAML SSO into our LMS?"] } } },
      b: { parent: "a", message: { author: { role: "assistant" }, content: { content_type: "text", parts: ["Use an IdP…"] } } },
      x: { parent: "a", message: { author: { role: "assistant" }, content: { content_type: "text", parts: ["(abandoned branch)"] } } },
      c: { parent: "b", message: { author: { role: "user" }, content: { content_type: "text", parts: ["Done, it works."] } } },
    },
  },
];
const claude = [
  {
    uuid: "u1",
    name: "RAG eval",
    created_at: "2025-06-02T10:00:00Z",
    updated_at: "2025-06-03T10:00:00Z",
    chat_messages: [
      { sender: "human", text: "My retrieval recall is low", content: [] },
      { sender: "assistant", text: "", content: [{ type: "text", text: "Try hybrid search." }] },
    ],
  },
];

function exportDir(): string {
  const dir = mkdtempSync(join(tmpdir(), "work-export-"));
  writeFileSync(join(dir, "conversations.json"), JSON.stringify(chatgpt));
  const sub = join(dir, "claude");
  mkdtempSync(sub); // ensure nested folders are walked
  writeFileSync(join(dir, "claude-conversations.json"), JSON.stringify(claude));
  writeFileSync(join(dir, "users.json"), JSON.stringify([{ uuid: "x", email_address: "a@b.c" }]));
  return dir;
}

test("reads both export formats, following ChatGPT's current branch", () => {
  const { conversations, unrecognized } = loadExports(exportDir());
  assert.equal(conversations.length, 2);
  const gpt = conversations.find((c) => c.source === "chatgpt")!;
  assert.deepEqual(gpt.turns.map((t) => t.text), ["How do I wire SAML SSO into our LMS?", "Use an IdP…", "Done, it works."]);
  assert.equal(gpt.start, "2025-01-01");
  assert.equal(gpt.end, "2025-01-05");
  const cl = conversations.find((c) => c.source === "claude")!;
  assert.deepEqual(cl.turns, [
    { role: "user", text: "My retrieval recall is low" },
    { role: "assistant", text: "Try hybrid search." },
  ]);
  assert.ok(unrecognized.some((f) => f.endsWith("users.json")));
});

test("redacts secrets, contacts, numbers, IPs and links locally", () => {
  const { text, count } = redact(
    "key sk-ant-abcdefghijklmnopqrstuv, mail me at someone@corp.com or +91 98765 43210, server 10.1.2.3, " +
      "see https://jira.corp.internal/browse/ABC-1, password: hunter2, AKIAABCDEFGHIJKLMNOP",
  );
  for (const leaked of ["sk-ant-", "someone@corp.com", "98765", "10.1.2.3", "jira.corp", "hunter2", "AKIAABCDEFGHIJKLMNOP"]) {
    assert.equal(text.includes(leaked), false, leaked);
  }
  assert.ok(count >= 7);
  // Ordinary technical text survives.
  assert.equal(redact("Upgraded pipecat 1.17.0 on 2025-03-04 with 3 workers").text, "Upgraded pipecat 1.17.0 on 2025-03-04 with 3 workers");
});

test("skips sensitive conversations whole", () => {
  const c = (title: string, user: string): Conversation => ({
    id: "c1", source: "claude", title, start: "", end: "", turns: [{ role: "user", text: user }],
  });
  assert.ok(skipReason(c("Salary negotiation", "hi")));
  assert.ok(skipReason(c("Help", "my CTC and my appraisal letter")));
  assert.equal(skipReason(c("Pipecat latency", "VAD stop secs")), null);
});

test("sends only the local id, redacted title and capped turns", () => {
  const c: Conversation = {
    id: "c7", source: "chatgpt", title: 'Deploy for "Acme" a@b.com', start: "2025-01-01", end: "2025-01-02",
    turns: [{ role: "user", text: "x".repeat(5000) }, { role: "assistant", text: "y".repeat(5000) }],
  };
  const { text } = conversationText(c);
  assert.ok(text.startsWith('<conversation id="c7" dates="2025-01-01 to 2025-01-02"'));
  assert.equal(text.includes("a@b.com"), false);
  assert.ok(text.length < 2200);
});

const item = (over: Partial<Item>): Item => ({
  category: "project", company: "ABOSS", public_client: "", title: "SSO integration for an LMS platform",
  summary: "He added SAML single sign-on.", technologies: ["SAML", "Python 3.12"], start: "2025-01", end: "2025-02",
  confidence: "high", needs_review: false, review_reason: "", conversation_ids: ["c1"], ...over,
});
const meta = { generated: "2026-12-04", sourcesThrough: "2025-02-10", title: "Work knowledge (draft)" };

test("draft keeps flagged items in a review section and is not publishable", () => {
  const md = renderDraft(
    [item({}), item({ category: "achievement", title: "Cut costs", needs_review: true, review_reason: "may be an internal metric" })],
    meta,
  );
  assert.match(md, /^---\nreviewed: false\nsources_through: 2025-02-10/);
  assert.match(md, /## ABOSS\n\n### Projects\n\n- \*\*SSO integration for an LMS platform\*\* \(January 2025 to February 2025\)/);
  assert.match(md, /## Needs your review\n\n- \[REVIEW\] \(ABOSS, Outcomes and impact\)/);
  assert.equal(md.includes("c1"), false); // conversation ids stay out of the file
  assert.ok("error" in reviewedWork(md));
});

test("draft groups by company, then category, projects in date order", () => {
  const md = renderDraft(
    [
      item({ title: "Later", start: "2026-10", end: "2026-11" }),
      item({ company: "Neorains", category: "role", title: "AI engineer", start: "2026-06", end: "present" }),
      item({ title: "Earlier", start: "2026-07", end: "2026-07" }),
    ],
    meta,
  );
  assert.ok(md.indexOf("## ABOSS") < md.indexOf("## Neorains"));
  assert.ok(md.indexOf("**Earlier** (July 2026)") < md.indexOf("**Later** (October 2026 to November 2026)"));
  assert.match(md, /## Neorains\n\n### Role\n\n- \*\*AI engineer\*\* \(June 2026 to present\)/);
});

test("client names, links, figures and an unclear company always need review", () => {
  assert.match(reviewReason(item({ public_client: "Shopify" })), /client name kept: Shopify/);
  for (const summary of ["He cut latency by 40%.", "He served 1200 users.", "See https://x.y", "Saved ₹5 lakh.", "It took 3 days.", "Ticket [URL]."]) {
    assert.match(reviewReason(item({ summary })), /link or a figure/, summary);
  }
  assert.match(reviewReason(item({ company: "" })), /company unclear/);
  assert.equal(reviewReason(item({ summary: "He migrated the API to OAuth 2.0 and Python 3." })), ""); // versions are fine
  const md = renderDraft([item({ public_client: "Shopify" })], meta);
  assert.ok(md.includes("[REVIEW]") && !md.includes("### Projects"));
});

test("the account folder is sent as a hint", () => {
  const { conversations } = loadExports(exportDir());
  assert.equal(conversations.find((c) => c.source === "chatgpt")!.account, undefined); // at the root: no account
  const c: Conversation = { id: "c1", source: "chatgpt", title: "t", start: "", end: "", account: "aboss", turns: [{ role: "user", text: "hi" }] };
  assert.match(conversationText(c).text, /account="aboss"/);
});

test("review gate: needs reviewed: true, no [REVIEW] marks, and a size limit", () => {
  const ok = "---\nreviewed: true\nsources_through: 2025-02-10\n---\n# Work\n<!-- note -->\n## Projects\n- **X** (2025-01): Built X.\n";
  assert.deepEqual(reviewedWork(ok), { text: "# Work\n\n## Projects\n- **X** (2025-01): Built X." });
  assert.ok("error" in reviewedWork(ok.replace("reviewed: true", "reviewed: false")));
  assert.ok("error" in reviewedWork(ok + "- [REVIEW] something\n"));
  assert.ok("text" in reviewedWork(ok + "<!-- resolve each [REVIEW] item -->\n")); // the how-to comment is fine
  assert.ok("error" in reviewedWork(ok + "a".repeat(WORK_MAX_CHARS)));
});

test("knowledge build includes work.md only when reviewed", () => {
  const dir = mkdtempSync(join(tmpdir(), "work-md-"));
  const path = join(dir, "work.md");
  assert.equal(workNotes(join(dir, "missing.md")), "");
  writeFileSync(path, "---\nreviewed: false\n---\n# Work\n- **X**: Built X.\n");
  assert.throws(() => workNotes(path), /not marked `reviewed: true`/);
  writeFileSync(path, "---\nreviewed: true\n---\n# Work\n- **X**: Built X.\n");
  assert.equal(buildVoiceKnowledge(workNotes(path)).work, "# Work\n- **X**: Built X.");
  assert.equal("work" in buildVoiceKnowledge(""), false);
});

test("your exclusions: keywords (whole words, any message) and date ranges", () => {
  assert.deepEqual(parseKeywords(["Acme, payroll", " c++ "]), ["acme", "payroll", "c++"]);
  assert.deepEqual(parseRange("2024-01-01..2024-03-31"), ["2024-01-01", "2024-03-31"]);
  assert.deepEqual(parseRange("..2024-12-31"), ["0000-00-00", "2024-12-31"]);
  assert.deepEqual(parseRange("2025-06-01.."), ["2025-06-01", "9999-12-31"]);
  for (const bad of ["..", "2024-01-01", "2024/01/01..2024/02/01"]) assert.throws(() => parseRange(bad), /--exclude-dates/);

  const c: Conversation = {
    id: "c1", source: "chatgpt", title: "SSO work", start: "2025-01-01", end: "2025-01-05",
    turns: [{ role: "user", text: "The Acme tenant needs SAML" }, { role: "assistant", text: "Use C++ here" }],
  };
  const ex = (keywords: string[], ranges: [string, string][] = []) => excludeReason(c, { keywords, ranges });
  assert.equal(ex([]), null);
  assert.equal(ex(["acme"]), 'keyword "acme"');
  assert.equal(ex(["c++"]), 'keyword "c++"'); // regex characters are literal
  assert.equal(ex(["acm"]), null); // whole words only
  assert.equal(ex(["sso"]), 'keyword "sso"'); // title counts
  assert.equal(ex([], [parseRange("2025-01-04..2025-02-01")]), "dates 2025-01-04..2025-02-01"); // overlap
  assert.equal(ex([], [parseRange("2025-01-06..")]), null);
});
