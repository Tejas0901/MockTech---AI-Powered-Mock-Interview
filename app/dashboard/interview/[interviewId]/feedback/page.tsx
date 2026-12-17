"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChevronsUpDown,
  Download,
  FileSearch,
  Home,
  MessageSquarePlus,
  MessageSquareText,
  Quote,
  Star,
  Trophy,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  fetchInterviewFeedback,
  type FeedbackItem,
  type FeedbackSummary,
} from "@/lib/api/interviews";

function RubricMetricBar({ label, score }: { label: string; score: number }) {
  const pct = Math.min(100, Math.max(0, score * 10));
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="font-medium text-gray-600">{label}</span>
        <span className="font-bold text-gray-900">{score}/10</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100">
        <div
          className="gradient-brand h-full rounded-full transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function buildMarkdownReport(params: {
  jobPosition: string;
  summary: FeedbackSummary;
  feedbackList: FeedbackItem[];
}): string {
  const lines: string[] = [
    `# MockTech Interview Scorecard${params.jobPosition ? ` — ${params.jobPosition}` : ""}`,
    "",
    `- **Overall Rating:** ${params.summary.averageRating}/10`,
    `- **Answered:** ${params.summary.answeredCount}/${params.summary.totalQuestions || params.summary.answeredCount}`,
  ];

  if (params.summary.rubricAverages) {
    lines.push(
      `- **Rubric Averages:** Accuracy ${params.summary.rubricAverages.technicalAccuracy}/10 | Depth & Trade-offs ${params.summary.rubricAverages.depthAndTradeoffs}/10 | Clarity ${params.summary.rubricAverages.clarityAndStructure}/10 | Role Alignment ${params.summary.rubricAverages.roleAlignment}/10`
    );
  }

  lines.push("");

  params.feedbackList.forEach((item, index) => {
    const num =
      typeof item.questionIndex === "number" ? item.questionIndex + 1 : index + 1;
    lines.push(`## Q${num}. ${item.question}`);
    lines.push(`**Score:** ${item.score ?? item.rating ?? "—"}/10`);
    lines.push("");
    lines.push(`**Your Answer:** ${item.userAns ?? "—"}`);
    lines.push("");
    lines.push(`**Feedback:** ${item.feedback ?? "—"}`);
    if (item.followUp?.question) {
      lines.push("");
      lines.push(`**Follow-Up Probe:** ${item.followUp.question}`);
      if (item.followUp.userAns) {
        lines.push(
          `**Follow-Up Answer (${item.followUp.score ?? "—"}/10):** ${item.followUp.userAns}`
        );
      }
    }
    if (item.citations && item.citations.length > 0) {
      lines.push("");
      lines.push(
        `**Grounded Sources:** ${item.citations
          .map((c) => `${c.docTitle}${c.sectionTitle ? ` (${c.sectionTitle})` : ""}`)
          .join(", ")}`
      );
    }
    lines.push("");
    lines.push("---");
    lines.push("");
  });

  return lines.join("\n");
}

