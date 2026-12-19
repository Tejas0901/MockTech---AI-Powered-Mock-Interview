"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Briefcase,
  Calendar,
  Database,
  LoaderCircle,
  MessageSquareText,
  Play,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { InterviewSummary } from "@/lib/api/interviews";

interface InterviewItemCardProps {
  interview: InterviewSummary;
  onDelete?: (mockId: string) => Promise<void>;
}

function InterviewItemCard({ interview, onDelete }: InterviewItemCardProps) {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);

  const onStart = () => {
    router.push(`/dashboard/interview/${interview.mockId}`);
  };

  const onFeedbackPress = () => {
    router.push(`/dashboard/interview/${interview.mockId}/feedback`);
  };

  const handleDelete = async () => {
    if (!onDelete || deleting) return;
    setDeleting(true);
    try {
      await onDelete(interview.mockId);
    } finally {
      setDeleting(false);
    }
  };

  const ragChunks = interview.ragContextMeta?.retrievedChunkCount ?? 0;

  return (
    <div className="card-hover glow-ring group relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
      <div className="gradient-brand absolute inset-x-0 top-0 h-1" />

      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-brand-100 transition-transform duration-300 group-hover:scale-105">
              <Briefcase className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-base font-bold text-slate-900">
                {interview.jobPosition}
              </h2>
              <p className="text-xs font-medium text-slate-500">
                {interview.jobExperience} yr(s) exp
                {interview.questionCount > 0
                  ? ` · ${interview.questionCount} questions`
                  : ""}
              </p>
            </div>
          </div>

          {onDelete && (
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleting}
              title="Delete interview"
              aria-label={`Delete ${interview.jobPosition} interview`}
              className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
            >
              {deleting ? (
                <LoaderCircle className="h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="h-4 w-4" />
              )}
            </button>
          )}
        </div>

        <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-slate-600">
          {interview.jobDesc}
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px]">
          <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-600">
            <Calendar className="h-3 w-3" />
            {interview.createdAt || "—"}
          </span>
          {ragChunks > 0 && (
            <span className="inline-flex items-center gap-1 rounded-md bg-brand-50 px-2 py-0.5 font-semibold text-brand-700">
              <Database className="h-3 w-3" />
              RAG · {ragChunks} chunks
            </span>
          )}
        </div>
      </div>

      <div className="mt-4 flex gap-2.5 pt-2">
        <Button
          size="sm"
          variant="outline"
          className="w-full"
          onClick={onFeedbackPress}
        >
          <MessageSquareText className="h-4 w-4" /> Feedback
        </Button>
        <Button size="sm" className="w-full" onClick={onStart}>
          <Play className="h-4 w-4" /> Start
        </Button>
      </div>
    </div>
  );
}

export default InterviewItemCard;
