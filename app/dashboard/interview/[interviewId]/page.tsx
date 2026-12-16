"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Webcam from "react-webcam";
import {
  AlertCircle,
  ArrowRight,
  Briefcase,
  Clock,
  Code2,
  Home,
  Lightbulb,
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
          <div className="h-80 animate-shimmer rounded-2xl" />
          <div className="h-80 animate-shimmer rounded-2xl" />
        </div>
      </div>
    );
  }

  if (error || !interviewData) {
    return (
      <div className="mx-auto max-w-xl py-20 text-center">
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-red-100 bg-white p-10 shadow-sm">
          <AlertCircle className="h-10 w-10 text-red-500" />
          <h2 className="text-xl font-bold text-gray-900">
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

  return (
    <div className="mx-auto max-w-5xl py-10">
      <div className="animate-fade-up">
        <h1 className="text-4xl font-extrabold tracking-tight text-gray-900">
          Let&apos;s Get <span className="gradient-text">Started</span>
        </h1>
        <p className="mt-2 text-gray-500">
          Review your interview details and enable your camera to begin.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="animate-fade-up delay-100 flex flex-col gap-5">
          <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-brand-600">
              Interview Details
            </h3>
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-100 text-brand-600">
                  <Briefcase className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs text-gray-400">Job Role / Position</p>
                  <p className="font-semibold text-gray-900">
                    {interviewData.jobPosition}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-100 text-brand-600">
                  <Code2 className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs text-gray-400">
                    Job Description / Tech Stack
                  </p>
                  <p className="font-semibold text-gray-900">
                    {interviewData.jobDesc}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-100 text-brand-600">
                  <Clock className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs text-gray-400">Years of Experience</p>
                  <p className="font-semibold text-gray-900">
                    {interviewData.jobExperience}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
            <h2 className="flex items-center gap-2 font-semibold text-amber-700">
              <Lightbulb className="h-5 w-5" />
              Information
            </h2>
            <p className="mt-2 text-sm text-amber-700/90">
              {process.env.NEXT_PUBLIC_INFORMATION}
            </p>
          </div>
        </div>

        <div className="animate-fade-up delay-200 flex flex-col gap-4">
          {webCamEnabled ? (
            <Webcam
              onUserMedia={() => setWebCamEnabled(true)}
              onUserMediaError={() => {
                setWebCamEnabled(false);
                toast.error(
                  "Could not access webcam/microphone. Please check browser permissions."
                );
              }}
              mirrored={true}
              className="aspect-square w-full rounded-2xl border border-gray-100 object-cover shadow-sm"
            />
          ) : (
            <>
              <div className="flex aspect-square w-full items-center justify-center rounded-2xl border border-dashed border-brand-200 bg-brand-50/40">
                <WebcamIcon className="h-24 w-24 text-brand-300" />
              </div>
              <Button
                variant="outline"
                className="w-full"
                onClick={() => setWebCamEnabled(true)}
              >
                Enable Web Cam and Microphone
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="mt-8 flex justify-end">
        <Link href={`/dashboard/interview/${params.interviewId}/start`}>
          <Button size="lg">
            Start Interview <ArrowRight className="h-5 w-5" />
          </Button>
        </Link>
      </div>
    </div>
  );
}

export default Interview;
