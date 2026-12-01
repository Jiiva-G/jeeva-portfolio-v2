import assert from "node:assert/strict";
import test from "node:test";

import { links, systems } from "../src/data/portfolio.ts";
import { buildVoiceKnowledge, SCHEMA_VERSION } from "./build-voice-knowledge.ts";

const knowledge = buildVoiceKnowledge();
const text = JSON.stringify(knowledge);

test("has the schema version the voice agent expects", () => {
  assert.equal(knowledge.schemaVersion, SCHEMA_VERSION);
});

test("includes every project", () => {
  assert.deepEqual(
    knowledge.projects.map((p) => p.name),
    systems.map((s) => s.name),
  );
});

test("keeps unfinished work separate from contributions", () => {
  const vision = knowledge.projects.find((p) => p.name === "Alpha Vision");
  assert.ok(vision);
  assert.equal(vision.status, "In progress");
  assert.ok(vision.inProgress.length > 0);
});

test("leaves out contact email and file paths", () => {
  assert.equal(text.includes(links.email), false);
  assert.equal(text.includes("@"), false);
  assert.equal(/\.(pdf|webp|jpg|png)\b/.test(text), false);
});
