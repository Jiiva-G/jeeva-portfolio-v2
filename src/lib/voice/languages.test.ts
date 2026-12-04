import assert from "node:assert/strict";
import test from "node:test";

import { speakInLine } from "./languages.ts";

test("the Speak-in line follows the backend's languages", () => {
  assert.equal(speakInLine(["en"]), "Speak in English.");
  assert.equal(speakInLine([]), "Speak in English.");
  assert.equal(speakInLine(["en", "ta"]), "Speak in English, தமிழ் or Tanglish.");
  assert.equal(speakInLine(["ta", "en", "xx"]), "Speak in English, தமிழ் or Tanglish.");
});
