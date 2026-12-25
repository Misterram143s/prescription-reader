import test from "node:test";
import assert from "node:assert/strict";
import { normaliseRead, normaliseMedicine, isComplete, CONFIDENCE } from "../src/schema.js";
import { split, summary } from "../src/guardrail.js";

test("a low-confidence line never reaches the reading", () => {
  const read = normaliseRead({
    medicines: [
      { name: "Metformin", strength: "500 mg", frequency: "twice a day", duration: "30 days", confidence: "high" },
      { name: "Amlodipine", strength: "5 mg", frequency: "once a day", duration: "30 days", confidence: "low", raw: "Amlodipin 5" },
    ],
  });
  const { shown, ask } = split(read);
  assert.equal(shown.length, 1);
  assert.equal(shown[0].name, "Metformin");
  assert.equal(ask.length, 1);
  assert.equal(ask[0].name, "Amlodipine");
  assert.match(ask[0].reason, /not read clearly/);
  assert.equal(ask[0].seen, "Amlodipin 5");
});

test("a medicine missing how often it is taken goes to the pharmacist", () => {
  const read = normaliseRead({
    medicines: [{ name: "Cetirizine", strength: "10 mg", confidence: "high" }],
  });
  const { shown, ask } = split(read);
  assert.equal(shown.length, 0);
  assert.equal(ask.length, 1);
  assert.match(ask[0].reason, /how often/);
});

test("unreadable fragments are carried through verbatim", () => {
  const read = normaliseRead({ medicines: [], unreadable: ["  ?Telmisartan 40  ", ""] });
  const { ask } = split(read);
  assert.equal(ask.length, 1);
  assert.equal(ask[0].seen, "?Telmisartan 40");
  assert.equal(ask[0].reason, "could not be read");
});

test("confidence we did not ask for is treated as low, not trusted", () => {
  const m = normaliseMedicine({ name: "X", frequency: "twice a day", confidence: "pretty sure" });
  assert.equal(m.confidence, CONFIDENCE.LOW);
});

test("a missing name drops the entry entirely", () => {
  assert.equal(normaliseMedicine({ strength: "5 mg", frequency: "once a day" }), null);
  const read = normaliseRead({ medicines: [{ strength: "5 mg" }] });
  assert.equal(read.medicines.length, 0);
});

test("an empty or broken model response reads as nothing, never as a guess", () => {
  assert.deepEqual(normaliseRead(null), { medicines: [], unreadable: [], notes: [] });
  assert.deepEqual(normaliseRead({ medicines: "nope" }), { medicines: [], unreadable: [], notes: [] });
  assert.match(summary(normaliseRead(null)), /Show the prescription to the pharmacist/);
});

test("the summary counts both sides and never mentions a dose instruction", () => {
  const read = normaliseRead({
    medicines: [
      { name: "Metformin", strength: "500 mg", frequency: "twice a day", confidence: "high" },
      { name: "Amlodipine", strength: "5 mg", confidence: "low" },
    ],
    unreadable: ["one line under the signature"],
  });
  const s = summary(read);
  assert.match(s, /1 medicine read clearly/);
  assert.match(s, /2 lines need the pharmacist/);
  assert.doesNotMatch(s, /take|increase|stop|dose/i);
});

test("isComplete needs a name and a frequency", () => {
  assert.equal(isComplete({ name: "A", frequency: "once a day" }), true);
  assert.equal(isComplete({ name: "A", frequency: "" }), false);
  assert.equal(isComplete({ name: "", frequency: "once a day" }), false);
});
