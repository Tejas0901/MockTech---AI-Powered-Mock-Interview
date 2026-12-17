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
import {
  CheckCircle2,
  LoaderCircle,
  MessageSquarePlus,
  Mic,
  Send,
  StopCircle,
  Trash2,
  Video,
  VideoOff,
  Volume2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  submitFollowUpAnswer,
  submitInterviewAnswerStream,
  transcribeAudio,
  type InterviewSummary,
  type SavedAnswerItem,
} from "@/lib/api/interviews";

export interface RecordAnswerSectionHandle {
  savePendingDraft: () => Promise<boolean>;
}

interface RecordAnswerSectionProps {
  interview: InterviewSummary;
  questionText: string;
  activeQuestionIndex: number;
  savedAnswer?: SavedAnswerItem;
  onAnswerSaved: (saved: SavedAnswerItem) => void;
}

function formatDuration(seconds: number): string {
  const mins = String(Math.floor(seconds / 60)).padStart(2, "0");
  const secs = String(seconds % 60).padStart(2, "0");
  return `${mins}:${secs}`;
}

function getPreferredAudioMimeType(): string {
  if (typeof MediaRecorder === "undefined") return "audio/webm";
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus",
  ];
  return (
    candidates.find((mime) => MediaRecorder.isTypeSupported(mime)) ?? "audio/webm"
  );
}

const RecordAnswerSection = forwardRef<
  RecordAnswerSectionHandle,
  RecordAnswerSectionProps
