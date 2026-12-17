# MockTech — Grounded Hybrid-RAG AI Interview Coach

MockTech is a production-hardened, multi-tenant technical mock interview platform built with **Next.js 14 (App Router + TypeScript)**, **Neon Serverless PostgreSQL (`pgvector` + FTS)**, **custom scrypt + HMAC session authentication**, and **Google Gemini**.

It grounds interview questions and answer grading in a candidate's **uploaded resume (PDF/MD/TXT)**, **job description**, and **engineering reference docs** via Hybrid RAG, transcribes voice answers server-side across browsers, scores responses on a **4-dimension weighted rubric**, generates **adaptive follow-up probes**, and tracks **latency, token cost, and golden-benchmark evaluations**.

---

## System Architecture

```mermaid
flowchart LR
    U[Next.js Client UI] -->|Signed Session Cookie| MW[Edge Middleware & Auth APIs]
    MW -->|Rate Limiter + Zod| API[App Router APIs]
    API -->|PDF / Text Chunks| ING[Section-Aware Chunker + 768-dim Embeddings]
    ING --> PG[(Neon Postgres + pgvector HNSW + GIN FTS)]
    API -->|Dense Cosine + Sparse ts_rank_cd| RRF[Reciprocal Rank Fusion]
    PG --> RRF
    RRF -->|XML-Isolated Context| AI[Stateless Gemini Service + Fallback Chain]
    U -->|MediaRecorder Audio| STT[POST /api/transcribe]
    STT --> AI
    API -->|SSE Stage Events| U
    AI -->|Latency, Tokens, Cost| TEL[(ai_telemetry_logs)]
    EV[evals/ Golden Benchmarks] --> RRF
    EV --> AI
```

---

## Core Engineering Capabilities

- **Server-Only Security & Multi-Tenant Authorization:**
  - All database (`DATABASE_URL` / `DRIZZLE_DB_URL`) and LLM (`GEMINI_API_KEY`) calls run strictly on the server (`import "server-only"`), validated at runtime via Zod (`lib/env.ts`).
  - Every `/api/interviews/[mockId]/**` and `/api/documents/[docId]` route verifies active DB-backed session ownership (`lib/auth/session.ts` & `lib/auth/interview-access.ts`), prevents reference-answer leakage during active sessions, and enforces per-user sliding-window rate limits (`lib/security/rate-limit.ts`).
- **Hybrid RAG on Neon `pgvector` + Postgres Full-Text Search:**
  - Section-aware chunking (`lib/rag/chunker.ts`) preserves resume/JD headings (`Experience`, `Skills`, `Requirements`, Markdown headers) with boundary-aligned overlap.
  - Combines dense `pgvector` cosine distance (`HNSW` index, `768`-dim normalized Gemini embeddings) with sparse Postgres `ts_rank_cd` lexical search (`GIN` expression index) via **Reciprocal Rank Fusion** (`lib/rag/rrf.ts`), attaching `RagCitation[]` snippets and match metadata (`hybrid | vector | keyword`) to feedback.
  - Deduplicates uploads per user/type via SHA-256 `contentHash` (`lib/rag/ingest.ts`) and includes 4 built-in engineering reference guides (`lib/rag/seed-kb.ts`).
- **Adaptive Interviewing, Calibrated Rubric & Cross-Browser Voice:**
  - Universal `MediaRecorder` audio capture -> `POST /api/transcribe` (`lib/ai/transcribe.ts`) using Gemini multimodal `inlineData` for accurate technical terminology across browsers.
  - `POST /api/interviews/[mockId]/answers/stream` streams real-time SSE stages (`retrieving_context` → `evaluating_rubric` → `saving_result`).
  - Scores 4 weighted dimensions (`Technical Accuracy 35%`, `Depth & Trade-offs 30%`, `Clarity & Structure 20%`, `Role Alignment 15%`), extracts verbatim `evidenceQuotes` and `missedConcepts`, and triggers an **Adaptive Follow-Up Probe** (`POST /api/interviews/[mockId]/follow-up`) when depth can be improved.
  - Exports full interview scorecards as Markdown reports directly from `/dashboard/interview/[interviewId]/feedback`.
- **Resilience, Guardrails, Telemetry & Evaluations:**
  - Automatic retry + active model fallback chain (`gemini-3.8-flash` → `gemini-3.1-flash-lite` → `gemini-flash-lite-latest` → `gemini-2.5-flash`) on transient `429`/`503` spikes.
  - Prompt-injection detection (`inspectPromptSafety`) and XML tag breakout neutralization (`sanitizeXmlDelimiters`) in `lib/security/guardrails.ts`.
  - Live AI telemetry (`ai_telemetry_logs`) surfaced in `/dashboard/observability` (p50/p95 latency, success rate, token spend, recent traces) alongside `evals/` golden-dataset benchmarks (`Recall@K`, `MRR`, rubric `MAE`, and prompt-injection resistance).

---

## Project Structure

- `app/api/` — Authenticated Route Handlers (`interviews`, `documents`, `transcribe`, `observability`)
- `app/dashboard/` — Dashboard, Knowledge Base (`/dashboard/knowledge`), Practice & RAG Search (`/dashboard/questions`), Observability (`/dashboard/observability`), Interview & Feedback views
- `lib/ai/` — Stateless Gemini JSON/multimodal clients & audio transcription
- `lib/rag/` — Chunker, 768-dim embeddings, PDF parser (`unpdf`), Hybrid RRF retriever, ingestion & seeding
- `lib/security/` — Rate limiter and prompt-injection guardrails
- `lib/observability/` — Telemetry persistence and percentile aggregation
- `evals/` — Golden datasets, Recall@K/MRR/MAE metrics, and CLI eval runner
- `tests/` — Vitest unit and mocked session/DB authorization integration tests

---

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and fill in `AUTH_SECRET` (random 32+ byte hex secret), Neon Postgres `DATABASE_URL` (or `DRIZZLE_DB_URL`), and `GEMINI_API_KEY`.
3. **Enable `pgvector` and push schema:**
   Ensure the `vector` extension is enabled in your Neon database (`CREATE EXTENSION IF NOT EXISTS vector;`), then run:
   ```bash
   npm run db:push
   ```
4. **Run the development server:**
   ```bash
   npm run dev
   ```

---

## Verification Commands

```bash
npm run typecheck     # Strict TypeScript check
npm run lint          # Next.js ESLint check
npm test              # Vitest unit & mocked authZ integration suite
npm run eval:offline  # Deterministic chunker, RRF, and guardrail assertions
npm run eval          # Live Hybrid RAG Recall@K/MRR + Gemini rubric evals (writes evals/results/latest.json)
```

> **Windows build note:** If `NODE_ENV=development` is set globally in your Windows environment, run `NODE_ENV=production` (`$env:NODE_ENV="production"` in PowerShell) before `npm run build`.
