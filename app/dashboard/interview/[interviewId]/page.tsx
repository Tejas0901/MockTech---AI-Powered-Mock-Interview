"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Webcam from "react-webcam";
import {
  AlertCircle,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Clock,
  Code2,
  Database,
  Home,
  Lightbulb,
  VideoOff,
  WebcamIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  fetchInterviewSession,
  type InterviewSummary,
} from "@/lib/api/interviews";

function Interview({ params }: { params: { interviewId: string } }) {
  const [interviewData, setInterviewData] = useState<InterviewSummary | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [webCamEnabled, setWebCamEnabled] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchInterviewSession(params.interviewId);
        if (!cancelled) {
          setInterviewData(data.interview);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load interview"
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [params.interviewId]);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl space-y-6 py-10">
        <div className="h-12 w-64 animate-shimmer rounded-xl" />
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="h-72 animate-shimmer rounded-2xl" />
          <div className="h-72 animate-shimmer rounded-2xl" />
        </div>
      </div>
    );
  }

  if (error || !interviewData) {
    return (
      <div className="mx-auto max-w-xl py-20 text-center">
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-red-100 bg-white p-10 shadow-sm">
          <AlertCircle className="h-10 w-10 text-red-500" />
          <h2 className="text-xl font-bold text-slate-900">
            {error || "Interview not found"}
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

  const ragChunks = interviewData.ragContextMeta?.retrievedChunkCount ?? 0;

  return (
    <div className="mx-auto max-w-5xl py-8 md:py-10">
      <div className="animate-fade-up">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          Session <span className="gradient-text">Pre-Flight</span>
        </h1>
        <p className="mt-1.5 text-sm text-slate-500 sm:text-base">
          Review your role context and optionally enable your webcam before
          starting.
        </p>
      </div>

      <div className="mt-7 grid grid-cols-1 items-start gap-6 md:grid-cols-2">
        <div className="animate-fade-up delay-100 flex flex-col gap-5">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-brand-600">
                Interview Details
              </h3>
              {ragChunks > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-semibold text-brand-700">
                  <Database className="h-3 w-3" /> RAG · {ragChunks} chunks
                </span>
              )}
            </div>

            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                  <Briefcase className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs text-slate-400">Job Role / Position</p>
                  <p className="font-semibold text-slate-900">
                    {interviewData.jobPosition}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                  <Code2 className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs text-slate-400">
                    Job Description / Tech Stack
                  </p>
                  <p className="text-sm font-medium text-slate-800">
                    {interviewData.jobDesc}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                  <Clock className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs text-slate-400">Years of Experience</p>
                  <p className="font-semibold text-slate-900">
                    {interviewData.jobExperience} year(s)
                  </p>
                </div>
              </div>

              {interviewData.attachedDocuments &&
                interviewData.attachedDocuments.length > 0 && (
                  <div className="border-t border-slate-100 pt-3">
                    <p className="mb-1.5 text-xs text-slate-400">
                      Attached Grounding Documents
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {interviewData.attachedDocuments.map((doc) => (
                        <span
                          key={doc.docId}
                          className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
                        >
                          {doc.title}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
            </div>
          </div>

          <div className="rounded-2xl border border-amber-200/80 bg-amber-50/80 p-5">
            <h2 className="flex items-center gap-2 text-sm font-bold text-amber-800">
              <Lightbulb className="h-4 w-4" />
              Before you begin
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-amber-800/90">
              {process.env.NEXT_PUBLIC_INFORMATION ||
                "Allow microphone access to record answers with Gemini AI transcription, or type directly. Camera preview is optional."}
            </p>
          </div>
        </div>

        <div className="animate-fade-up delay-200 flex flex-col gap-4">
          {webCamEnabled ? (
            <div className="space-y-3">
              <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 shadow-sm">
                <Webcam
                  onUserMedia={() => setWebCamEnabled(true)}
                  onUserMediaError={() => {
                    setWebCamEnabled(false);
                    toast.error(
                      "Could not access webcam/microphone. Please check browser permissions."
                    );
                  }}
                  mirrored={true}
                  className="aspect-video w-full object-cover"
                />
                <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-600/90 px-2.5 py-1 text-[11px] font-semibold text-white">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Camera Ready
                </span>
              </div>
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => setWebCamEnabled(false)}
              >
                <VideoOff className="h-4 w-4" /> Turn Off Camera Preview
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
              <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-brand-200 bg-brand-50/40 text-center">
                <WebcamIcon className="h-14 w-14 text-brand-400" />
                <p className="text-xs font-medium text-slate-500">
                  Camera preview is off (optional)
                </p>
              </div>
              <Button
                variant="outline"
                className="w-full"
                onClick={() => setWebCamEnabled(true)}
              >
                Enable Web Cam & Microphone Check
              </Button>
            </div>
          )}

          <Link
            href={`/dashboard/interview/${params.interviewId}/start`}
            className="mt-2"
          >
            <Button size="lg" className="w-full">
              Start Interview <ArrowRight className="h-5 w-5" />
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default Interview;