>(function RecordAnswerSection(
  { interview, questionText, activeQuestionIndex, savedAnswer, onAnswerSaved },
  ref
) {
  const [userAnswer, setUserAnswer] = useState(savedAnswer?.userAns ?? "");
  const [followUpDraft, setFollowUpDraft] = useState(
    savedAnswer?.followUp?.userAns ?? ""
  );
  const [isRecording, setIsRecording] = useState(false);
  const [cameraEnabled, setCameraEnabled] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [transcribing, setTranscribing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [stageMessage, setStageMessage] = useState<string | null>(null);
  const [submittingFollowUp, setSubmittingFollowUp] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const discardOnStopRef = useRef(false);

  const stopMediaTracks = useCallback(() => {
    mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
    mediaStreamRef.current = null;
  }, []);

  const stopActiveRecording = useCallback(
    (discard = false) => {
      discardOnStopRef.current = discard;
      const recorder = mediaRecorderRef.current;
      if (recorder && recorder.state !== "inactive") {
        recorder.stop();
      } else {
        stopMediaTracks();
        setIsRecording(false);
      }
    },
    [stopMediaTracks]
  );

  // Clean up mic stream on unmount
  useEffect(() => {
    return () => {
      discardOnStopRef.current = true;
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !== "inactive"
      ) {
        mediaRecorderRef.current.stop();
      }
      stopMediaTracks();
    };
  }, [stopMediaTracks]);

  // Live recording timer
  useEffect(() => {
    if (!isRecording) {
      setRecordingSeconds(0);
      return;
    }
    const timer = window.setInterval(() => {
      setRecordingSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isRecording]);

  // Sync draft answer when switching questions
  useEffect(() => {
    stopActiveRecording(true);
    setUserAnswer(savedAnswer?.userAns ?? "");
    setFollowUpDraft(savedAnswer?.followUp?.userAns ?? "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeQuestionIndex, savedAnswer?.id]);

  const startRecording = async () => {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      toast.error("Microphone recording is unavailable in this browser. Please type your answer below.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      audioChunksRef.current = [];
      discardOnStopRef.current = false;

      const mimeType = getPreferredAudioMimeType();
      const recorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        stopMediaTracks();
        setIsRecording(false);

        if (discardOnStopRef.current) {
          audioChunksRef.current = [];
          return;
        }

        const audioBlob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || mimeType,
        });
        audioChunksRef.current = [];

        if (audioBlob.size < 1000) {
          toast.error("Recording was too short. Please try speaking longer or type your answer.");
          return;
        }

        setTranscribing(true);
        try {
          const res = await transcribeAudio(audioBlob, questionText);
          if (!res.transcript) {
            toast.info("No clear speech detected in recording. You can type or re-record.");
            return;
          }
          setUserAnswer((prev) => {
            const trimmed = prev.trimEnd();
            return trimmed ? `${trimmed} ${res.transcript}` : res.transcript;
          });
          toast.success("Audio transcribed with AI");
        } catch (error) {
          toast.error(
            error instanceof Error
              ? error.message
              : "Could not transcribe audio. You can type your answer below."
          );
        } finally {
          setTranscribing(false);
        }
      };

      recorder.start(500);
      setIsRecording(true);
    } catch {
      stopMediaTracks();
      toast.error(
        "Microphone access denied or unavailable. Check browser permissions or type your answer."
      );
    }
  };

  const toggleRecording = () => {
    if (isRecording) {
      stopActiveRecording(false);
    } else {
      startRecording();
    }
  };

  const handleClear = () => {
    stopActiveRecording(true);
    setUserAnswer("");
  };

  const submitAnswer = useCallback(
    async (trimmedAnswer: string): Promise<boolean> => {
      if (isRecording) {
        stopActiveRecording(true);
      }

      setSubmitting(true);
      setStageMessage("Starting evaluation...");
      try {
        const { answer } = await submitInterviewAnswerStream(
          interview.mockId,
          {
            questionIndex: activeQuestionIndex,
            userAns: trimmedAnswer,
          },
          (info) => setStageMessage(info.message)
        );

        onAnswerSaved(answer);
        setFollowUpDraft(answer.followUp?.userAns ?? "");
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
        setStageMessage(null);
      }
    },
    [
      activeQuestionIndex,
      interview.mockId,
      isRecording,
      onAnswerSaved,
      stopActiveRecording,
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

  const handleSubmitFollowUp = async () => {
    const trimmed = followUpDraft.trim();
    if (trimmed.length < 10) {
      toast.error("Please enter at least 10 characters for your follow-up answer.");
      return;
    }

    setSubmittingFollowUp(true);
    try {
      const { answer } = await submitFollowUpAnswer(interview.mockId, {
        questionIndex: activeQuestionIndex,
        userAns: trimmed,
      });
      onAnswerSaved(answer);
      toast.success(
        `Follow-up evaluated (${answer.followUp?.score ?? "—"}/10)`
      );
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to submit follow-up."
      );
    } finally {
      setSubmittingFollowUp(false);
    }
  };

  const speakFollowUp = (text: string) => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
    }
  };

  useImperativeHandle(
    ref,
    () => ({
      async savePendingDraft() {
        if (submitting || transcribing || submittingFollowUp) return false;
        const trimmed = userAnswer.trim();
        const savedTrimmed = (savedAnswer?.userAns ?? "").trim();

        if (!trimmed || trimmed === savedTrimmed) {
          if (isRecording) stopActiveRecording(true);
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
      stopActiveRecording,
      submitAnswer,
      submitting,
      submittingFollowUp,
      transcribing,
      userAnswer,
    ]
  );

  const trimmedLength = userAnswer.trim().length;
  const isDirty =
    trimmedLength > 0 &&
    userAnswer.trim() !== (savedAnswer?.userAns ?? "").trim();
  const canSubmit = !submitting && !transcribing && trimmedLength >= 10;

  return (
    <div className="animate-fade-up delay-200 flex flex-col gap-4">
      {/* Webcam frame */}
      <div className="relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow-sm">
        {cameraEnabled ? (
          <Webcam
            mirrored={true}
            onUserMediaError={() => {
              setCameraEnabled(false);
              toast.error("Could not access webcam.");
            }}
            className="relative z-10 h-full w-full object-cover"
          />
        ) : (
          <div className="flex flex-col items-center gap-2 text-center text-slate-400">
            <Image
              src="/webcam.png"
              width={64}
              height={64}
              className="opacity-40"
              alt=""
            />
            <span className="text-xs font-medium">Camera preview off</span>
          </div>
        )}

        <button
          type="button"
          onClick={() => setCameraEnabled((prev) => !prev)}
          className="absolute right-3 top-3 z-20 inline-flex items-center gap-1.5 rounded-full bg-slate-950/75 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur transition hover:bg-slate-950"
        >
          {cameraEnabled ? (
            <>
              <VideoOff className="h-3.5 w-3.5" /> Hide Cam
            </>
          ) : (
            <>
              <Video className="h-3.5 w-3.5" /> Show Cam
            </>
          )}
        </button>

        {isRecording && (
          <div className="absolute left-3 top-3 z-20 flex items-center gap-2 rounded-full bg-red-600/90 px-3 py-1 text-xs font-semibold text-white">
            <span className="h-2 w-2 animate-pulse rounded-full bg-white" /> REC{" "}
            {formatDuration(recordingSeconds)}
          </div>
        )}
      </div>

      {/* Editable transcript & answer editor */}
      <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
        <div className="mb-2 flex items-center justify-between">
          <label
            htmlFor="candidate-answer-editor"
            className="text-xs font-semibold uppercase tracking-wider text-gray-500"
          >
            Your Answer (AI Audio Transcribe or Type)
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
          disabled={submitting || transcribing}
          onChange={(event) => setUserAnswer(event.target.value)}
          placeholder="Click 'Record Audio' to capture & transcribe your answer with Gemini, or type/edit directly here..."
          className="resize-y bg-white text-sm text-gray-700"
        />

        {stageMessage && (
          <p className="mt-2 flex items-center gap-2 rounded-lg bg-brand-50 px-3 py-1.5 text-xs font-medium text-brand-700">
            <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
            {stageMessage}
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Button
              type="button"
              disabled={submitting || transcribing}
              variant="outline"
              onClick={toggleRecording}
              className={isRecording ? "border-red-300 text-red-600" : ""}
            >
              {transcribing ? (
                <span className="flex items-center gap-2 text-brand-600">
                  <LoaderCircle className="h-4 w-4 animate-spin" /> Transcribing...
                </span>
              ) : isRecording ? (
                <span className="flex animate-pulse items-center gap-2 text-red-600">
                  <StopCircle className="h-4 w-4" /> Stop & Transcribe (
                  {formatDuration(recordingSeconds)})
                </span>
              ) : (
                <span className="flex items-center gap-2 text-brand-600">
                  <Mic className="h-4 w-4" /> Record Audio
                </span>
              )}
            </Button>

            {userAnswer && !submitting && !transcribing && !isRecording && (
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
            disabled={!canSubmit || isRecording}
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

      {/* Saved evaluation preview + 4-dimension rubric */}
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

          {savedAnswer.rubricBreakdown && (
            <div className="mt-2.5 grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-4">
              <div className="rounded-lg bg-white/80 px-2 py-1.5">
                <span className="text-gray-500">Accuracy</span>
                <p className="font-bold text-emerald-800">
                  {savedAnswer.rubricBreakdown.technicalAccuracy}/10
                </p>
              </div>
              <div className="rounded-lg bg-white/80 px-2 py-1.5">
                <span className="text-gray-500">Depth</span>
                <p className="font-bold text-emerald-800">
                  {savedAnswer.rubricBreakdown.depthAndTradeoffs}/10
                </p>
              </div>
              <div className="rounded-lg bg-white/80 px-2 py-1.5">
                <span className="text-gray-500">Clarity</span>
                <p className="font-bold text-emerald-800">
                  {savedAnswer.rubricBreakdown.clarityAndStructure}/10
                </p>
              </div>
              <div className="rounded-lg bg-white/80 px-2 py-1.5">
                <span className="text-gray-500">Role Fit</span>
                <p className="font-bold text-emerald-800">
                  {savedAnswer.rubricBreakdown.roleAlignment}/10
                </p>
              </div>
            </div>
          )}

          {savedAnswer.feedback && (
            <p className="mt-2 text-xs leading-relaxed text-emerald-800">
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

      {/* Adaptive Follow-Up Probe */}
      {savedAnswer?.followUp?.question && (
        <div className="rounded-2xl border border-brand-200 bg-brand-50/70 p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-700">
              <MessageSquarePlus className="h-4 w-4" /> Adaptive Follow-Up Probe
            </span>
            <button
              type="button"
              onClick={() => speakFollowUp(savedAnswer.followUp!.question)}
              className="inline-flex items-center gap-1 rounded-md border border-brand-200 bg-white px-2 py-1 text-[11px] font-semibold text-brand-600 hover:bg-brand-100"
            >
              <Volume2 className="h-3.5 w-3.5" /> Listen
            </button>
          </div>
          <p className="mt-1 text-xs text-brand-600/90">
            {savedAnswer.followUp.reason}
          </p>
          <p className="mt-2 text-sm font-semibold text-gray-900">
            {savedAnswer.followUp.question}
          </p>

          <Textarea
            rows={3}
            value={followUpDraft}
            disabled={submittingFollowUp}
            onChange={(e) => setFollowUpDraft(e.target.value)}
            placeholder="Answer the interviewer's follow-up probe to boost your depth score..."
            className="mt-3 bg-white text-sm"
          />

          <div className="mt-3 flex items-center justify-between gap-2">
            {savedAnswer.followUp.score !== null && (
              <span className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-brand-700">
                Follow-Up Score: {savedAnswer.followUp.score}/10
              </span>
            )}
            <Button
              type="button"
              size="sm"
              disabled={submittingFollowUp || followUpDraft.trim().length < 10}
              onClick={handleSubmitFollowUp}
              className="ml-auto"
            >
              {submittingFollowUp ? (
                <>
                  <LoaderCircle className="h-3.5 w-3.5 animate-spin" />{" "}
                  Evaluating...
                </>
              ) : savedAnswer.followUp.userAns ? (
                "Update Follow-Up"
              ) : (
                "Submit Follow-Up"
              )}
            </Button>
          </div>

          {savedAnswer.followUp.feedback && (
            <p className="mt-2.5 rounded-lg bg-white/80 p-2.5 text-xs text-gray-700">
              {savedAnswer.followUp.feedback}
            </p>
          )}
        </div>
      )}
    </div>
  );
});

export default RecordAnswerSection;
