// The panel's "Speak in …" line, from the languages the backend reports (its VOICE_LANGUAGES).

const LANGUAGE_NAMES: Record<string, string[]> = { en: ["English"], ta: ["தமிழ்", "Tanglish"] };

/** "Speak in English." or "Speak in English, தமிழ் or Tanglish." Unknown codes are left out. */
export function speakInLine(codes: readonly string[]): string {
  const names = ["en", ...codes.filter((c) => c !== "en")].flatMap((c) => LANGUAGE_NAMES[c] ?? []);
  const list = names.length > 1 ? `${names.slice(0, -1).join(", ")} or ${names.at(-1)}` : names[0];
  return `Speak in ${list}.`;
}
