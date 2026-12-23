/**
 * Verifies every number mentioned in an AI-generated sentence exists in the supplied data.
 * Any sentence containing an unsupported number is discarded so Gemini never invents specs.
 */

export function collectNumbers(input: unknown, set = new Set<string>()): Set<string> {
  if (input === null || input === undefined) return set;
  if (typeof input === "number" && Number.isFinite(input)) {
    const abs = Math.abs(input);
    set.add(String(abs));
    set.add(String(Math.round(abs)));
    set.add(abs.toFixed(1));
    set.add(abs.toFixed(2));
    // Indian lakh/crore equivalents for INR values
    if (abs >= 1_00_000) {
      const lakh = abs / 1_00_000;
      set.add(lakh.toFixed(1));
      set.add(lakh.toFixed(2));
      set.add(String(Number(lakh.toFixed(2))));
      set.add(String(Math.round(lakh)));
    }
    if (abs >= 1_00_00_000) {
      const cr = abs / 1_00_00_000;
      set.add(cr.toFixed(1));
      set.add(cr.toFixed(2));
      set.add(String(Number(cr.toFixed(2))));
    }
    return set;
  }
  if (typeof input === "string") {
    const matches = input.replace(/,/g, "").match(/\d+(?:\.\d+)?/g);
    if (matches) matches.forEach((m) => set.add(m));
    return set;
  }
  if (Array.isArray(input)) {
    input.forEach((item) => collectNumbers(item, set));
    return set;
  }
  if (typeof input === "object") {
    Object.values(input as Record<string, unknown>).forEach((v) => collectNumbers(v, set));
  }
  return set;
}

const IGNORED_SMALL_INTEGERS = new Set(["1", "2", "3", "4", "5", "6", "7", "8", "10", "100"]);

function isNumberAllowed(numStr: string, allowed: Set<string>): boolean {
  const cleaned = numStr.replace(/,/g, "");
  if (allowed.has(cleaned)) return true;
  if (IGNORED_SMALL_INTEGERS.has(cleaned)) return true;
  const val = Number(cleaned);
  if (!Number.isFinite(val)) return true;
  // Allow rounded match within 0.05 for formatted decimals
  for (const a of allowed) {
    const av = Number(a);
    if (Number.isFinite(av) && Math.abs(av - val) <= 0.05) return true;
  }
  return false;
}

export function filterUnsupportedNumberSentences(text: string, suppliedData: unknown): string {
  const allowed = collectNumbers(suppliedData);
  const sentences = text.split(/(?<=[.!?])\s+/);
  const kept = sentences.filter((sentence) => {
    const matches = sentence.replace(/,/g, "").match(/\b\d+(?:\.\d+)?\b/g);
    if (!matches) return true;
    return matches.every((m) => isNumberAllowed(m, allowed));
  });
  return kept.join(" ").trim();
}

export function filterUnsupportedList(items: string[], suppliedData: unknown): string[] {
  const allowed = collectNumbers(suppliedData);
  return items.filter((item) => {
    const matches = item.replace(/,/g, "").match(/\b\d+(?:\.\d+)?\b/g);
    if (!matches) return true;
    return matches.every((m) => isNumberAllowed(m, allowed));
  });
}
