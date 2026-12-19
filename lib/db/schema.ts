import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
  varchar,
  vector,
} from "drizzle-orm/pg-core";

export type KnowledgeDocType = "resume" | "job_description" | "prep_doc";

export interface RagCitation {
  chunkId: number;
  docId: string;
  docTitle: string;
  docType: KnowledgeDocType;
  sectionTitle: string | null;
  snippet: string;
  score: number;
  matchedBy: "hybrid" | "vector" | "keyword";
}

export interface RagContextMeta {
  attachedDocIds: string[];
  retrievedChunkCount: number;
  embeddingModel?: string;
}

export interface RubricBreakdown {
  technicalAccuracy: number;
  depthAndTradeoffs: number;
  clarityAndStructure: number;
  roleAlignment: number;
  evidenceQuotes: string[];
  missedConcepts: string[];
}

export interface AdaptiveFollowUp {
  question: string;
  reason: string;
  userAns: string | null;
  feedback: string | null;
  score: number | null;
  answeredAt: string | null;
}

export const MockInterview = pgTable(
  "mockInterview",
  {
    id: serial("id").primaryKey(),
    jsonMockResp: text("jsonMockResp").notNull(),
    jobPosition: varchar("jobPosition").notNull(),
    jobDesc: varchar("jobDesc").notNull(),
    jobExperience: varchar("jobExperience").notNull(),
    createdBy: varchar("createdBy").notNull(),
    createdAt: varchar("createdAt"),
    mockId: varchar("mockId").notNull(),
    userId: varchar("userId", { length: 255 }),
    questionCount: integer("questionCount"),
    createdTimestamp: timestamp("createdTimestamp", {
      withTimezone: true,
    }).defaultNow(),
    ragContextMeta: jsonb("ragContextMeta").$type<RagContextMeta | null>(),
  },
  (table) => ({
    mockIdIdx: index("mock_interview_mock_id_idx").on(table.mockId),
    userIdIdx: index("mock_interview_user_id_idx").on(table.userId),
    createdByIdx: index("mock_interview_created_by_idx").on(table.createdBy),
  })
);

export const UserAnswer = pgTable(
  "userAnswer",
  {
    id: serial("id").primaryKey(),
    mockIdRef: varchar("mockId").notNull(),
    question: varchar("question").notNull(),
    correctAns: text("correctAns"),
    userAns: text("userAns"),
    feedback: text("feedback"),
    rating: varchar("rating"),
    userEmail: varchar("userEmail"),
    createdAt: varchar("createdAt"),
    userId: varchar("userId", { length: 255 }),
    questionIndex: integer("questionIndex"),
    score: integer("score"),
    submittedAt: timestamp("submittedAt", { withTimezone: true }).defaultNow(),
    citations: jsonb("citations").$type<RagCitation[] | null>(),
    rubricBreakdown: jsonb("rubricBreakdown").$type<RubricBreakdown | null>(),
    followUp: jsonb("followUp").$type<AdaptiveFollowUp | null>(),
  },
  (table) => ({
    mockIdRefIdx: index("user_answer_mock_id_idx").on(table.mockIdRef),
    mockQuestionIdx: index("user_answer_mock_question_idx").on(
      table.mockIdRef,
      table.questionIndex
    ),
  })
);

export const KnowledgeDocument = pgTable(
  "knowledge_documents",
  {
    id: serial("id").primaryKey(),
    docId: varchar("docId", { length: 120 }).notNull().unique(),
    userId: varchar("userId", { length: 255 }),
    isGlobal: boolean("isGlobal").notNull().default(false),
    docType: varchar("docType", { length: 40 })
      .$type<KnowledgeDocType>()
      .notNull(),
    title: varchar("title", { length: 255 }).notNull(),
    sourceFilename: varchar("sourceFilename", { length: 255 }),
    contentHash: varchar("contentHash", { length: 64 }).notNull(),
    rawTextLength: integer("rawTextLength").notNull().default(0),
    chunkCount: integer("chunkCount").notNull().default(0),
    metadata: jsonb("metadata").$type<Record<string, unknown> | null>(),
    createdAt: timestamp("createdAt", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    userIdIdx: index("knowledge_docs_user_id_idx").on(table.userId),
    dedupIdx: index("knowledge_docs_dedup_idx").on(
      table.userId,
      table.docType,
      table.contentHash
    ),
  })
);

export const DocumentChunk = pgTable(
  "document_chunks",
  {
    id: serial("id").primaryKey(),
    docIdRef: varchar("docIdRef", { length: 120 })
      .notNull()
      .references(() => KnowledgeDocument.docId, { onDelete: "cascade" }),
    userId: varchar("userId", { length: 255 }),
    isGlobal: boolean("isGlobal").notNull().default(false),
    docType: varchar("docType", { length: 40 })
      .$type<KnowledgeDocType>()
      .notNull(),
    chunkIndex: integer("chunkIndex").notNull(),
    sectionTitle: varchar("sectionTitle", { length: 255 }),
    content: text("content").notNull(),
    tokenEstimate: integer("tokenEstimate").notNull().default(0),
    embedding: vector("embedding", { dimensions: 768 }).notNull(),
    createdAt: timestamp("createdAt", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    docChunkIdx: index("document_chunks_doc_ref_idx").on(
      table.docIdRef,
      table.chunkIndex
    ),
    userTypeIdx: index("document_chunks_user_type_idx").on(
      table.userId,
      table.docType
    ),
    embeddingHnswIdx: index("document_chunks_embedding_hnsw_idx").using(
      "hnsw",
      table.embedding.op("vector_cosine_ops")
    ),
    ftsGinIdx: index("document_chunks_fts_gin_idx").using(
      "gin",
      sql`to_tsvector('english', coalesce(${table.sectionTitle}, '') || ' ' || ${table.content})`
    ),
  })
);

