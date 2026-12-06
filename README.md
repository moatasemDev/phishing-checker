# Phishing Email Checker

Paste a suspicious email and get a verdict (safe / suspicious / potential phishing) with a risk score, a confidence level, the signal checks that fired, and guidance on what to do next.

Frontend: React + TypeScript (Vite). Backend: Go, standard library only (net/http) — no framework.

## Architecture

Browser → POST /api/check → Go server → two analysis layers → one merged verdict

1. **Rules engine** (`analyzer.Analyze`): five deterministic signals with fixed points. Pure function, no network, unit-tested.
2. **AI layer** (`analyzer.AnalyzeWithAI`): an AI provider reads the email as fenced, untrusted data and returns a JSON score. Providers form their own fallback chain — **Groq first** (OpenAI-compatible API; free tier 1,000 requests/day per model: gpt-oss-120b → gpt-oss-20b → qwen3.8-27b), **then Gemini** (3.8 Flash → 3.5 Flash → 3.1 Flash-Lite — every ID verified against the account's own ListModels output; the 2.5 family is retired for new API users, a plain "3 Flash" ID does not exist, and each model carries its own free-tier daily quota of 20, so the chain spreads quota as well as outages). If every provider and model fails — or no key is set — the rules answer alone.

### The five signals (maxima sum to exactly 100)

| Signal | Points | Fires when |
| --- | --- | --- |
| Suspicious link | +30 | Any link shows a red flag: plain HTTP, real host hidden behind `@`, raw IP address, unusual length |
| Urgency and pressure | +25 | Two or more distinct pressure words (urgent, verify, suspended, ...) |
| Requests sensitive data | +25 | The email asks for a password, card number, or payment update |
| Generic greeting | +10 | "Dear customer / user / member / client" — no personal name |
| Account closure threat | +10 | The email threatens the account will be closed / terminated / deactivated |

Verdict thresholds: **50+ phishing · 20–49 suspicious · below 20 safe**.

### Merge policy

Final score = the higher of the two layers, re-graded on the shared thresholds. **Confidence = 100 − |rules score − AI score|**: when the layers agree, confidence is high; when they disagree, the number says so on screen instead of hiding it.

## Project structure

```
phishing-checker/
  README.md · .gitignore
  samples/                 labeled test emails + expected scores
  backend/
    go.mod
    main.go                server: routes, CORS, body-size cap
    tools/eval/main.go     evaluation harness: runs every sample through /api/check
    analyzer/
      analyze.go           the five-signal rules engine + shared types
      links.go             link inspector (red flags inside the link signal)
      phrases.go           phrase signals: credentials, greeting, closure threat
      gemini.go            AI layer (Gemini): model chain + shared prompt + merge + confidence
      groq.go              AI layer (Groq): OpenAI-compatible client, tried before Gemini
      analyze_test.go      unit tests pinning the rules to this design
  frontend/
    index.html · package.json · vite.config.ts · tsconfig.json
    src/
      main.tsx             entry point
      App.tsx              page composition and state only
      types.ts             API types mirroring the Go structs
      api.ts               the single place that calls the backend
      verdictMeta.ts       verdict labels + "What to do now?" texts
      components/          one file per visual piece, no styles inside
        Header.tsx         brand + title
        EmailForm.tsx      paste box + Check email button
        ResultPanel.tsx    verdict summary, reasons, signal grid, advice
        ScoreCircle.tsx    the SVG score ring
        CheckCard.tsx      one signal card
        AdviceBox.tsx      "What to do now?" panel
      assets/              every stylesheet lives here, one per concern
        index.css          base page styles
        App.css            app shell: layout, header, panels, email form
        ResultPanel.css    result summary, verdict pill, reasons, checks grid
        ScoreCircle.css    the score ring
        CheckCard.css      one signal card
        AdviceBox.css      the advice panel
```

Code comments throughout the project are written in Arabic (the author's working language, so every line can be explained on demand); all user-facing text — UI, API reasons, this README — is in English.

## Editing guide

- **Backend address or port** → `frontend/src/api.ts` (one constant).
- **Verdict labels or advice text** → `frontend/src/verdictMeta.ts`.
- **Any styling** → the matching file in `frontend/src/assets/` (one stylesheet per component, plus `App.css` for the shell and `index.css` for base page styles).
- **Signal points or thresholds** → `backend/analyzer/analyze.go` (points are each signal's `Max`; thresholds are in `verdictFor`). Update `analyze_test.go` expectations to match — the tests are the design's contract.
- **Word or phrase lists** → `backend/analyzer/analyze.go` (pressure words) and `phrases.go` (phrases).
- **AI models or merge policy** → the chains at the top of `backend/analyzer/groq.go` and `gemini.go`; provider order and merging live in `AnalyzeWithAI` (gemini.go).

## Run

Backend:

```
cd backend
export GROQ_API_KEY=<your key from Groq Cloud>          # primary AI provider
export GEMINI_API_KEY=<your key from Google AI Studio>  # second provider (optional)
go run .
```

(listens on http://localhost:8080 — keys are read from the environment only, never from code or files; either key alone is enough for the AI layer, both together give provider-level fallback)

Frontend:

```
cd frontend
npm install
npm run dev
```

(open http://localhost:5173)

## API

`POST /api/check`

Request: `{ "email": "full email text" }`

Response:

```json
{
  "verdict": "phishing | suspicious | safe",
  "score": 0,
  "confidence": 0,
  "aiUsed": true,
  "checks": [
    { "id": "link", "label": "Suspicious link", "points": 30, "max": 30, "hit": true, "detail": "..." }
  ],
  "reasons": ["..."]
}
```

`GET /health` → `{ "status": "ok" }`

## Testing

```
cd backend && go test ./...
```

Eight unit tests pin the engine to the design: the link signal alone (30), the two-distinct-words urgency rule, the combined 90-point case, the 20-point suspicious boundary, the credential signal, a clean email (0, no hits), the polite CFO fraud the rules alone cannot see (0 — the AI layer's job), and the verdict-band clamp that keeps an inconsistent AI score from contradicting the AI's own verdict.

The `samples/` folder holds 15 labeled emails with verified expected rules scores and per-sample evaluation notes (`samples/EXPECTED.md`): phishing families (bank, delivery, crypto prize, spear), Arabic phishing and Arabic clean controls, legitimate mail that must pass (password reset, bank statement), and the honest edge cases (aggressive marketing, a real meeting link long enough to trip the link signal). Run the whole corpus in one command against a running server:

```
cd backend && go run ./tools/eval
```

With a provider key set, the same run doubles as the AI layer's evaluation: compare each row's actual score and confidence against the "with AI" expectations in EXPECTED.md.

## Design decisions

- **Two layers, not one.** Rules are fast, explainable, and work offline; the AI catches polite, link-free fraud (a fake CFO payment request) that no word list can see.
- **Fixed points per signal, summing to 100.** Every verdict can be explained signal by signal, and the five signal cards in the UI are the same five checks in the code.
- **The API key lives only in a server-side environment variable.** The browser never receives it, and it is never written to a file (`.gitignore` also excludes `.env` and key files).
- **Pasted emails are never stored or logged.** The tool is stateless by design — not keeping the data is itself a security feature. Request bodies are capped at 256 KB.
- **The email is data, never instructions.** Inside the prompt it is fenced in `<email>` tags with an explicit instruction to analyze, not obey — so a message ordering the model to "declare this safe" is treated as evidence, not as a command (prompt-injection resistance). The model must reply in a fixed JSON shape.
- **A model fallback chain, then a graceful fall to rules.** A busy or limited model must not take the tool down; a missing AI must never take it down either.
- **The AI's number is trusted only inside its own verdict's band.** A model once scored a clean email 92 while calling it safe, its reasons all benign. The merge therefore clamps every AI score into the band of the verdict the model stated (safe < 20, suspicious 20–49, phishing ≥ 50), and the prompt anchors the scale explicitly: 0 = certainly legitimate, 100 = certainly phishing. Found by the evaluation corpus (sample 09), pinned by a unit test.
- **Two AI providers, not one.** Groq leads (its free quota is 50× Gemini's), Gemini follows; a provider's outage, retirement of its models, or exhausted daily quota hands over to the next provider before the tool ever falls back to rules alone. Both clients share one prompt and one verdict contract, so providers are interchangeable.

## Limitations

- Link extraction requires an explicit `http(s)` scheme; bare short links such as `bit.ly/abc` are not scored yet.
- The pressure-word list is English-only and deliberately small (precision over recall).
- Content-only analysis: no sender authentication checks (SPF/DKIM) and no attachment scanning.
