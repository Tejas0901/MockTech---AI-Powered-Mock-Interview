export interface InterviewSummary {
  id: number;
  mockId: string;
  jobPosition: string;
  jobDesc: string;
  jobExperience: string;
  createdAt: string | null;
  createdTimestamp?: string | Date | null;
  questionCount: number;
}

export interface InterviewQuestionItem {
  index: number;
  question: string;
}

export interface SavedAnswerItem {
  id: number;
  questionIndex: number | null;
  question: string;
  userAns: string | null;
  feedback: string | null;
  rating: string | null;
  score: number | null;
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
  const response = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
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
