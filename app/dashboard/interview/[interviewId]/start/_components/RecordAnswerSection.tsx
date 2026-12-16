"use client";

import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import Image from "next/image";
import Webcam from "react-webcam";
import useSpeechToText, { type ResultType } from "react-hook-speech-to-text";
import {
  CheckCircle2,
  LoaderCircle,
  Mic,
  Send,
  StopCircle,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  submitInterviewAnswer,
  type InterviewSummary,
  type SavedAnswerItem,
} from "@/lib/api/interviews";

export interface RecordAnswerSectionHandle {
  savePendingDraft: () => Promise<boolean>;
}

interface RecordAnswerSectionProps {
  interview: InterviewSummary;
  activeQuestionIndex: number;
  savedAnswer?: SavedAnswerItem;
  onAnswerSaved: (saved: SavedAnswerItem) => void;
}

function getTranscriptText(item: string | ResultType): string {
  return typeof item === "string" ? item : item.transcript;
}

const RecordAnswerSection = forwardRef<
  RecordAnswerSectionHandle,
  RecordAnswerSectionProps
>(function RecordAnswerSection(
  { interview, activeQuestionIndex, savedAnswer, onAnswerSaved },
  ref
) {
  const [userAnswer, setUserAnswer] = useState(savedAnswer?.userAns ?? "");
  const [submitting, setSubmitting] = useState(false);
  const processedCountRef = useRef(0);

  const {
    error: speechError,
    interimResult,
    isRecording,
    results,
    startSpeechToText,
    stopSpeechToText,
    setResults,
  } = useSpeechToText({
    continuous: true,
    useLegacyResults: false,
  });

  // Sync draft answer when switching questions without auto-submitting.
  useEffect(() => {
    if (isRecording) {
      stopSpeechToText();
    }
    setResults([]);
    processedCountRef.current = 0;
    setUserAnswer(savedAnswer?.userAns ?? "");
    // Only reset draft when question changes or a newly saved answer loads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeQuestionIndex, savedAnswer?.id]);

  // Append only newly recognized transcript segments cleanly with spacing.
  useEffect(() => {
    if (!results || results.length <= processedCountRef.current) return;

    const newSegments = results
      .slice(processedCountRef.current)
      .map(getTranscriptText)
      .map((text) => text.trim())
      .filter(Boolean);

    processedCountRef.current = results.length;

    if (newSegments.length > 0) {
      const addition = newSegments.join(" ");
      setUserAnswer((prev) => {
        const trimmed = prev.trimEnd();
        return trimmed ? `${trimmed} ${addition}` : addition;
      });
    }
  }, [results]);

  const toggleRecording = () => {
    if (isRecording) {
      stopSpeechToText();
    } else {
      startSpeechToText();
    }
  };

  const handleClear = () => {
    if (isRecording) {
      stopSpeechToText();
    }
    setResults([]);
    processedCountRef.current = 0;
    setUserAnswer("");
  };

  const submitAnswer = useCallback(
    async (trimmedAnswer: string): Promise<boolean> => {
      if (isRecording) {
        stopSpeechToText();
      }

      setSubmitting(true);
      try {
        const { answer } = await submitInterviewAnswer(interview.mockId, {
          questionIndex: activeQuestionIndex,
          userAns: trimmedAnswer,
        });

        onAnswerSaved(answer);
        const displayScore = answer.score ?? answer.rating ?? "—";
        toast.success(`Answer evaluated & saved (${displayScore}/10)`);
        return true;
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "Failed to save and evaluate your answer.";
        toast.error(message);
        return false;
      } finally {
        setSubmitting(false);
      }
    },
    [
      activeQuestionIndex,
      interview.mockId,
      isRecording,
      onAnswerSaved,
      stopSpeechToText,
    ]
  );

  const handleSubmitAnswer = async () => {
    const trimmedAnswer = userAnswer.trim();
    if (trimmedAnswer.length < 10) {
      toast.error(
        "Please record or type at least 10 characters before submitting your answer."
      );
      return;
    }
    await submitAnswer(trimmedAnswer);
  };

  useImperativeHandle(
    ref,
    () => ({
      async savePendingDraft() {
        if (submitting) return false;
        const trimmed = userAnswer.trim();
        const savedTrimmed = (savedAnswer?.userAns ?? "").trim();

        if (!trimmed || trimmed === savedTrimmed) {
          if (isRecording) stopSpeechToText();
          return true;
        }

        if (trimmed.length < 10) {
          toast.error(
            "Your draft answer is under 10 characters. Add more detail or clear it before continuing."
          );
          return false;
        }

        return submitAnswer(trimmed);
      },
    }),
    [
      isRecording,
      savedAnswer?.userAns,
      stopSpeechToText,
      submitAnswer,
      submitting,
      userAnswer,
    ]
  );

  const trimmedLength = userAnswer.trim().length;
  const isDirty = trimmedLength > 0 && userAnswer.trim() !== (savedAnswer?.userAns ?? "").trim();
  const canSubmit = !submitting && trimmedLength >= 10;

  return (
    <div className="animate-fade-up delay-200 flex flex-col gap-4">
      {/* Webcam frame */}
      <div className="relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-2xl border border-gray-800 bg-gray-900 shadow-lg">
        <Image
          src="/webcam.png"
          width={160}
          height={160}
          className="absolute opacity-30"
          alt=""
        />
        <Webcam
          mirrored={true}
          className="relative z-10 h-full w-full object-cover"
        />
        {isRecording && (
          <div className="absolute left-3 top-3 z-20 flex items-center gap-2 rounded-full bg-red-600/90 px-3 py-1 text-xs font-semibold text-white">
            <span className="h-2 w-2 animate-pulse rounded-full bg-white" /> REC
          </div>
        )}
      </div>

      {/* Speech recognition fallback notice */}
      {speechError && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800">
          Voice transcription is unavailable in this browser ({speechError}).
          You can type or edit your answer directly below.
        </div>
      )}

      {/* Editable transcript & answer editor */}
      <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
        <div className="mb-2 flex items-center justify-between">
          <label
            htmlFor="candidate-answer-editor"
            className="text-xs font-semibold uppercase tracking-wider text-gray-500"
          >
            Your Answer (Record or Edit)
          </label>
          <span className="text-xs text-gray-400">
            {trimmedLength} chars{trimmedLength < 10 ? " (min 10)" : ""}
            {isDirty ? " · Unsaved" : ""}
          </span>
        </div>

        <Textarea
          id="candidate-answer-editor"
          rows={5}
          value={userAnswer}
          disabled={submitting}
          onChange={(event: React.ChangeEvent<HTMLTextAreaElement>) =>
            setUserAnswer(event.target.value)
          }
          placeholder="Click 'Record Answer' to dictate your response, or type/edit directly here before submitting..."
          className="resize-y bg-white text-sm text-gray-700"
        />

        {isRecording && interimResult && (
          <p className="mt-2 rounded-lg bg-brand-50/70 px-3 py-1.5 text-xs italic text-brand-700">
            Listening: {interimResult}
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Button
              type="button"
              disabled={submitting}
              variant="outline"
              onClick={toggleRecording}
              className={isRecording ? "border-red-300 text-red-600" : ""}
            >
              {isRecording ? (
                <span className="flex animate-pulse items-center gap-2 text-red-600">
                  <StopCircle className="h-4 w-4" /> Stop Recording
                </span>
              ) : (
                <span className="flex items-center gap-2 text-brand-600">
                  <Mic className="h-4 w-4" /> Record Answer
                </span>
              )}
            </Button>

            {userAnswer && !submitting && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleClear}
                title="Clear draft"
              >
                <Trash2 className="h-4 w-4 text-gray-400" />
              </Button>
            )}
          </div>

          <Button
            type="button"
            disabled={!canSubmit}
            onClick={handleSubmitAnswer}
          >
            {submitting ? (
              <>
                <LoaderCircle className="h-4 w-4 animate-spin" /> Evaluating...
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                {savedAnswer ? "Update & Re-evaluate" : "Save & Evaluate"}
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Saved evaluation preview */}
      {savedAnswer && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-4 text-sm text-emerald-900">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-semibold text-emerald-700">
              <CheckCircle2 className="h-4 w-4" /> Answer Saved
            </span>
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
              Score: {savedAnswer.score ?? savedAnswer.rating ?? "—"}/10
            </span>
          </div>
          {savedAnswer.feedback && (
            <p className="mt-1.5 text-xs leading-relaxed text-emerald-800">
              {savedAnswer.feedback}
            </p>
          )}
          {savedAnswer.citations && savedAnswer.citations.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {savedAnswer.citations.map((cite) => (
                <span
                  key={cite.chunkId}
                  className="rounded-full border border-emerald-200 bg-white/80 px-2 py-0.5 text-[11px] font-medium text-emerald-700"
                >
                  {cite.docTitle}
                  {cite.sectionTitle ? ` · ${cite.sectionTitle}` : ""} (
                  {cite.matchedBy})
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
});

export default RecordAnswerSection;
