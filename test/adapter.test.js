import test from "node:test";
import assert from "node:assert/strict";
import { parseModelContent, buildRequest, readPrescription, DEFAULT_CONFIG } from "../src/adapter.js";

test("plain JSON comes through", () => {
  assert.deepEqual(parseModelContent('{"medicines":[]}'), { medicines: [] });
});

test("JSON inside a code fence comes through", () => {
  const fenced = ["```json", '{"medicines":[{"name":"A"}]}', "```"].join("\n");
  assert.deepEqual(parseModelContent(fenced), { medicines: [{ name: "A" }] });
});

test("chatter around the JSON is tolerated", () => {
  assert.deepEqual(parseModelContent('Here you go: {"medicines":[]} hope that helps'), { medicines: [] });
});

test("no JSON at all returns null rather than something invented", () => {
  assert.equal(parseModelContent("I cannot read this image."), null);
  assert.equal(parseModelContent(""), null);
  assert.equal(parseModelContent(null), null);
});

test("the request carries the image and forbids guessing in the system prompt", () => {
  const req = buildRequest({ imageBase64: "abc123", mimeType: "image/png" });
  assert.equal(req.temperature, 0);
  const sys = req.messages[0].content;
  assert.match(sys, /Never infer a drug/);
  assert.match(sys, /unreadable/);
  const image = req.messages[1].content.find((c) => c.type === "image_url");
  assert.match(image.image_url.url, /^data:image\/png;base64,abc123$/);
});

test("the stub provider needs no key and returns a readable fixture", async () => {
  const out = await readPrescription({ imageBase64: "x" }, { ...DEFAULT_CONFIG, provider: "stub" });
  assert.equal(out.provider, "stub");
  const parsed = JSON.parse(out.raw);
  assert.equal(parsed.medicines.length, 2);
  assert.equal(parsed.medicines[1].confidence, "low");
});

test("asking for a real provider without a key fails loudly, not silently", async () => {
  await assert.rejects(
    () => readPrescription({ imageBase64: "x" }, { ...DEFAULT_CONFIG, provider: "nebius", apiKey: "" }),
    /No API key configured/,
  );
});