export const InterviewDocument = pgTable(
  "interview_documents",
  {
    id: serial("id").primaryKey(),
    mockIdRef: varchar("mockIdRef", { length: 120 }).notNull(),
    docIdRef: varchar("docIdRef", { length: 120 })
      .notNull()
      .references(() => KnowledgeDocument.docId, { onDelete: "cascade" }),
    createdAt: timestamp("createdAt", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    pairUidx: uniqueIndex("interview_docs_pair_uidx").on(
      table.mockIdRef,
      table.docIdRef
    ),
    mockIdx: index("interview_docs_mock_idx").on(table.mockIdRef),
  })
);

export type UserRole = "user" | "admin";

export type AiOperationType =
  | "generate_questions"
  | "evaluate_answer"
  | "evaluate_followup"
  | "transcribe_audio"
  | "ingest_document"
  | "hybrid_search";

export const AppUser = pgTable(
  "users",
  {
    id: varchar("id", { length: 120 }).primaryKey(),
    name: varchar("name", { length: 120 }).notNull(),
    email: varchar("email", { length: 255 }).notNull().unique(),
    passwordHash: text("passwordHash").notNull(),
    role: varchar("role", { length: 20 })
      .$type<UserRole>()
      .notNull()
      .default("user"),
    isActive: boolean("isActive").notNull().default(true),
    createdAt: timestamp("createdAt", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updatedAt", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    emailIdx: index("users_email_idx").on(table.email),
    roleIdx: index("users_role_idx").on(table.role),
  })
);

export const UserSession = pgTable(
  "user_sessions",
  {
    id: varchar("id", { length: 120 }).primaryKey(),
    userId: varchar("userId", { length: 120 })
      .notNull()
      .references(() => AppUser.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expiresAt", { withTimezone: true }).notNull(),
    createdAt: timestamp("createdAt", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    userIdIdx: index("user_sessions_user_id_idx").on(table.userId),
    expiresAtIdx: index("user_sessions_expires_at_idx").on(table.expiresAt),
  })
);

export const AiTelemetryLog = pgTable(
  "ai_telemetry_logs",
  {
    id: serial("id").primaryKey(),
    userId: varchar("userId", { length: 255 }),
    operation: varchar("operation", { length: 80 })
      .$type<AiOperationType>()
      .notNull(),
    model: varchar("model", { length: 120 }).notNull(),
    status: varchar("status", { length: 20 })
      .$type<"success" | "error">()
      .notNull(),
    latencyMs: integer("latencyMs").notNull(),
    promptTokens: integer("promptTokens"),
    completionTokens: integer("completionTokens"),
    totalTokens: integer("totalTokens"),
    estimatedCostUsd: varchar("estimatedCostUsd", { length: 32 }),
    ragChunksUsed: integer("ragChunksUsed"),
    mockIdRef: varchar("mockIdRef", { length: 120 }),
    metadata: jsonb("metadata").$type<Record<string, unknown> | null>(),
    errorMessage: text("errorMessage"),
    createdAt: timestamp("createdAt", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    userCreatedIdx: index("ai_telemetry_user_created_idx").on(
      table.userId,
      table.createdAt
    ),
    opCreatedIdx: index("ai_telemetry_op_created_idx").on(
      table.operation,
      table.createdAt
    ),
  })
);

export const RateLimitHit = pgTable(
  "rate_limit_hits",
  {
    id: serial("id").primaryKey(),
    bucketKey: varchar("bucketKey", { length: 255 }).notNull(),
    createdAt: timestamp("createdAt", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    bucketCreatedIdx: index("rate_limit_bucket_created_idx").on(
      table.bucketKey,
      table.createdAt
    ),
  })
);

export type MockInterviewRow = typeof MockInterview.$inferSelect;
export type NewMockInterviewRow = typeof MockInterview.$inferInsert;
export type UserAnswerRow = typeof UserAnswer.$inferSelect;
export type NewUserAnswerRow = typeof UserAnswer.$inferInsert;
export type KnowledgeDocumentRow = typeof KnowledgeDocument.$inferSelect;
export type DocumentChunkRow = typeof DocumentChunk.$inferSelect;
export type AiTelemetryLogRow = typeof AiTelemetryLog.$inferSelect;
export type AppUserRow = typeof AppUser.$inferSelect;
export type NewAppUserRow = typeof AppUser.$inferInsert;
export type UserSessionRow = typeof UserSession.$inferSelect;
export type NewUserSessionRow = typeof UserSession.$inferInsert;
export type RateLimitHitRow = typeof RateLimitHit.$inferSelect;
