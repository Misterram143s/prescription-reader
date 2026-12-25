# Demo video script (under three minutes)

Voice: synthetic Indian English (Prabhat). Disclosed on screen. Screen recording of the real app.

| # | Time | On screen | Voice |
|---|------|-----------|-------|
| 1 | 0:00-0:15 | Title card: "Read my prescription - what the handwriting says, or that it cannot be read." | "This is a prescription reader. You photograph a handwritten prescription, and it reads back what is written - or tells you it cannot read it. That second part is the whole point." |
| 2 | 0:15-0:40 | Open the app, choose the sample photo, press Read it. | "Here is a sample prescription, drawn in code for this demo - no real patient data. I choose the photo and press read." |
| 3 | 0:40-1:10 | Results: one medicine shown clearly with strength, frequency, duration; a second card in the amber "ask the pharmacist" block. | "One medicine came back clearly: name, strength, twice a day, thirty days. The second line did not. It is not shown as a medicine at all - it sits under 'ask the pharmacist', with the characters the model thought it saw." |
| 4 | 1:10-1:40 | Scroll to the code / terminal: `src/adapter.js`, the request, the model name. | "Underneath, one model call. The photo goes to Nebius Token Factory, to Nemotron 3.5 Super VL, a vision-language model, through the OpenAI-compatible chat completions endpoint - at runtime, directly, no router in between." |
| 5 | 1:40-2:10 | Terminal: `npm test`, tests passing; then the guardrail file. | "The rule is enforced in code, not in the prompt alone: anything below high confidence, anything missing a frequency, anything unreadable leaves the reading. Fifteen tests cover that, including the case where the model returns nonsense." |
| 6 | 2:10-2:35 | Card: links - repo, live demo, and the line "Code written by an AI agent under Parsika Jampanna's direction." | "The code was written by an AI agent under my direction. The app stores nothing, gives no dosing advice, and hands anything uncertain to the pharmacist." |

Rules the video must satisfy: public on YouTube, under three minutes, audio explains how the
project uses Nebius Token Factory, footage shows the project working end to end.
