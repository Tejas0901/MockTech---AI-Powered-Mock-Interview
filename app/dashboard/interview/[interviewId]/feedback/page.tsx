"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ChevronsUpDown,
  FileSearch,
  Home,
  MessageSquareText,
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
              answered).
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

          <p className="animate-fade-up delay-100 mt-6 text-sm text-gray-500">
            Find below each interview question with the reference answer, your
            answer, and feedback for improvement.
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
                  <ChevronsUpDown className="h-5 w-5 shrink-0 text-gray-400 transition-transform group-data-[state=open]:rotate-180" />
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div className="mt-2 flex flex-col gap-2 pl-2">
                    <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                      <Star className="h-4 w-4 shrink-0 fill-amber-400 text-amber-400" />
                      <strong>Rating:</strong>{" "}
                      {item.score ?? item.rating ?? "—"}/10
                    </div>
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

          <div className="mt-8">
            <Button size="lg" onClick={() => router.replace("/dashboard")}>
              <Home className="h-5 w-5" /> Go Home
            </Button>
          </div>
        </>
      )}
    </div>
  );
}

export default Feedback;
