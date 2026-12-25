# Read my prescription

Photograph a handwritten prescription; the page reads back what is written: each medicine, its
strength, how often and for how long. Anything it cannot read clearly is listed separately for
the pharmacist.

The rule the app is built around: **it never guesses a medicine.** A line the model is not sure
about leaves the reading and lands in an "ask the pharmacist" list, with the characters it
thought it saw kept next to it, so the person can point at the paper in the shop. It gives no
dosing advice and says plainly that it is not medical advice.

## Run it

```bash
npm test          # 15 tests: the guardrail, the schema, the model adapter
npm run dev       # http://localhost:8099
```

With no configuration the app runs on a stub reader, so the UI, the guardrail and the demo work
without a key. To read real photographs, point it at Nebius Token Factory:

```bash
export NEBIUS_API_KEY=...            # Token Factory key
export NEBIUS_MODEL=nvidia/Nemotron-3.5-Super-VL
export NEBIUS_BASE_URL=https://api.studio.nebius.com/v1   # verify against docs.nebius.com
npm run dev
```

`PR_PROVIDER=stub` forces the stub even when a key is present.

## How it is put together

- `src/adapter.js` - the only place that knows about the model. One function,
  `readPrescription({ imageBase64, mimeType })`, one prompt, OpenAI-compatible chat completions.
  Swapping provider is a change of environment variables, not a rewrite.
- `src/schema.js` - the shape the model must return, and the coercion that treats anything
  unexpected as "low confidence" rather than trusting it.
- `src/guardrail.js` - the split between what is shown and what goes to the pharmacist, plus the
  one-sentence summary.
- `src/server.js` - one page, one endpoint, the photo read in memory and dropped. No accounts, no
  storage.
- `public/index.html` - the page: file picker, preview, results.

## Why the guardrail is the product

Handwritten prescriptions are the norm in Indian clinics and they are frequently illegible. A
tool that confidently renders "Amlodipine 5 mg" from a smudge is worse than no tool. So the
failure mode is designed: low confidence, a missing frequency, or a fragment the model could not
resolve all route to the pharmacist list, and the reading shows only what survived that filter.
