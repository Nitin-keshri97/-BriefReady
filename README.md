# BriefReady — Round 2 MVP
A source-backed client request review workspace for freelancers. Team Keshri (solo participant).

## Run on Windows
Install Node.js 22 or newer. Open the extracted BriefReady folder in VS Code. In PowerShell: `Copy-Item .env.example .env`. Put your Groq API key in `.env` (never commit it). Run `npm start` and visit http://localhost:3000. No npm install is required. Try an example works without a key and is explicitly labeled as a fixture. Live arbitrary requests require a configured, available Groq model.

## Architecture
Responsive HTML/CSS/JavaScript client → same-origin Node HTTP API → Groq REST API → exact source quotation validator → analysis/brief/checklist/questions. Confirmed display text is the exact quote rather than an AI paraphrase. Missing and unclear decisions are suggestions for human review. No accounts or persistence. Requests are transmitted to Groq; provider retention policies apply.

## Testing
`npm test` runs the unit tests. For live verification, try multiple requests containing negation, optional requirements, contradictions, dates and vague language. Check the original wording and all quotes, edit and copy brief, and inspect checklist. Live AI semantic correctness is not guaranteed: substring validation cannot establish entailment or detect omitted context. Missing items and priorities are model-generated suggestions. Rate limit is basic in-memory per socket IP and not production-grade.

## Deploy
Push the extracted source to GitHub (exclude .env). On a Node-compatible web host such as Render, choose Node 22+, build command `npm install`, start command `npm start`, and add GROQ_API_KEY and optionally GROQ_MODEL as secret environment variables. The host supplies PORT. Test live requests and clipboard in a private window over HTTPS before submitting. No deployment is included in the ZIP.

## Changes from Round 1
Use dependency-free browser UI and native Node HTTP instead of React/Vite/Express/Tailwind/Zod to reduce setup and deployment overhead. Manual shape checks replace Zod. Node test runner replaces Vitest; browser automation is not included. These are implementation choices, not organizer requirements.

## Round 3 planned improvements
1. Semantic evidence verification and contradiction detection, with negation/context tests.
2. Transparent weighted readiness score and critical blockers.
3. Client clarification loop with evidence history and revised briefs.

## Disclosure
See AI_DISCLOSURE.md. No real user testing or live provider validation is claimed.

### v1.1 update
Copy the previous local `.env` into the new project root (never share or commit it), stop the old server and run `npm start`. Run `npm test` for regression checks. Source highlighting and Markdown export are available in the review workspace. Exact quotations, heuristic splitting and context checks are not full semantic verification. Review outputs before client approval. The live Groq response and mobile/browser interactions need re-testing with your environment.

### v1.2 release candidate
Dimensional CSS-only hero, compact collapsible analysis, clickable count filters and checklist progress. Narrow canonical deduplication and heuristic missing-decision suggestions are not full semantic validation. The latter can omit or suggest unnecessary decisions; users must review. Round 3 features remain reserved. The example is a fixture, not live AI. For a new folder, copy `.env.example` to `.env` and supply your existing Groq key. Never upload `.env`.
