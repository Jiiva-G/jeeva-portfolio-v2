// Same cases as the backend's tests/test_confirmation.py, so the widget and server agree on what
// a valid contact is. Run: npm run test:voice-card
import assert from "node:assert/strict";
import test from "node:test";

import { cardErrors, contactKind, toCardFields } from "./card.ts";

const cases: [string, "email" | "phone" | null][] = [
  ["asha@example.com", "email"],
  ["a.b+tag@mail.co.in", "email"],
  ["+91 98765 43210", "phone"],
  ["(044) 2345-6789", "phone"],
  ["asha at example dot com", null],
  ["asha@example", null],
  ["12345", null],
  ["", null],
];

for (const [value, kind] of cases) {
  test(`contactKind(${JSON.stringify(value)}) is ${kind}`, () => assert.equal(contactKind(value), kind));
}

test("Confirm needs a name, a valid contact and a purpose", () => {
  const fields = toCardFields({ visitor_name: "Asha", contact: "asha at example dot com", purpose: "RAG project", urgency: "ASAP" });
  assert.equal(fields.urgency, "medium");
  assert.deepEqual(Object.keys(cardErrors(fields)), ["contact"]);
  assert.deepEqual(cardErrors({ ...fields, contact: "asha@example.com" }), {});
  assert.deepEqual(Object.keys(cardErrors(toCardFields(null))).sort(), ["contact", "purpose", "visitor_name"]);
});
