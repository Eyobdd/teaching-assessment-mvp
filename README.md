# Chalk — Teaching Assessment MVP

Assess teaching ability by coaching an AI student. You teach; the agent plays a student (with a chosen difficulty persona) who asks questions, makes classic mistakes on a worksheet, and needs your scaffolding. At the end you get a scorecard on how well you taught.

Thesis: you only understand something when you can teach it.

## MVP scope

- One fixed assessment: **The Power Rule** (Calculus I), 4 problems
- Guided lesson workspace: explain the concept, wait for Sam's comprehension signal, then coach one worksheet problem at a time
- Real-time voice via **Gemini Live API** (student speaks, listens, and acts on the worksheet through tools)
- End-of-session teaching scorecard (clarity, scaffolding, diagnosis of misconceptions)

## Stack

- Next.js (App Router) + TypeScript + Tailwind CSS 4
- Gemini Live API over WebSocket for voice + tool calls
- Vitest for behavior-level tests

## Getting started

```bash
npm install
cp .env.example .env.local   # add your GEMINI_API_KEY
npm run dev
```

Open http://localhost:3000.

## Scripts

- `npm run dev` — dev server
- `npm run build` — production build
- `npm test` — run tests
- `npm run lint` — lint
