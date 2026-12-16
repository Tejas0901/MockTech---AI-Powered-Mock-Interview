export type KnowledgeDocType = "resume" | "job_description" | "prep_doc";

export interface RagCitationItem {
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

export interface AttachedDocumentSummary {
  docId: string;
  title: string;
  docType: KnowledgeDocType;
}

export interface KnowledgeDocumentItem {
  id: number;
  docId: string;
  docType: KnowledgeDocType;
  title: string;
  sourceFilename: string | null;
  isGlobal: boolean;
  rawTextLength: number;
  chunkCount: number;
  createdAt: string;
}

export interface HybridSearchResultItem {
  chunkId: number;
  docId: string;
  docTitle: string;
  docType: KnowledgeDocType;
  sectionTitle: string | null;
  content: string;
  rrfScore: number;
  denseRank: number | null;
  lexicalRank: number | null;
  matchedBy: "hybrid" | "vector" | "keyword";
}

export interface InterviewSummary {
  id: number;
  mockId: string;
  jobPosition: string;
  jobDesc: string;
  jobExperience: string;
  createdAt: string | null;
  createdTimestamp?: string | Date | null;
  questionCount: number;
  ragContextMeta?: RagContextMeta | null;
  attachedDocuments?: AttachedDocumentSummary[];
}

export interface InterviewQuestionItem {
  index: number;
  question: string;
  groundedIn?: string | null;
}

export interface SavedAnswerItem {
  id: number;
  questionIndex: number | null;
  question: string;
  userAns: string | null;
  feedback: string | null;
  rating: string | null;
  score: number | null;
  citations?: RagCitationItem[] | null;
  submittedAt: string | Date | null;
}

export interface FeedbackItem extends SavedAnswerItem {
  correctAns: string | null;
  createdAt: string | null;
}

export interface FeedbackSummary {
  averageRating: number;
  answeredCount: number;
  totalQuestions: number;
}

export class ApiRequestError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
  }
}

async function apiFetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const isFormData =
    typeof FormData !== "undefined" && init?.body instanceof FormData;

  const response = await fetch(url, {
    ...init,
    headers: {
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
      ...(init?.headers ?? {}),
    },
  });

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const message =
      (payload as { error?: string } | null)?.error ||
      `Request failed with status ${response.status}`;
    throw new ApiRequestError(message, response.status);
  }

  return payload as T;
}

export function fetchInterviews() {
  return apiFetchJson<{ interviews: InterviewSummary[] }>("/api/interviews", {
    method: "GET",
    cache: "no-store",
  });
}

export function createInterview(payload: {
  jobPosition: string;
  jobDesc: string;
  jobExperience: number;
  documentIds?: string[];
  resumeText?: string;
}) {
  return apiFetchJson<{ mockId: string; interview: InterviewSummary }>(
    "/api/interviews",
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}

export function fetchInterviewSession(mockId: string) {
  return apiFetchJson<{
    interview: InterviewSummary;
    questions: InterviewQuestionItem[];
    answers: SavedAnswerItem[];
  }>(`/api/interviews/${encodeURIComponent(mockId)}`, {
    method: "GET",
    cache: "no-store",
  });
}

export function deleteInterview(mockId: string) {
  return apiFetchJson<{ deleted: boolean }>(
    `/api/interviews/${encodeURIComponent(mockId)}`,
    {
      method: "DELETE",
    }
  );
}

export function submitInterviewAnswer(
  mockId: string,
  payload: { questionIndex: number; userAns: string }
) {
  return apiFetchJson<{ answer: SavedAnswerItem }>(
    `/api/interviews/${encodeURIComponent(mockId)}/answers`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}

export function fetchInterviewFeedback(mockId: string) {
  return apiFetchJson<{
    interview: {
      mockId: string;
      jobPosition: string;
      jobExperience: string;
      createdAt: string | null;
    };
    feedbackList: FeedbackItem[];
    summary: FeedbackSummary;
  }>(`/api/interviews/${encodeURIComponent(mockId)}/feedback`, {
    method: "GET",
    cache: "no-store",
  });
}

export function fetchDocuments() {
  return apiFetchJson<{ documents: KnowledgeDocumentItem[] }>("/api/documents", {
    method: "GET",
    cache: "no-store",
  });
}

export function uploadDocumentFile(formData: FormData) {
  return apiFetchJson<{
    document: KnowledgeDocumentItem;
    deduplicated: boolean;
  }>("/api/documents", {
    method: "POST",
    body: formData,
  });
}

export function createTextDocument(payload: {
  docType: KnowledgeDocType;
  title: string;
  content: string;
}) {
  return apiFetchJson<{
    document: KnowledgeDocumentItem;
    deduplicated: boolean;
  }>("/api/documents", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function deleteDocument(docId: string) {
  return apiFetchJson<{ deleted: boolean }>(
    `/api/documents/${encodeURIComponent(docId)}`,
    {
      method: "DELETE",
    }
  );
}

export function searchKnowledgeBase(payload: {
  query: string;
  docTypes?: KnowledgeDocType[];
  docIds?: string[];
  topK?: number;
}) {
  return apiFetchJson<{
    results: HybridSearchResultItem[];
    citations: RagCitationItem[];
    embeddingModel: string;
  }>("/api/documents/search", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
