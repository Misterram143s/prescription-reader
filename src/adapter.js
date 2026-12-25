// One small seam between the app and whichever model reads the page.
//
// The app only ever calls readPrescription({ imageBase64, mimeType }) and gets
// back the model's raw JSON. Everything provider-specific lives here, so moving
// from the offline stub to Nebius Token Factory is a change of environment
// variables, not a rewrite.
//
// Nebius Token Factory exposes an OpenAI-compatible chat completions endpoint.
// Base URL and model are configuration because they move: verify them against
// https://docs.nebius.com when the API key exists.

export const DEFAULT_CONFIG = {
  provider: process.env.PR_PROVIDER || (process.env.NEBIUS_API_KEY ? "nebius" : "stub"),
  baseUrl: process.env.NEBIUS_BASE_URL || "https://api.studio.nebius.com/v1",
  model: process.env.NEBIUS_MODEL || "nvidia/Nemotron-3.5-Super-VL",
  apiKey: process.env.NEBIUS_API_KEY || "",
  maxTokens: Number(process.env.PR_MAX_TOKENS || 900),
  temperature: 0,
};

export const SYSTEM_PROMPT = `You read handwritten medical prescriptions and report only what is actually written.

Return JSON only, in this exact shape:
{"medicines":[{"name":"","strength":"","frequency":"","duration":"","timing":"","confidence":"high|medium|low","raw":"the exact characters you read"}],"unreadable":["fragments you could not read"],"notes":[]}

Rules:
- Copy what is written. Never infer a drug from what is usually prescribed with another.
- If a letter or a digit is unclear, lower the confidence. If the name itself is unclear, do not put it in medicines: put the fragment in unreadable.
- confidence is high only when you would defend every character of the name, the strength and the frequency.
- Do not add advice, doses to take, or interpretations. Do not translate.
- If the image is not a prescription, return empty arrays.`;

export function buildRequest({ imageBase64, mimeType = "image/jpeg" }, config = DEFAULT_CONFIG) {
  return {
    model: config.model,
    temperature: config.temperature,
    max_tokens: config.maxTokens,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      {
        role: "user",
        content: [
          { type: "text", text: "Read this prescription. Report only what is written." },
          { type: "image_url", image_url: { url: `data:${mimeType};base64,${imageBase64}` } },
        ],
      },
    ],
  };
}

export function parseModelContent(content) {
  if (typeof content !== "string" || !content.trim()) return null;
  const fenced = content.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const body = (fenced ? fenced[1] : content).trim();
  try {
    return JSON.parse(body);
  } catch {
    const first = body.indexOf("{");
    const last = body.lastIndexOf("}");
    if (first === -1 || last <= first) return null;
    try {
      return JSON.parse(body.slice(first, last + 1));
    } catch {
      return null;
    }
  }
}

// Offline fixture: lets the UI, the guardrail and the demo work with no key at
// all. It is deliberately a poor read - one clear medicine, one smudged - so the
// guardrail is visible the first time anyone opens the app.
export const STUB_CONTENT = JSON.stringify({
  medicines: [
    { name: "Metformin", strength: "500 mg", frequency: "twice a day", duration: "30 days", timing: "after food", confidence: "high", raw: "Metformin 500mg BD x 30d" },
    { name: "Amlodipine", strength: "5 mg", frequency: "", duration: "", timing: "", confidence: "low", raw: "Amlodip?ne 5" },
  ],
  unreadable: ["line under the signature"],
  notes: [],
});

export async function readPrescription(input, config = DEFAULT_CONFIG) {
  if (config.provider === "stub") {
    return { raw: STUB_CONTENT, provider: "stub", model: "stub" };
  }
  if (!config.apiKey) {
    throw new Error("No API key configured. Set NEBIUS_API_KEY, or run with PR_PROVIDER=stub.");
  }
  const res = await fetch(`${config.baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify(buildRequest(input, config)),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`model call failed: ${res.status} ${detail.slice(0, 200)}`);
  }
  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content ?? "";
  return { raw: parseModelContent(content) ? content : "", provider: "nebius", model: config.model };
}
