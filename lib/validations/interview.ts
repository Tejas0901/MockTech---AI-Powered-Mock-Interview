import { z } from "zod";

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
});

export const interviewQuestionSchema = z.object({
  question: z.string().trim().min(1),
  answer: z.string().trim().min(1),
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
 * { interviewQuestions | questions }) into validated { question, answer }[].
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
