import { beforeEach, describe, expect, it, vi } from "vitest";

const getSessionUserMock = vi.fn();

const mockSelectLimit = vi.fn();
const mockSelectOrderBy = vi.fn();

vi.mock("@/lib/auth/session", () => ({
  getSessionUser: () => getSessionUserMock(),
}));

vi.mock("@/lib/db", () => ({
  getDb: () => ({
    select: () => ({
      from: () => ({
        where: () => ({
          limit: mockSelectLimit,
          orderBy: mockSelectOrderBy,
        }),
        innerJoin: () => ({
          where: () => Promise.resolve([]),
        }),
      }),
    }),
  }),
}));

import { getAuthorizedInterview } from "@/lib/auth/interview-access";
import { GET as getInterviewById } from "@/app/api/interviews/[mockId]/route";

describe("interview ownership and manual session authorization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 when user is unauthenticated", async () => {
    getSessionUserMock.mockResolvedValue(null);

    const res = await getAuthorizedInterview("mock-123");
    expect(res).toEqual({ ok: false, status: 401, error: "Unauthorized" });

    const httpRes = await getInterviewById(new Request("http://localhost"), {
      params: { mockId: "mock-123" },
    });
    expect(httpRes.status).toBe(401);
  });

  it("returns 404 when interview does not exist", async () => {
    getSessionUserMock.mockResolvedValue({
      id: "user-1",
      name: "Tejas",
      email: "tejas@example.com",
      sessionId: "sess-1",
    });
    mockSelectLimit.mockResolvedValueOnce([]);

    const res = await getAuthorizedInterview("missing-id");
    expect(res).toEqual({
      ok: false,
      status: 404,
      error: "Interview not found",
    });
  });

  it("returns 403 when another user tries to access someone else's interview", async () => {
    getSessionUserMock.mockResolvedValue({
      id: "user-intruder",
      name: "Intruder",
      email: "intruder@example.com",
      sessionId: "sess-2",
    });
    mockSelectLimit.mockResolvedValueOnce([
      {
        id: 10,
        mockId: "mock-owned",
        userId: "user-owner",
        createdBy: "owner@example.com",
        jsonMockResp: "[]",
      },
    ]);

    const res = await getAuthorizedInterview("mock-owned");
    expect(res).toEqual({ ok: false, status: 403, error: "Forbidden" });
  });

  it("allows owner access and omits reference answers from GET /api/interviews/[mockId]", async () => {
    getSessionUserMock.mockResolvedValue({
      id: "user-owner",
      name: "Owner",
      email: "owner@example.com",
      sessionId: "sess-3",
    });
    mockSelectLimit.mockResolvedValueOnce([
      {
        id: 11,
        mockId: "mock-owned",
        userId: "user-owner",
        createdBy: "owner@example.com",
        jobPosition: "AI Engineer",
        jobDesc: "RAG, TypeScript",
        jobExperience: "1",
        createdAt: "17-12-2026",
        ragContextMeta: null,
        jsonMockResp: JSON.stringify([
          {
            question: "Explain RRF.",
            answer: "SECRET_REFERENCE_ANSWER",
            groundedIn: "RAG Docs",
          },
        ]),
      },
    ]);
    mockSelectOrderBy.mockResolvedValueOnce([]);

    const httpRes = await getInterviewById(new Request("http://localhost"), {
      params: { mockId: "mock-owned" },
    });
    expect(httpRes.status).toBe(200);

    const body = (await httpRes.json()) as {
      questions: Array<Record<string, unknown>>;
    };
    expect(body.questions).toHaveLength(1);
    expect(body.questions[0].question).toBe("Explain RRF.");
    expect(body.questions[0].answer).toBeUndefined();
  });
});