function Feedback({ params }: { params: { interviewId: string } }) {
  const [feedbackList, setFeedbackList] = useState<FeedbackItem[]>([]);
  const [summary, setSummary] = useState<FeedbackSummary>({
    averageRating: 0,
    answeredCount: 0,
    totalQuestions: 0,
  });
  const [jobPosition, setJobPosition] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;

    async function loadFeedback() {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchInterviewFeedback(params.interviewId);
        if (cancelled) return;

        setFeedbackList(data.feedbackList ?? []);
        setSummary(data.summary);
        setJobPosition(data.interview?.jobPosition ?? "");
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load feedback"
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadFeedback();
    return () => {
      cancelled = true;
    };
  }, [params.interviewId]);

  const handleExportReport = () => {
    const markdown = buildMarkdownReport({
      jobPosition,
      summary,
      feedbackList,
    });
    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    const slug = (jobPosition || "interview")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    link.download = `mocktech-${slug}-scorecard.md`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 py-10">
        <div className="h-44 animate-shimmer rounded-3xl" />
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-16 animate-shimmer rounded-xl" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-xl py-20 text-center">
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-red-100 bg-white p-10 shadow-sm">
          <AlertCircle className="h-10 w-10 text-red-500" />
          <h2 className="text-xl font-bold text-gray-900">{error}</h2>
          <Button onClick={() => router.replace("/dashboard")}>
            <Home className="h-4 w-4" /> Go Home
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl py-10">
      {feedbackList.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-gray-200 bg-white/60 py-20 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-secondary text-gray-400">
            <FileSearch className="h-8 w-8" />
          </div>
          <h2 className="text-xl font-bold text-gray-500">
            No Interview Feedback Record Found
          </h2>
          <p className="max-w-md text-sm text-gray-400">
            Save at least one answer during the interview to generate AI
            feedback and ratings.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Button
              variant="outline"
              onClick={() => router.replace("/dashboard")}
            >
              <Home className="h-4 w-4" /> Go Home
            </Button>
            <Button
              onClick={() =>
                router.push(`/dashboard/interview/${params.interviewId}/start`)
              }
            >
              Answer Questions
            </Button>
          </div>
        </div>
      ) : (
        <>
          <div className="animate-fade-up gradient-brand animate-gradient relative overflow-hidden rounded-3xl p-8 text-white shadow-brand-lg">
            <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
            <div className="flex items-center gap-3">
              <Trophy className="h-8 w-8 text-yellow-300" />
              <h2 className="text-3xl font-extrabold">Congratulations!</h2>
            </div>
            <p className="mt-2 text-white/85">
              {jobPosition ? `${jobPosition} — ` : ""}
              Here is your interview feedback ({summary.answeredCount}/
              {summary.totalQuestions || summary.answeredCount} questions
              answered
              {summary.followUpsAnswered
                ? `, ${summary.followUpsAnswered} follow-up(s)`
                : ""}
              ).
            </p>
            <div className="mt-6 inline-flex items-center gap-3 rounded-2xl bg-white/15 px-5 py-3 backdrop-blur">
              <Star className="h-6 w-6 fill-yellow-300 text-yellow-300" />
              <span className="text-sm text-white/80">Overall rating</span>
              <span className="text-2xl font-bold">
                {summary.averageRating}
                <span className="text-base font-normal text-white/70">/10</span>
              </span>
            </div>
          </div>

          {/* Competency Rubric Scorecard */}
          {summary.rubricAverages && (
            <div className="animate-fade-up delay-100 mt-6 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
              <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-brand-600">
                <BarChart3 className="h-4 w-4" /> Competency Rubric Breakdown
              </h3>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <RubricMetricBar
                  label="Technical Accuracy (35%)"
                  score={summary.rubricAverages.technicalAccuracy}
                />
                <RubricMetricBar
                  label="Depth & Trade-offs (30%)"
                  score={summary.rubricAverages.depthAndTradeoffs}
                />
                <RubricMetricBar
                  label="Clarity & Structure (20%)"
                  score={summary.rubricAverages.clarityAndStructure}
                />
                <RubricMetricBar
                  label="Role Alignment (15%)"
                  score={summary.rubricAverages.roleAlignment}
                />
              </div>
            </div>
          )}

          <p className="animate-fade-up delay-100 mt-6 text-sm text-gray-500">
            Find below each interview question with rubric scoring, evidence
            quotes, follow-up probes, reference answers, and RAG citations.
          </p>

          <div className="mt-4 space-y-3">
            {feedbackList.map((item, index) => (
              <Collapsible
                key={item.id}
                className="animate-fade-up"
                style={{ animationDelay: `${Math.min(index, 8) * 60}ms` }}
              >
                <CollapsibleTrigger className="group flex w-full items-center justify-between gap-4 rounded-xl border border-gray-100 bg-white p-4 text-left font-medium text-gray-800 shadow-sm transition-all hover:border-brand-200 hover:shadow-md">
                  <span className="flex items-center gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-100 text-xs font-bold text-brand-600">
                      {typeof item.questionIndex === "number"
                        ? item.questionIndex + 1
                        : index + 1}
                    </span>
                    {item.question}
                  </span>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-700">
                      {item.score ?? item.rating ?? "—"}/10
                    </span>
                    <ChevronsUpDown className="h-5 w-5 text-gray-400 transition-transform group-data-[state=open]:rotate-180" />
                  </div>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div className="mt-2 flex flex-col gap-2.5 pl-2">
                    {item.rubricBreakdown && (
                      <div className="rounded-xl border border-gray-100 bg-white p-3.5">
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                          <RubricMetricBar
                            label="Accuracy"
                            score={item.rubricBreakdown.technicalAccuracy}
                          />
                          <RubricMetricBar
                            label="Depth"
                            score={item.rubricBreakdown.depthAndTradeoffs}
                          />
                          <RubricMetricBar
                            label="Clarity"
                            score={item.rubricBreakdown.clarityAndStructure}
                          />
                          <RubricMetricBar
                            label="Role Fit"
                            score={item.rubricBreakdown.roleAlignment}
                          />
                        </div>

                        {item.rubricBreakdown.evidenceQuotes.length > 0 && (
                          <div className="mt-3 border-t border-gray-100 pt-2.5">
                            <span className="flex items-center gap-1 text-xs font-semibold text-gray-600">
                              <Quote className="h-3.5 w-3.5 text-brand-500" />
                              Evidence Quotes
                            </span>
                            <div className="mt-1.5 flex flex-wrap gap-1.5">
                              {item.rubricBreakdown.evidenceQuotes.map(
                                (quote, qIdx) => (
                                  <span
                                    key={qIdx}
                                    className="rounded-lg bg-secondary px-2.5 py-1 text-xs italic text-gray-700"
                                  >
                                    &ldquo;{quote}&rdquo;
                                  </span>
                                )
                              )}
                            </div>
                          </div>
                        )}

                        {item.rubricBreakdown.missedConcepts.length > 0 && (
                          <div className="mt-2.5">
                            <span className="text-xs font-semibold text-gray-600">
                              Concepts to Strengthen:
                            </span>
                            <div className="mt-1 flex flex-wrap gap-1.5">
                              {item.rubricBreakdown.missedConcepts.map(
                                (concept, cIdx) => (
                                  <span
                                    key={cIdx}
                                    className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800"
                                  >
                                    {concept}
                                  </span>
                                )
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-900">
                      <span className="flex items-center gap-1.5 font-semibold">
                        <User className="h-4 w-4" /> Your Answer
                      </span>
                      <p className="mt-1">{item.userAns}</p>
                    </div>
                    <div className="rounded-xl border border-green-100 bg-green-50 p-3 text-sm text-green-900">
                      <span className="flex items-center gap-1.5 font-semibold">
                        <CheckCircle2 className="h-4 w-4" /> Reference Answer
                      </span>
                      <p className="mt-1">{item.correctAns}</p>
                    </div>
                    <div className="rounded-xl border border-brand-100 bg-brand-50 p-3 text-sm text-brand-700">
                      <span className="flex items-center gap-1.5 font-semibold">
                        <MessageSquareText className="h-4 w-4" /> Feedback
                      </span>
                      <p className="mt-1">{item.feedback}</p>
                    </div>

                    {item.followUp?.question && (
                      <div className="rounded-xl border border-violet-200 bg-violet-50/70 p-3.5 text-xs text-violet-950">
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-1.5 font-semibold text-violet-800">
                            <MessageSquarePlus className="h-4 w-4" />
                            Follow-Up Probe
                          </span>
                          {item.followUp.score !== null && (
                            <span className="rounded-full bg-violet-100 px-2 py-0.5 font-bold text-violet-800">
                              {item.followUp.score}/10
                            </span>
                          )}
                        </div>
                        <p className="mt-1.5 font-medium">
                          {item.followUp.question}
                        </p>
                        {item.followUp.userAns ? (
                          <>
                            <p className="mt-2 rounded-lg bg-white/80 p-2 text-gray-700">
                              <strong>Your Follow-Up:</strong>{" "}
                              {item.followUp.userAns}
                            </p>
                            {item.followUp.feedback && (
                              <p className="mt-1.5 text-violet-800">
                                <strong>Follow-Up Feedback:</strong>{" "}
                                {item.followUp.feedback}
                              </p>
                            )}
                          </>
                        ) : (
                          <p className="mt-1.5 italic text-violet-600">
                            Follow-up probe was not answered during the session.
                          </p>
                        )}
                      </div>
                    )}

                    {item.citations && item.citations.length > 0 && (
                      <div className="rounded-xl border border-gray-200 bg-gray-50/80 p-3 text-xs text-gray-700">
                        <span className="flex items-center gap-1.5 font-semibold text-gray-800">
                          <BookOpen className="h-3.5 w-3.5 text-brand-600" />
                          Grounded Sources (Hybrid RAG)
                        </span>
                        <div className="mt-2 space-y-2">
                          {item.citations.map((cite) => (
                            <div
                              key={cite.chunkId}
                              className="rounded-lg border border-gray-100 bg-white p-2.5"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-semibold text-gray-900">
                                  {cite.docTitle}
                                  {cite.sectionTitle
                                    ? ` · ${cite.sectionTitle}`
                                    : ""}
                                </span>
                                <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-medium text-brand-700">
                                  {cite.matchedBy} · RRF {cite.score.toFixed(4)}
                                </span>
                              </div>
                              <p className="mt-1 text-gray-500">
                                {cite.snippet}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </CollapsibleContent>
              </Collapsible>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <Button size="lg" onClick={() => router.replace("/dashboard")}>
              <Home className="h-5 w-5" /> Go Home
            </Button>
            <Button size="lg" variant="outline" onClick={handleExportReport}>
              <Download className="h-5 w-5" /> Export Markdown Report
            </Button>
          </div>
        </>
      )}
    </div>
  );
}

export default Feedback;
