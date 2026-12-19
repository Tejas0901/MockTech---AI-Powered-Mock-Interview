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

export interface RubricBreakdownItem {
  technicalAccuracy: number;
  depthAndTradeoffs: number;
  clarityAndStructure: number;
  roleAlignment: number;
  evidenceQuotes: string[];
  missedConcepts: string[];
}

export interface AdaptiveFollowUpItem {
  question: string;
  reason: string;
  userAns: string | null;
  feedback: string | null;
  score: number | null;
  answeredAt: string | null;
}

export interface RubricAverages {
  technicalAccuracy: number;
  depthAndTradeoffs: number;
  clarityAndStructure: number;
  roleAlignment: number;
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
  rubricBreakdown?: RubricBreakdownItem | null;
  followUp?: AdaptiveFollowUpItem | null;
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
  rubricAverages?: RubricAverages | null;
  followUpsAnswered?: number;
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

export async function submitInterviewAnswerStream(
  mockId: string,
  payload: { questionIndex: number; userAns: string },
  onStage?: (info: { stage: string; message: string }) => void
): Promise<{ answer: SavedAnswerItem }> {
  const response = await fetch(
    `/api/interviews/${encodeURIComponent(mockId)}/answers/stream`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }
  );

  if (!response.ok || !response.body) {
    let message = `Request failed with status ${response.status}`;
    try {
      const errJson = (await response.json()) as { error?: string };
      if (errJson.error) message = errJson.error;
    } catch {
      // ignore non-JSON body
    }
    throw new ApiRequestError(message, response.status);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let finalResult: { answer: SavedAnswerItem } | null = null;

  const processEventBlock = (block: string) => {
    const lines = block.split("\n");
    let eventName = "message";
    const dataLines: string[] = [];

    for (const line of lines) {
      if (line.startsWith("event:")) {
        eventName = line.slice(6).trim();
      } else if (line.startsWith("data:")) {
        dataLines.push(line.slice(5).trim());
      }
    }

    if (dataLines.length === 0) return;
    const data = JSON.parse(dataLines.join("\n"));

    if (eventName === "stage") {
      onStage?.(data as { stage: string; message: string });
    } else if (eventName === "complete") {
      finalResult = data as { answer: SavedAnswerItem };
    } else if (eventName === "error") {
      const errData = data as { error?: string; status?: number };
      throw new ApiRequestError(
        errData.error || "Evaluation failed",
        errData.status ?? 500
      );
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let boundary = buffer.indexOf("\n\n");
    while (boundary !== -1) {
      const block = buffer.slice(0, boundary).trim();
      buffer = buffer.slice(boundary + 2);
      if (block) processEventBlock(block);
      boundary = buffer.indexOf("\n\n");
    }
  }

  if (buffer.trim()) {
    processEventBlock(buffer.trim());
  }

  if (!finalResult) {
    throw new ApiRequestError("Evaluation stream ended unexpectedly", 500);
  }

  return finalResult;
}

export function submitFollowUpAnswer(
  mockId: string,
  payload: { questionIndex: number; userAns: string }
) {
  return apiFetchJson<{ answer: SavedAnswerItem }>(
    `/api/interviews/${encodeURIComponent(mockId)}/follow-up`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}

export function transcribeAudio(audioBlob: Blob, context?: string) {
  const formData = new FormData();
  const ext = audioBlob.type.includes("mp4")
    ? "mp4"
    : audioBlob.type.includes("ogg")
      ? "ogg"
      : "webm";
  formData.append(
    "audio",
    new File([audioBlob], `answer.${ext}`, {
      type: audioBlob.type || "audio/webm",
    })
  );
  if (context) {
    formData.append("context", context);
  }
  return apiFetchJson<{ transcript: string; model: string; latencyMs: number }>(
    "/api/transcribe",
    {
      method: "POST",
      body: formData,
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

export type UserRole = "user" | "admin";

export interface CurrentAuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export function fetchCurrentUser() {
  return apiFetchJson<{ user: CurrentAuthUser }>("/api/auth/me", {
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
  isGlobal?: boolean;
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

export interface ObservabilityTelemetrySummary {
  totalCalls: number;
  successRate: number;
  p50LatencyMs: number;
  p95LatencyMs: number;
  totalTokens: number;
  totalCostUsd: number;
  byOperation: Array<{
    operation: string;
    count: number;
    avgLatencyMs: number;
    tokens: number;
  }>;
  recentLogs: Array<{
    id: number;
    operation: string;
    model: string;
    status: "success" | "error";
    latencyMs: number;
    totalTokens: number | null;
    estimatedCostUsd: string | null;
    ragChunksUsed: number | null;
    createdAt: string;
  }>;
}

export interface PlatformStatsSummary {
  totalUsers: number;
  activeUsers: number;
  adminUsers: number;
  totalInterviews: number;
  totalAnswers: number;
  totalDocuments: number;
}

export interface LatestEvalReport {
  mode: string;
  timestamp: string;
  rag: {
    totalCases: number;
    meanRecallAt3: number;
    meanRecallAt5: number;
    meanMrr: number;
    meanKeywordRecall: number;
    avgLatencyMs: number;
  };
  rubric: {
    totalCases: number;
    bandAccuracyPct: number;
    mae: number;
    injectionBlocked: boolean;
    avgLatencyMs: number;
  };
}

export function fetchObservability(
  scope: "personal" | "platform" = "personal"
) {
  const qs = scope === "platform" ? "?scope=platform" : "";
  return apiFetchJson<{
    scope: "personal" | "platform";
    userRole: UserRole;
    telemetry: ObservabilityTelemetrySummary;
    platformStats: PlatformStatsSummary | null;
    latestEval: LatestEvalReport | null;
  }>(`/api/observability${qs}`, {
    method: "GET",
    cache: "no-store",
  });
}

export interface AdminUserItem {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  interviewCount: number;
}

export function fetchAdminUsers() {
  return apiFetchJson<{ users: AdminUserItem[] }>("/api/admin/users", {
    method: "GET",
    cache: "no-store",
  });
}

export function updateAdminUser(
  userId: string,
  payload: { role?: UserRole; isActive?: boolean }
) {
  return apiFetchJson<{ user: Omit<AdminUserItem, "interviewCount"> }>(
    `/api/admin/users/${encodeURIComponent(userId)}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    }
  );
}
