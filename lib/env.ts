import "server-only";
import { z } from "zod";

const serverEnvSchema = z
  .object({
    DATABASE_URL: z.string().min(1).optional(),
    DRIZZLE_DB_URL: z.string().min(1).optional(),
    AUTH_SECRET: z.string().min(16).optional(),
    GEMINI_API_KEY: z
      .string()
      .min(1, "GEMINI_API_KEY is required on the server"),
    INTERVIEW_QUESTION_COUNT: z.coerce
      .number()
      .int()
      .min(1)
      .max(15)
      .default(5),
  })
  .superRefine((env, ctx) => {
    if (!env.DATABASE_URL && !env.DRIZZLE_DB_URL) {
      ctx.addIssue({
        code: "custom",
        path: ["DATABASE_URL"],
        message: "DATABASE_URL (or DRIZZLE_DB_URL) is required on the server",
      });
    }
    if (
      process.env.NODE_ENV === "production" &&
      (!env.AUTH_SECRET || env.AUTH_SECRET.trim().length < 32)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["AUTH_SECRET"],
        message:
          "AUTH_SECRET (at least 32 characters) is required in production",
      });
    }
  });

export interface ServerEnv {
  databaseUrl: string;
  authSecret?: string;
  geminiApiKey: string;
  interviewQuestionCount: number;
}

let cachedEnv: ServerEnv | null = null;

export function getServerEnv(): ServerEnv {
  if (cachedEnv) return cachedEnv;

  const parsed = serverEnvSchema.safeParse({
    DATABASE_URL: process.env.DATABASE_URL,
    DRIZZLE_DB_URL: process.env.DRIZZLE_DB_URL,
    AUTH_SECRET: process.env.AUTH_SECRET,
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    INTERVIEW_QUESTION_COUNT: process.env.INTERVIEW_QUESTION_COUNT,
  });

  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join(".") || "env"}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid server environment configuration: ${details}`);
  }

  cachedEnv = {
    databaseUrl: (parsed.data.DATABASE_URL || parsed.data.DRIZZLE_DB_URL)!,
    authSecret: parsed.data.AUTH_SECRET,
    geminiApiKey: parsed.data.GEMINI_API_KEY,
    interviewQuestionCount: parsed.data.INTERVIEW_QUESTION_COUNT,
  };

  return cachedEnv;
}
