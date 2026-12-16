"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useUser } from "@clerk/nextjs";
import { AlertCircle, RefreshCw, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  deleteInterview,
  fetchInterviews,
  type InterviewSummary,
} from "@/lib/api/interviews";
import InterviewItemCard from "./InterviewItemCard";

function InterviewList() {
  const { isLoaded, user } = useUser();
  const [interviewList, setInterviewList] = useState<InterviewSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadInterviews = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchInterviews();
      setInterviewList(data.interviews ?? []);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to load interviews";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isLoaded && user) {
      loadInterviews();
    } else if (isLoaded && !user) {
      setLoading(false);
    }
  }, [isLoaded, user, loadInterviews]);

  const handleDelete = async (mockId: string) => {
    try {
      await deleteInterview(mockId);
      setInterviewList((prev) =>
        prev.filter((item) => item.mockId !== mockId)
      );
      toast.success("Interview deleted");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to delete interview";
      toast.error(message);
    }
  };

  return (
    <div className="mt-4">
      <div className="mb-4 flex items-center gap-3">
        <h2 className="text-2xl font-bold tracking-tight text-gray-900">
          Previous Mock Interviews
        </h2>
        {!loading && interviewList.length > 0 && (
          <span className="rounded-full bg-brand-100 px-2.5 py-0.5 text-xs font-semibold text-brand-700">
            {interviewList.length}
          </span>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-[150px] w-full animate-shimmer rounded-2xl"
            />
          ))}
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-red-100 bg-red-50/70 p-10 text-center">
          <AlertCircle className="h-8 w-8 text-red-500" />
          <p className="font-medium text-red-800">{error}</p>
          <Button variant="outline" size="sm" onClick={loadInterviews}>
            <RefreshCw className="h-4 w-4" /> Retry
          </Button>
        </div>
      ) : interviewList.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-gray-200 bg-white/70 p-12 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-100 text-brand-600">
            <Sparkles className="h-6 w-6" />
          </div>
          <h3 className="text-lg font-semibold text-gray-800">
            No mock interviews yet
          </h3>
          <p className="max-w-md text-sm text-gray-500">
            Click &ldquo;Add New Interview&rdquo; above to generate tailored
            questions for your target role and start practicing.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {interviewList.map((interview, index) => (
            <div
              key={interview.mockId}
              className="animate-fade-up"
              style={{ animationDelay: `${Math.min(index, 8) * 70}ms` }}
            >
              <InterviewItemCard
                interview={interview}
                onDelete={handleDelete}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default InterviewList;
