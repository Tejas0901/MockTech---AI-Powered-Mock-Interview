import { z } from "zod";

export const knowledgeDocTypeSchema = z.enum([
  "resume",
  "job_description",
  "prep_doc",
]);

export const createDocumentInputSchema = z.object({
  docType: knowledgeDocTypeSchema,
  title: z
    .string()
    .trim()
    .min(2, "Document title must be at least 2 characters")
    .max(160, "Document title must be 160 characters or fewer"),
  content: z
    .string()
    .trim()
    .min(20, "Document content must be at least 20 characters")
    .max(50000, "Document content must be 50000 characters or fewer"),
});

export const searchKnowledgeInputSchema = z.object({
  query: z
    .string()
    .trim()
    .min(2, "Search query must be at least 2 characters")
    .max(500, "Search query must be 500 characters or fewer"),
  docTypes: z.array(knowledgeDocTypeSchema).optional(),
  docIds: z.array(z.string().trim().min(1)).max(20).optional(),
  topK: z.coerce.number().int().min(1).max(20).default(6),
});

export const createInterviewInputSchema = z.object({
  jobPosition: z
    .string()
    .trim()
    .min(2, "Job position must be at least 2 characters")
    .max(120, "Job position must be 120 characters or fewer"),
  jobDesc: z
    .string()
    .trim()
    .min(5, "Job description / tech stack must be at least 5 characters")
    .max(4000, "Job description must be 4000 characters or fewer"),
  jobExperience: z.coerce
    .number()
    .int("Years of experience must be a whole number")
    .min(0, "Years of experience cannot be negative")
    .max(60, "Years of experience must be 60 or fewer"),
  questionCount: z.coerce.number().int().min(1).max(15).optional(),
  documentIds: z.array(z.string().trim().min(1)).max(10).optional(),
  resumeText: z.string().trim().max(25000).optional(),
});

export const interviewQuestionSchema = z.object({
  question: z.string().trim().min(1),
  answer: z.string().trim().min(1),
  groundedIn: z.string().trim().max(160).optional(),
});

export const generatedQuestionsSchema = z
  .array(interviewQuestionSchema)
  .min(1, "At least one interview question is required");

export const submitAnswerInputSchema = z.object({
  questionIndex: z.coerce.number().int().min(0).max(50),
  userAns: z
    .string()
    .trim()
    .min(10, "Answer must be at least 10 characters before submitting")
    .max(10000, "Answer must be 10000 characters or fewer"),
});

export const answerEvaluationSchema = z.object({
  rating: z.coerce.number().int().min(1).max(10),
  feedback: z.string().trim().min(10).max(3000),
});

export type CreateInterviewInput = z.infer<typeof createInterviewInputSchema>;
export type InterviewQuestion = z.infer<typeof interviewQuestionSchema>;
export type SubmitAnswerInput = z.infer<typeof submitAnswerInputSchema>;
export type AnswerEvaluation = z.infer<typeof answerEvaluationSchema>;
export type CreateDocumentInput = z.infer<typeof createDocumentInputSchema>;
export type SearchKnowledgeInput = z.infer<typeof searchKnowledgeInputSchema>;

/**
 * Strip markdown code fences or surrounding prose so JSON.parse receives
 * only the underlying JSON array/object payload.
 */
export function stripJsonCodeFences(text: string): string {
  if (!text) return "";
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  let cleaned = fenced ? fenced[1] : text;

  if (!fenced) {
    const start = cleaned.search(/[[{]/);
    const end = Math.max(cleaned.lastIndexOf("}"), cleaned.lastIndexOf("]"));
    if (start !== -1 && end !== -1 && end > start) {
      cleaned = cleaned.slice(start, end + 1);
    }
  }

  return cleaned.trim();
}

/**
 * Normalize raw LLM or DB-stored question payloads (either a plain array or
 * { interviewQuestions | questions }) into validated { question, answer, groundedIn? }[].
 */
export function extractValidQuestions(data: unknown): InterviewQuestion[] {
  const candidate = Array.isArray(data)
    ? data
    : (data as Record<string, unknown> | null)?.interviewQuestions ??
      (data as Record<string, unknown> | null)?.questions ??
      [];

  const parsed = generatedQuestionsSchema.safeParse(candidate);
  return parsed.success ? parsed.data : [];
}

export function parseStoredQuestions(rawJson: string): InterviewQuestion[] {
  try {
    const parsed = JSON.parse(stripJsonCodeFences(rawJson));
    return extractValidQuestions(parsed);
  } catch {
    return [];
  }
}

export function formatLegacyDate(date: Date = new Date()): string {
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = String(date.getFullYear());
  return `${day}-${month}-${year}`;
}
