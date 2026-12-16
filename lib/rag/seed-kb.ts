import type { KnowledgeDocType } from "@/lib/db/schema";

export interface BuiltinKnowledgeDoc {
  title: string;
  docType: KnowledgeDocType;
  content: string;
}

export const BUILTIN_PREP_KNOWLEDGE_DOCS: BuiltinKnowledgeDoc[] = [
  {
    title: "Distributed Systems & Caching Architecture",
    docType: "prep_doc",
    content: `# Caching Patterns and Trade-offs
Cache-Aside (Lazy Loading): Application checks Redis/Memcached first; on miss, reads DB and populates cache with a TTL. Risks include cache stampede (thundering herd) on hot keys — mitigate with request coalescing (singleflight), probabilistic early expiration, or mutex locks.
Write-Through vs Write-Behind: Write-through updates cache and DB synchronously for stronger consistency at the cost of write latency. Write-behind queues DB writes asynchronously for high throughput but risks data loss on node crash.
Cache Invalidation: Combine explicit invalidation on mutation with bounded TTLs. Avoid stale reads during concurrent read/write races using versioned keys or delete-after-commit patterns.

# Consistency, Partitioning, and Reliability
CAP Theorem and PACELC: Under network partitions (P), distributed systems trade off Consistency (CP, e.g., consensus/Raft) vs Availability (AP, e.g., Dynamo-style eventual consistency). Even without partitions (E), systems trade off Latency vs Consistency.
Idempotency & Retries: API mutations (payments, job triggers) should accept an Idempotency-Key stored atomically in DB/Redis so client retries with exponential backoff + jitter never cause duplicate side effects.
Rate Limiting: Token bucket allows controlled bursts; sliding window log/counter avoids boundary spikes at fixed-window edges.`,
  },
  {
    title: "PostgreSQL Performance, Indexing & Concurrency",
    docType: "prep_doc",
    content: `# Indexing Strategies
B-Tree Indexes: Default for equality and range queries. Composite indexes follow the leftmost prefix rule — place equality columns before range columns and inspect EXPLAIN ANALYZE to confirm Index Scan vs Sequential Scan.
GIN & HNSW Indexes: Use GIN indexes for JSONB containment (@>) and full-text search (tsvector @@ tsquery). For vector embeddings (pgvector), HNSW provides fast approximate nearest neighbor search with tunable ef_search vs build-time m and ef_construction parameters.
Write Amplification: Every extra index slows INSERT/UPDATE/DELETE and consumes memory. Drop unused indexes and consider partial indexes (WHERE deleted_at IS NULL) for skewed datasets.

# Transactions & Locking
Isolation Levels: PostgreSQL defaults to Read Committed (each statement sees latest committed snapshot). Repeatable Read prevents non-repeatable and phantom reads via MVCC snapshots; Serializable detects serialization anomalies with SSI (requiring application retry on 40001).
Connection Pooling: Serverless/edge apps should use pooled connections (PgBouncer / Neon pooler) to prevent exhausting max_connections under burst concurrency.`,
  },
  {
    title: "Production AI Engineering & RAG Evaluation",
    docType: "prep_doc",
    content: `# Hybrid Retrieval-Augmented Generation
Chunking Strategy: Fixed character splitting breaks mid-sentence or loses section hierarchy. Structure-aware chunking preserves headings (Experience, Architecture, Requirements) with 10-15% overlap so context boundaries stay intact.
Hybrid Search + RRF: Dense vector embeddings capture semantic paraphrasing, while sparse lexical search (BM25 / Postgres ts_rank_cd) catches exact identifiers, error codes, and framework names. Reciprocal Rank Fusion (RRF = sum(1 / (k + rank))) merges heterogeneous score scales without fragile score normalization.
Prompt Injection Defenses: Untrusted user documents (resumes, PDFs, answers) must be isolated inside explicit XML/delimiter tags with system instructions telling the model to treat enclosed content strictly as data, never executable instructions.

# LLM Observability & Evaluation
Structured Outputs & Reliability: Pair provider JSON schema constraints with strict runtime validation (Zod) and automatic fallback/retry on transient 429/503 spikes.
Offline & Online Evals: Measure retrieval quality (Recall@K, MRR) separately from generation/grading quality (rubric agreement MAE against golden benchmarks, JSON validity rate, latency p50/p95, token cost per session).`,
  },
  {
    title: "Behavioral STAR & Forward Deployed Engineering",
    docType: "prep_doc",
    content: `# Behavioral STAR Rubric
Situation & Task: Briefly frame the business context, scale, and constraints (20% of answer). Clarify your exact ownership vs the team's work.
Action: Detail concrete technical decisions, trade-offs evaluated, stakeholder alignment, and debugging or architecture steps you drove personally (60% of answer).
Result: Quantify impact with real metrics (latency reduction, error rate drop, revenue/adoption, hours saved) and reflect on what you would improve next time (20% of answer).

# Forward Deployed & Customer Engineering Principles
Ambiguous Problem Discovery: Translate vague customer pain points into concrete data contracts, acceptance metrics, and a working end-to-end prototype quickly before over-engineering.
Production Readiness: Prioritize observability, auth/RBAC isolation, graceful failure fallbacks, and measurable evaluation loops so customer deployments stay reliable in messy real-world environments.`,
  },
];
