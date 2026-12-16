"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Flag,
  Home,
  LoaderCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  fetchInterviewSession,
  type InterviewQuestionItem,
  type InterviewSummary,
  type SavedAnswerItem,
} from "@/lib/api/interviews";
import QuestionsSection from "./_components/QuestionsSection";
import RecordAnswerSection, {
  type RecordAnswerSectionHandle,
} from "./_components/RecordAnswerSection";

function StartInterview({ params }: { params: { interviewId: string } }) {
  const router = useRouter();
  const recordSectionRef = useRef<RecordAnswerSectionHandle>(null);

  const [interviewData, setInterviewData] = useState<InterviewSummary | null>(
    null
  );
  const [questions, setQuestions] = useState<InterviewQuestionItem[]>([]);
  const [answersByIndex, setAnswersByIndex] = useState<
    Record<number, SavedAnswerItem>
  >({});
  const [activeQuestionIndex, setActiveQuestionIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [navigating, setNavigating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadSession() {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchInterviewSession(params.interviewId);
        if (cancelled) return;

        setInterviewData(data.interview);
        setQuestions(data.questions ?? []);

        const initialMap: Record<number, SavedAnswerItem> = {};
        for (const ans of data.answers ?? []) {
          if (
            typeof ans.questionIndex === "number" &&
            ans.questionIndex >= 0
          ) {
            initialMap[ans.questionIndex] = ans;
          } else {
            const matched = (data.questions ?? []).find(
              (q) => q.question === ans.question
            );
            if (matched) {
              initialMap[matched.index] = ans;
            }
          }
        }
        setAnswersByIndex(initialMap);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load interview session"
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadSession();
    return () => {
      cancelled = true;
    };
  }, [params.interviewId]);

  const answeredIndices = useMemo(
    () => new Set(Object.keys(answersByIndex).map(Number)),
    [answersByIndex]
  );

  const handleAnswerSaved = useCallback(
    (saved: SavedAnswerItem) => {
      const idx = saved.questionIndex ?? activeQuestionIndex;
      setAnswersByIndex((prev) => ({
        ...prev,
        [idx]: saved,
      }));
    },
    [activeQuestionIndex]
  );

  const navigateToQuestion = async (nextIndex: number) => {
    if (navigating || nextIndex === activeQuestionIndex) return;
    setNavigating(true);
    try {
      const ok = (await recordSectionRef.current?.savePendingDraft()) ?? true;
      if (ok) {
        setActiveQuestionIndex(nextIndex);
      }
    } finally {
      setNavigating(false);
    }
  };

  const handleEndInterview = async () => {
    if (!interviewData || navigating) return;
    setNavigating(true);
    try {
      const ok = (await recordSectionRef.current?.savePendingDraft()) ?? true;
      if (ok) {
        router.push(`/dashboard/interview/${interviewData.mockId}/feedback`);
      }
    } finally {
      setNavigating(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 py-8">
        <div className="h-6 w-full animate-shimmer rounded-full" />
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
          <div className="h-96 animate-shimmer rounded-2xl" />
          <div className="h-96 animate-shimmer rounded-2xl" />
        </div>
      </div>
    );
  }

  if (error || !interviewData || questions.length === 0) {
    return (
      <div className="mx-auto max-w-xl py-20 text-center">
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-red-100 bg-white p-10 shadow-sm">
          <AlertCircle className="h-10 w-10 text-red-500" />
          <h2 className="text-xl font-bold text-gray-900">
            {error || "No questions found for this interview"}
          </h2>
          <Link href="/dashboard">
            <Button>
              <Home className="h-4 w-4" /> Back to Dashboard
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const totalQuestions = questions.length;
  const progressPercent = Math.round(
    ((activeQuestionIndex + 1) / totalQuestions) * 100
  );

  return (
    <div className="py-8">
      {/* Progress bar */}
      <div className="animate-fade-up mb-6">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm font-medium text-gray-500">
          <span>
            Question {activeQuestionIndex + 1} of {totalQuestions} · Answered{" "}
            {answeredIndices.size}/{totalQuestions}
          </span>
          <div className="flex items-center gap-3">
            {(interviewData.ragContextMeta?.retrievedChunkCount ?? 0) > 0 && (
              <span className="rounded-full border border-brand-200 bg-brand-50 px-2.5 py-0.5 text-xs font-medium text-brand-700">
                RAG Grounded ·{" "}
                {interviewData.ragContextMeta?.retrievedChunkCount} chunks
                {interviewData.attachedDocuments?.length
                  ? ` · ${interviewData.attachedDocuments.length} doc(s)`
                  : ""}
              </span>
            )}
            <span>{progressPercent}%</span>
          </div>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-brand-100">
          <div
            className="gradient-brand h-full rounded-full transition-all duration-500 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        <QuestionsSection
          questions={questions}
          activeQuestionIndex={activeQuestionIndex}
          answeredIndices={answeredIndices}
          onSelectQuestion={navigateToQuestion}
        />

        <RecordAnswerSection
          ref={recordSectionRef}
          interview={interviewData}
          questionText={questions[activeQuestionIndex]?.question ?? ""}
          activeQuestionIndex={activeQuestionIndex}
          savedAnswer={answersByIndex[activeQuestionIndex]}
          onAnswerSaved={handleAnswerSaved}
        />
      </div>

      <div className="mt-6 flex justify-end gap-4">
        {activeQuestionIndex > 0 && (
          <Button
            variant="outline"
            disabled={navigating}
            onClick={() => navigateToQuestion(activeQuestionIndex - 1)}
          >
            <ChevronLeft className="h-4 w-4" /> Previous
          </Button>
        )}
        {activeQuestionIndex < totalQuestions - 1 && (
          <Button
            disabled={navigating}
            onClick={() => navigateToQuestion(activeQuestionIndex + 1)}
          >
            {navigating ? (
              <>
                <LoaderCircle className="h-4 w-4 animate-spin" /> Saving...
              </>
            ) : (
              <>
                Next Question <ChevronRight className="h-4 w-4" />
              </>
            )}
          </Button>
        )}
        {activeQuestionIndex === totalQuestions - 1 && (
          <Button disabled={navigating} onClick={handleEndInterview}>
            {navigating ? (
              <>
                <LoaderCircle className="h-4 w-4 animate-spin" /> Saving...
              </>
            ) : (
              <>
                <Flag className="h-4 w-4" /> End Interview
              </>
            )}
          </Button>
        )}
      </div>
    </div>
  );
}

export default StartInterview;
