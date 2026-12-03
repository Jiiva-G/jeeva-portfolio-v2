// The message-confirmation card's fields and checks. The voice-agent backend checks the same rules
// again on Confirm (voice-agent: app/contact.py); keep the two in step.

export type Urgency = "low" | "medium" | "high";

export type CardFields = {
  visitor_name: string;
  contact: string;
  purpose: string;
  urgency: Urgency;
  follow_up: string;
};

export type CardField = keyof CardFields;

export const CARD_LIMITS: Record<Exclude<CardField, "urgency">, number> = {
  visitor_name: 100,
  contact: 120,
  purpose: 500,
  follow_up: 200,
};

const EMAIL = /^[^@\s]{1,64}@[^@\s]+\.[A-Za-z]{2,}$/;
const PHONE_CHARS = /^\+?[\d\s().-]+$/;

export function contactKind(value: string): "email" | "phone" | null {
  const v = value.trim();
  if (EMAIL.test(v)) return "email";
  if (PHONE_CHARS.test(v)) {
    const digits = v.replace(/\D/g, "");
    if (digits.length >= 7 && digits.length <= 15) return "phone";
  }
  return null;
}

export function cardErrors(f: CardFields): Partial<Record<CardField, string>> {
  const errors: Partial<Record<CardField, string>> = {};
  if (!f.visitor_name.trim()) errors.visitor_name = "Add your name.";
  if (!contactKind(f.contact)) errors.contact = "Enter a valid email address or phone number.";
  if (!f.purpose.trim()) errors.purpose = "Say briefly what it's about.";
  return errors;
}

/** Fields from the server, made safe for the form. */
export function toCardFields(raw: unknown): CardFields {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const str = (k: string) => (typeof r[k] === "string" ? (r[k] as string) : "");
  const urgency = str("urgency");
  return {
    visitor_name: str("visitor_name"),
    contact: str("contact"),
    purpose: str("purpose"),
    urgency: urgency === "low" || urgency === "high" ? urgency : "medium",
    follow_up: str("follow_up"),
  };
}
