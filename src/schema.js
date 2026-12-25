// The shape the vision model must return, and the only shape the UI trusts.
// Anything else is treated as a failed read rather than quietly repaired: a
// plausible-looking guess is the one outcome this app must never produce.

export const CONFIDENCE = { HIGH: "high", MEDIUM: "medium", LOW: "low" };

const FREQ = /^(once|twice|three times|four times)\b/i;

export function emptyRead() {
  return { medicines: [], unreadable: [], notes: [] };
}

// Coerce one medicine entry. Returns null when the entry cannot be trusted at
// all, so the caller can move it to the unreadable list instead of showing a
// half-parsed medicine.
export function normaliseMedicine(raw) {
  if (!raw || typeof raw !== "object") return null;
  const name = typeof raw.name === "string" ? raw.name.trim() : "";
  if (!name) return null;
  const confidence = [CONFIDENCE.HIGH, CONFIDENCE.MEDIUM, CONFIDENCE.LOW].includes(raw.confidence)
    ? raw.confidence
    : CONFIDENCE.LOW;
  return {
    name,
    strength: typeof raw.strength === "string" ? raw.strength.trim() : "",
    frequency: typeof raw.frequency === "string" ? raw.frequency.trim() : "",
    duration: typeof raw.duration === "string" ? raw.duration.trim() : "",
    timing: typeof raw.timing === "string" ? raw.timing.trim() : "",
    confidence,
    raw: typeof raw.raw === "string" ? raw.raw.trim() : "",
  };
}

export function normaliseRead(raw) {
  const out = emptyRead();
  if (!raw || typeof raw !== "object") return out;
  const list = Array.isArray(raw.medicines) ? raw.medicines : [];
  for (const item of list) {
    const m = normaliseMedicine(item);
    if (m) out.medicines.push(m);
  }
  if (Array.isArray(raw.unreadable)) {
    out.unreadable = raw.unreadable
      .map((u) => (typeof u === "string" ? u.trim() : ""))
      .filter(Boolean);
  }
  if (Array.isArray(raw.notes)) {
    out.notes = raw.notes.map((n) => (typeof n === "string" ? n.trim() : "")).filter(Boolean);
  }
  return out;
}

// True when the entry has enough on it to be shown as a reading: a name and a
// frequency we can state without hedging.
export function isComplete(m) {
  return Boolean(m.name && m.frequency && FREQ.test(m.frequency));
}
