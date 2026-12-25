// The rule this app is built around: never turn a smudged line into a confident
// medicine. Anything the model is not sure about leaves the reading and lands in
// a plain "ask the pharmacist" list, with the text it thought it saw kept
// alongside so the person can point at it in the shop.
import { CONFIDENCE, isComplete } from "./schema.js";

export const THRESHOLD = { high: 0.8, medium: 0.5 };

export function split(read, { minConfidence = CONFIDENCE.HIGH } = {}) {
  const shown = [];
  const ask = [];

  for (const m of read.medicines) {
    const tooUnsure = minConfidence === CONFIDENCE.HIGH && m.confidence !== CONFIDENCE.HIGH;
    if (tooUnsure || !isComplete(m)) {
      ask.push({
        reason: tooUnsure ? "not read clearly" : "missing the dose or how often",
        seen: m.raw || m.name,
        name: m.name,
      });
    } else {
      shown.push(m);
    }
  }

  for (const text of read.unreadable) {
    ask.push({ reason: "could not be read", seen: text, name: "" });
  }

  return { shown, ask };
}

// One sentence a person can act on, with no dosing advice anywhere in it.
export function summary(read, { minConfidence = CONFIDENCE.HIGH } = {}) {
  const { shown, ask } = split(read, { minConfidence });
  if (!shown.length && !ask.length) {
    return "Nothing on this page could be read as a medicine. Show the prescription to the pharmacist.";
  }
  const parts = [];
  parts.push(`${shown.length} medicine${shown.length === 1 ? "" : "s"} read clearly.`);
  if (ask.length) parts.push(`${ask.length} line${ask.length === 1 ? "" : "s"} need the pharmacist.`);
  return parts.join(" ");
}
