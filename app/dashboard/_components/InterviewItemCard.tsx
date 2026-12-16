"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Briefcase,
  Calendar,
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

  return (
    <div className="card-hover glow-ring group relative overflow-hidden rounded-2xl border border-gray-100 bg-white p-5">
      <div className="gradient-brand absolute inset-x-0 top-0 h-1" />

      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-600 transition-transform duration-300 group-hover:scale-110">
            <Briefcase className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="truncate text-lg font-bold text-gray-900">
              {interview.jobPosition}
            </h2>
            <p className="text-sm text-gray-500">
              {interview.jobExperience} Years of Experience
              {interview.questionCount > 0
                ? ` · ${interview.questionCount} Questions`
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
            className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
          >
            {deleting ? (
              <LoaderCircle className="h-4 w-4 animate-spin" />
            ) : (
              <Trash2 className="h-4 w-4" />
            )}
          </button>
        )}
      </div>

      <div className="mt-3 flex items-center gap-1.5 text-xs text-gray-400">
        <Calendar className="h-3.5 w-3.5" />
        Created At: {interview.createdAt || "—"}
      </div>

      <div className="mt-4 flex gap-3">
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
