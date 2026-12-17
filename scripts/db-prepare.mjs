import * as nextEnv from "@next/env";
import { neon } from "@neondatabase/serverless";

const loadEnvConfig =
  nextEnv.loadEnvConfig || (nextEnv.default && nextEnv.default.loadEnvConfig);

if (loadEnvConfig) {
  loadEnvConfig(process.cwd());
}

const databaseUrl = process.env.DATABASE_URL || process.env.DRIZZLE_DB_URL;

if (!databaseUrl) {
  console.error(
    "Missing DATABASE_URL (or DRIZZLE_DB_URL) environment variable."
  );
  process.exit(1);
}

const sql = neon(databaseUrl);

async function prepareDatabase() {
  await sql("CREATE EXTENSION IF NOT EXISTS vector");

  if (process.argv.includes("--pre-push")) {
    // Work around drizzle-kit v0.22.8 array-literal parsing crash on GIN
    // expression indexes containing commas (`to_tsvector('english', ...)`).
    // `drizzle-kit push` immediately recreates this index from lib/db/schema.ts.
    await sql("DROP INDEX IF EXISTS public.document_chunks_fts_gin_idx");
  }

  await sql(`
    DO $$
    BEGIN
      IF to_regclass('public.knowledge_documents') IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'public.knowledge_documents'::regclass
          AND contype = 'u'
      ) THEN
        IF to_regclass('public.knowledge_docs_doc_id_uidx') IS NOT NULL THEN
          ALTER TABLE "knowledge_documents"
            ADD CONSTRAINT "knowledge_documents_docId_unique"
            UNIQUE USING INDEX "knowledge_docs_doc_id_uidx";
        ELSE
          ALTER TABLE "knowledge_documents"
            ADD CONSTRAINT "knowledge_documents_docId_unique"
            UNIQUE ("docId");
        END IF;
      END IF;
    END $$;
  `);

  console.log("Database prerequisites verified (pgvector + unique constraints).");
}

prepareDatabase().catch((error) => {
  console.error("Failed to prepare database:", error);
  process.exit(1);
});
