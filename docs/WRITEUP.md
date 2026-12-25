# Read my prescription

## What it is

Photograph a handwritten prescription. The page reads back what is written: each medicine, its
strength, how often and for how long. Anything it cannot read clearly is listed separately for
the pharmacist, with the characters it thought it saw.

## Why it exists

In Indian clinics the prescription is often handwritten and often hard to read - for the patient
more than for the pharmacist, who knows the doctor's hand. The person holding the paper is the
one who cannot check it: they take a photo, squint at it at home, and guess.

A general chatbot will happily produce a confident reading of a smudge, and a confident wrong
medicine is worse than no answer. So the whole design is about the failure mode: the app shows
only what survived a confidence filter, and hands the rest to a human.

## How it works

1. The photo is sent to the server, which forwards it to a vision model on **Nebius Token
   Factory** (`nvidia/Nemotron-3.5-Super-VL`, an open vision-language model) through the
   OpenAI-compatible chat completions API. This is the only model call in the app and it happens
   at runtime, directly against Token Factory - no router, no other provider.
2. The model is instructed to return JSON only, with a confidence per medicine and an
   `unreadable` list for fragments it could not resolve. The prompt forbids inferring a drug from
   what is usually prescribed alongside another, and forbids adding advice.
3. The response is coerced through a schema (`src/schema.js`). Unknown confidence words become
   `low`; an entry without a name is dropped; a missing frequency is not filled in.
4. The guardrail (`src/guardrail.js`) splits the read: only `high` confidence entries with a name
   and a frequency are shown as a reading. Everything else goes to "ask the pharmacist", with the
   raw characters kept beside it.
5. Nothing is stored. No accounts, no database, no analytics. The photo lives in memory for the
   length of one request.

## Where Nebius is used, specifically

- Product: **Nebius Token Factory**.
- Model: `nvidia/Nemotron-3.5-Super-VL` (vision-language, 121B, 1M context, us-north1).
- Call site: `src/adapter.js`, `readPrescription()`, a `POST {baseUrl}/chat/completions` with the
  image as a data URL in the user message.
- Why this model: the task is reading handwriting in a photograph, which is exactly what a
  vision-language model is for, and it is priced for a public-interest tool ($0.30 per million
  input tokens, $0.90 per million output).
- A run costs a fraction of a cent: one photo is roughly 1-2k input tokens and a few hundred
  output tokens.

## What is honest about it

- It does not give dosing advice, and says so on the page.
- It cannot read what is not written: a prescription with no frequency gets "ask the
  pharmacist", not a guess.
- The model can still be wrong at high confidence. The app mitigates that by showing the raw
  characters next to each reading so the person can compare them with the paper, and by telling
  them to show the paper itself.
- No real patient data is in this repository. The sample image is synthetic, drawn with code, and
  labelled as such.

## What I would do next

- A confidence calibration pass on a set of real prescriptions, with the pharmacist's own reading
  as ground truth.
- A local-language read-back (Telugu and Hindi), since the person holding the paper may not read
  English.
- An offline mode using a small on-device model for the common cases, with Token Factory for the
  hard ones.
