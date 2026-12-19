"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronsUpDown,
  Download,
  FileSearch,
  Home,
  MessageSquarePlus,
  MessageSquareText,
  Play,
  Quote,
  Sparkles,
  Target,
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
  type RubricAverages,
} from "@/lib/api/interviews";

type FeedbackFilter = "all" | "needs_work" | "strong" | "followup";

function getScoreTone(score: number) {
  if (score >= 8) {
    return {
      label: "Strong",
      barClass: "bg-emerald-500",
      trackClass: "bg-emerald-100/80",
      textClass: "text-emerald-700",
      badgeClass:
        "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200",
    };
  }
  if (score >= 5) {
    return {
      label: "Solid",
      barClass: "bg-amber-500",
      trackClass: "bg-amber-100/80",
      textClass: "text-amber-700",
      badgeClass:
        "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200",
    };
  }
  return {
    label: "Needs Work",
    barClass: "bg-rose-500",
    trackClass: "bg-rose-100/80",
    textClass: "text-rose-700",
    badgeClass: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200",
  };
}

function getNumericScore(item: FeedbackItem): number {
  if (typeof item.score === "number" && !Number.isNaN(item.score)) {
    return item.score;
  }
  const parsed = item.rating ? parseFloat(item.rating) : 0;
  return Number.isNaN(parsed) ? 0 : parsed;
}

function getPerformanceVerdict(averageRating: number) {
  if (averageRating >= 8) {
    return {
      badge: "Strong Hire Signal",
      title: "Strong Interview Performance",
      subtitle:
        "Your answers demonstrated crisp technical precision, clear trade-off reasoning, and strong alignment with the target role.",
      icon: Trophy,
      badgeTone: "bg-emerald-400/20 text-emerald-100 ring-emerald-300/40",
      iconClass: "text-emerald-300",
    };
  }
  if (averageRating >= 5.5) {
    return {
      badge: "Solid Foundation",
      title: "Promising Performance — Ready to Sharpen",
      subtitle:
        "You covered core concepts well. Review the highlighted gaps and reference comparisons below to reach top-tier consistency.",
      icon: Sparkles,
      badgeTone: "bg-amber-400/20 text-amber-100 ring-amber-300/40",
      iconClass: "text-amber-300",
    };
  }
  return {
    badge: "Focus Areas Identified",
    title: "Room to Grow — Targeted Practice Plan",
    subtitle:
      "Use the side-by-side reference answers and missed concepts below to tighten depth, structure, and role-specific framing.",
    icon: Target,
    badgeTone: "bg-rose-400/20 text-rose-100 ring-rose-300/40",
    iconClass: "text-rose-200",
  };
}

function getRubricExtremes(rubricAverages?: RubricAverages | null) {
  if (!rubricAverages) return null;
  const entries = [
    { label: "Accuracy", score: rubricAverages.technicalAccuracy },
    { label: "Depth", score: rubricAverages.depthAndTradeoffs },
    { label: "Clarity", score: rubricAverages.clarityAndStructure },
    { label: "Role Fit", score: rubricAverages.roleAlignment },
  ];
  const sorted = [...entries].sort((a, b) => b.score - a.score);
  return { strongest: sorted[0], focus: sorted[sorted.length - 1] };
}

function RubricMetricBar({
  label,
  weight,
  score,
  compact = false,
}: {
  label: string;
  weight?: string;
  score: number;
  compact?: boolean;
}) {
  const pct = Math.min(100, Math.max(0, score * 10));
  const tone = getScoreTone(score);
  return (
    <div
      className={
        compact
          ? "rounded-lg border border-slate-200/70 bg-slate-50/70 p-2.5"
          : "rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5"
      }
    >
      <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
        <span className="flex items-center gap-1.5 font-semibold text-slate-700">
          {label}
          {weight && (
            <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-500 ring-1 ring-slate-200/80">
              {weight}
            </span>
          )}
        </span>
        <span className={`font-bold tabular-nums ${tone.textClass}`}>
          {score}/10
        </span>
      </div>
      <div
        className={`h-2 w-full overflow-hidden rounded-full ${tone.trackClass}`}
      >
        <div
          className={`${tone.barClass} h-full rounded-full transition-all duration-500`}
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
  const [openItems, setOpenItems] = useState<Record<number, boolean>>({});
  const [filter, setFilter] = useState<FeedbackFilter>("all");
  const [summary, setSummary] = useState<FeedbackSummary>({
    averageRating: 0,
    answeredCount: 0,
    totalQuestions: 0,
  });
  const [jobPosition, setJobPosition] = useState<string>("");
  const [jobExperience, setJobExperience] = useState<string>("");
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

        const items = data.feedbackList ?? [];
        setFeedbackList(items);
        if (items[0]) {
          setOpenItems({ [items[0].id]: true });
        }
        setSummary(data.summary);
        setJobPosition(data.interview?.jobPosition ?? "");
        setJobExperience(data.interview?.jobExperience ?? "");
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

  const filterCounts = useMemo(() => {
    let needsWork = 0;
    let strong = 0;
    let followup = 0;
    for (const item of feedbackList) {
      const score = getNumericScore(item);
      if (score < 6) needsWork += 1;
      if (score >= 8) strong += 1;
      if (item.followUp?.question) followup += 1;
    }
    return {
      all: feedbackList.length,
      needs_work: needsWork,
      strong,
      followup,
    };
  }, [feedbackList]);

  const filteredFeedbackList = useMemo(() => {
    if (filter === "all") return feedbackList;
    return feedbackList.filter((item) => {
      const score = getNumericScore(item);
      if (filter === "needs_work") return score < 6;
      if (filter === "strong") return score >= 8;
      return Boolean(item.followUp?.question);
    });
  }, [feedbackList, filter]);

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
      <div className="mx-auto max-w-5xl space-y-5 py-8">
        <div className="flex items-center justify-between">
          <div className="h-9 w-36 animate-shimmer rounded-lg" />
          <div className="flex gap-2">
            <div className="h-9 w-32 animate-shimmer rounded-lg" />
            <div className="h-9 w-36 animate-shimmer rounded-lg" />
          </div>
        </div>
        <div className="h-52 animate-shimmer rounded-3xl" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 animate-shimmer rounded-2xl" />
          ))}
        </div>
        <div className="h-44 animate-shimmer rounded-2xl" />
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-16 animate-shimmer rounded-xl" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-xl py-20 text-center">
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-rose-200/80 bg-white p-10 shadow-sm">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">{error}</h2>
          <Button onClick={() => router.replace("/dashboard")}>
            <Home className="h-4 w-4" /> Back to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  const verdict = getPerformanceVerdict(summary.averageRating);
  const VerdictIcon = verdict.icon;
  const rubricExtremes = getRubricExtremes(summary.rubricAverages);
  const allFilteredOpen =
    filteredFeedbackList.length > 0 &&
    filteredFeedbackList.every((item) => openItems[item.id]);
  const totalQ = summary.totalQuestions || summary.answeredCount;

  return (
    <div className="mx-auto max-w-5xl py-8">
      {feedbackList.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-4 rounded-3xl border border-dashed border-slate-200 bg-white/80 py-20 text-center shadow-sm">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <FileSearch className="h-8 w-8" />
          </div>
          <div className="space-y-1">
            <h2 className="text-xl font-bold text-slate-800">
              No Interview Feedback Found
            </h2>
            <p className="max-w-md text-sm text-slate-500">
              Save at least one answer during your interview session to unlock
              AI rubric scoring, feedback, and grounded references.
            </p>
          </div>
          <div className="mt-2 flex flex-wrap justify-center gap-3">
            <Button
              variant="outline"
              onClick={() => router.replace("/dashboard")}
            >
              <Home className="h-4 w-4" /> Back to Dashboard
            </Button>
            <Button
              onClick={() =>
                router.push(`/dashboard/interview/${params.interviewId}/start`)
              }
            >
              <Play className="h-4 w-4" /> Answer Questions
            </Button>
          </div>
        </div>
      ) : (
        <>
          {/* Top Action Bar */}
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.replace("/dashboard")}
                className="border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              >
                <ArrowLeft className="h-4 w-4" /> Dashboard
              </Button>
              <span className="hidden text-xs font-medium text-slate-400 sm:inline">
                /
              </span>
              <span className="hidden text-xs font-semibold uppercase tracking-wider text-slate-500 sm:inline">
                Interview Scorecard
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  router.push(`/dashboard/interview/${params.interviewId}/start`)
                }
                className="border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              >
                <Play className="h-3.5 w-3.5" /> Practice Again
              </Button>
              <Button
                size="sm"
                onClick={handleExportReport}
                className="shadow-sm"
              >
                <Download className="h-3.5 w-3.5" /> Export Report (.md)
              </Button>
            </div>
          </div>

          {/* Score-Aware Executive Hero */}
          <div className="animate-fade-up relative overflow-hidden rounded-3xl bg-slate-950 p-6 text-white shadow-xl sm:p-8">
            <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-brand-600/30 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-20 left-1/3 h-56 w-56 rounded-full bg-accent-500/20 blur-3xl" />

            <div className="relative flex flex-col justify-between gap-6 md:flex-row md:items-center">
              <div className="max-w-2xl space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1 ${verdict.badgeTone}`}
                  >
                    <VerdictIcon className={`h-3.5 w-3.5 ${verdict.iconClass}`} />
                    {verdict.badge}
                  </span>
                  {jobPosition && (
                    <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-slate-200 ring-1 ring-white/15">
                      {jobPosition}
                      {jobExperience ? ` · ${jobExperience} yrs` : ""}
                    </span>
                  )}
                </div>

                <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                  {verdict.title}
                </h1>
                <p className="text-sm leading-relaxed text-slate-300">
                  {verdict.subtitle}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-4 self-start rounded-2xl border border-white/15 bg-white/10 px-6 py-4 backdrop-blur md:self-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15">
                  <VerdictIcon className={`h-6 w-6 ${verdict.iconClass}`} />
                </div>
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-300">
                    Overall Score
                  </p>
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-extrabold tabular-nums text-white">
                      {summary.averageRating}
                    </span>
                    <span className="text-sm font-medium text-slate-300">
                      / 10
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* KPI Stat Strip */}
          <div className="animate-fade-up delay-75 mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
              <p className="text-xs font-medium text-slate-500">
                Questions Answered
              </p>
              <p className="mt-1.5 text-2xl font-bold tabular-nums text-slate-900">
                {summary.answeredCount}
                <span className="text-sm font-medium text-slate-400">
                  {" "}
                  / {totalQ}
                </span>
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
              <p className="text-xs font-medium text-slate-500">
                Follow-Up Probes
              </p>
              <p className="mt-1.5 text-2xl font-bold tabular-nums text-slate-900">
                {summary.followUpsAnswered ?? 0}
                <span className="ml-1.5 text-xs font-medium text-slate-400">
                  completed
                </span>
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
              <p className="text-xs font-medium text-slate-500">
                Strongest Pillar
              </p>
              <p className="mt-1.5 truncate text-lg font-bold text-emerald-700">
                {rubricExtremes
                  ? `${rubricExtremes.strongest.label} (${rubricExtremes.strongest.score})`
                  : "—"}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
              <p className="text-xs font-medium text-slate-500">
                Top Growth Area
              </p>
              <p className="mt-1.5 truncate text-lg font-bold text-amber-700">
                {rubricExtremes
                  ? `${rubricExtremes.focus.label} (${rubricExtremes.focus.score})`
                  : "—"}
              </p>
            </div>
          </div>

          {/* Competency Rubric Scorecard */}
          {summary.rubricAverages && (
            <div className="animate-fade-up delay-100 mt-5 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-600">
                  <BarChart3 className="h-4 w-4" /> Competency Rubric Breakdown
                </h2>
                <span className="text-xs text-slate-500">
                  Weighted 4-pillar scoring calibrated across all responses
                </span>
              </div>
              <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <RubricMetricBar
                  label="Technical Accuracy"
                  weight="35%"
                  score={summary.rubricAverages.technicalAccuracy}
                />
                <RubricMetricBar
                  label="Depth & Trade-offs"
                  weight="30%"
                  score={summary.rubricAverages.depthAndTradeoffs}
                />
                <RubricMetricBar
                  label="Clarity & Structure"
                  weight="20%"
                  score={summary.rubricAverages.clarityAndStructure}
                />
                <RubricMetricBar
                  label="Role Alignment"
                  weight="15%"
                  score={summary.rubricAverages.roleAlignment}
                />
              </div>
            </div>
          )}

          {/* Filter & Expand Controls */}
          <div className="mt-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "all", label: "All Questions", count: filterCounts.all },
                  {
                    id: "needs_work",
                    label: "Needs Work (<6)",
                    count: filterCounts.needs_work,
                  },
                  {
                    id: "strong",
                    label: "Strong (8+)",
                    count: filterCounts.strong,
                  },
                  {
                    id: "followup",
                    label: "Follow-Ups",
                    count: filterCounts.followup,
                  },
                ] as const
              ).map((tab) => {
                const active = filter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilter(tab.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all ${
                      active
                        ? "bg-slate-900 text-white shadow-sm"
                        : "border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    {tab.label}
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                        active
                          ? "bg-white/20 text-white"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {filteredFeedbackList.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  const nextState: Record<number, boolean> = { ...openItems };
                  filteredFeedbackList.forEach((item) => {
                    nextState[item.id] = !allFilteredOpen;
                  });
                  setOpenItems(nextState);
                }}
                className="inline-flex items-center gap-1.5 self-start rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-brand-600 shadow-sm transition-colors hover:border-brand-200 hover:bg-brand-50 sm:self-auto"
              >
                <ChevronsUpDown className="h-3.5 w-3.5" />
                {allFilteredOpen ? "Collapse All" : "Expand All"}
              </button>
            )}
          </div>

          {filteredFeedbackList.length === 0 ? (
            <div className="mt-4 flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-slate-200 bg-white py-12 text-center">
              <p className="text-sm font-medium text-slate-600">
                No questions match this filter.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setFilter("all")}
              >
                Show All Questions
              </Button>
            </div>
          ) : (
            <div className="mt-4 space-y-3.5">
              {filteredFeedbackList.map((item, index) => {
                const numericScore = getNumericScore(item);
                const tone = getScoreTone(numericScore);
                const isOpen = Boolean(openItems[item.id]);
                const questionNumber =
                  typeof item.questionIndex === "number"
                    ? item.questionIndex + 1
                    : index + 1;

                return (
                  <Collapsible
                    key={item.id}
                    open={isOpen}
                    onOpenChange={(nextOpen: boolean) =>
                      setOpenItems((prev) => ({ ...prev, [item.id]: nextOpen }))
                    }
                    className="animate-fade-up"
                    style={{
                      animationDelay: `${Math.min(index, 8) * 45}ms`,
                    }}
                  >
                    <CollapsibleTrigger className="group flex w-full items-start justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-4 text-left shadow-sm transition-all hover:border-brand-300 hover:shadow-md sm:items-center sm:p-5">
                      <div className="flex min-w-0 items-start gap-3.5 sm:items-center">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-xs font-bold tabular-nums text-brand-700 ring-1 ring-brand-200/70">
                          {String(questionNumber).padStart(2, "0")}
                        </span>
                        <div className="min-w-0 space-y-1">
                          <p className="text-sm font-semibold leading-snug text-slate-900 sm:text-base">
                            {item.question}
                          </p>
                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                            {item.followUp?.question && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2 py-0.5 font-medium text-violet-700 ring-1 ring-violet-200/70">
                                <MessageSquarePlus className="h-3 w-3" />
                                Follow-up Probe
                              </span>
                            )}
                            {item.citations && item.citations.length > 0 && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-600">
                                <BookOpen className="h-3 w-3 text-brand-600" />
                                {item.citations.length} Grounded Source
                                {item.citations.length > 1 ? "s" : ""}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2.5">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold tabular-nums ${tone.badgeClass}`}
                        >
                          <span>{item.score ?? item.rating ?? "—"}/10</span>
                          <span className="hidden font-semibold sm:inline">
                            · {tone.label}
                          </span>
                        </span>
                        <ChevronDown className="h-5 w-5 text-slate-400 transition-transform duration-200 group-data-[state=open]:rotate-180" />
                      </div>
                    </CollapsibleTrigger>

                    <CollapsibleContent>
                      <div className="mt-2 space-y-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
                        {/* Per-Question Rubric + Evidence & Gaps */}
                        {item.rubricBreakdown && (
                          <div className="space-y-4 rounded-xl border border-slate-200/70 bg-slate-50/50 p-4">
                            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                              <RubricMetricBar
                                compact
                                label="Accuracy"
                                score={item.rubricBreakdown.technicalAccuracy}
                              />
                              <RubricMetricBar
                                compact
                                label="Depth"
                                score={item.rubricBreakdown.depthAndTradeoffs}
                              />
                              <RubricMetricBar
                                compact
                                label="Clarity"
                                score={item.rubricBreakdown.clarityAndStructure}
                              />
                              <RubricMetricBar
                                compact
                                label="Role Fit"
                                score={item.rubricBreakdown.roleAlignment}
                              />
                            </div>

                            {(item.rubricBreakdown.evidenceQuotes.length > 0 ||
                              item.rubricBreakdown.missedConcepts.length >
                                0) && (
                              <div className="grid grid-cols-1 gap-4 border-t border-slate-200/70 pt-3.5 md:grid-cols-2">
                                {item.rubricBreakdown.evidenceQuotes.length >
                                  0 && (
                                  <div>
                                    <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                                      <Quote className="h-3.5 w-3.5 text-brand-500" />
                                      Evidence from Your Response
                                    </span>
                                    <div className="mt-2 space-y-1.5">
                                      {item.rubricBreakdown.evidenceQuotes.map(
                                        (quote, qIdx) => (
                                          <blockquote
                                            key={qIdx}
                                            className="rounded-lg border-l-2 border-brand-400 bg-white px-3 py-1.5 text-xs italic text-slate-700 shadow-sm"
                                          >
                                            &ldquo;{quote}&rdquo;
                                          </blockquote>
                                        )
                                      )}
                                    </div>
                                  </div>
                                )}

                                {item.rubricBreakdown.missedConcepts.length >
                                  0 && (
                                  <div>
                                    <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                                      <Target className="h-3.5 w-3.5 text-amber-600" />
                                      Concepts to Strengthen
                                    </span>
                                    <div className="mt-2 flex flex-wrap gap-1.5">
                                      {item.rubricBreakdown.missedConcepts.map(
                                        (concept, cIdx) => (
                                          <span
                                            key={cIdx}
                                            className="rounded-full border border-amber-200/80 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800"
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
                          </div>
                        )}

                        {/* Side-by-Side Answer Comparison */}
                        <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
                          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 text-sm text-slate-800">
                            <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
                              <User className="h-3.5 w-3.5 text-slate-500" />
                              Your Answer
                            </span>
                            <p className="mt-2 whitespace-pre-wrap leading-relaxed text-slate-700">
                              {item.userAns || "No answer recorded."}
                            </p>
                          </div>

                          <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-4 text-sm text-emerald-950">
                            <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700">
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                              Reference Answer
                            </span>
                            <p className="mt-2 whitespace-pre-wrap leading-relaxed text-emerald-950/90">
                              {item.correctAns || "No reference answer available."}
                            </p>
                          </div>
                        </div>

                        {/* AI Coach Feedback */}
                        <div className="rounded-xl border border-brand-200/80 bg-brand-50/50 p-4 text-sm text-slate-800">
                          <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-700">
                            <MessageSquareText className="h-3.5 w-3.5 text-brand-600" />
                            AI Coach Feedback
                          </span>
                          <p className="mt-2 leading-relaxed text-slate-700">
                            {item.feedback || "No feedback generated."}
                          </p>
                        </div>

                        {/* Adaptive Follow-Up Probe */}
                        {item.followUp?.question && (
                          <div className="rounded-xl border border-violet-200/90 bg-violet-50/60 p-4 text-xs text-violet-950">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-violet-800">
                                <MessageSquarePlus className="h-3.5 w-3.5" />
                                Adaptive Follow-Up Probe
                              </span>
                              {item.followUp.score !== null && (
                                <span className="rounded-full bg-violet-100 px-2.5 py-0.5 font-bold tabular-nums text-violet-800 ring-1 ring-violet-200">
                                  {item.followUp.score}/10
                                </span>
                              )}
                            </div>
                            <p className="mt-2 text-sm font-semibold text-violet-950">
                              {item.followUp.question}
                            </p>
                            {item.followUp.reason && (
                              <p className="mt-1 text-violet-700">
                                Probe rationale: {item.followUp.reason}
                              </p>
                            )}
                            {item.followUp.userAns ? (
                              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                                <div className="rounded-lg border border-violet-200/70 bg-white/90 p-3 text-slate-700">
                                  <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                    Your Follow-Up
                                  </span>
                                  <p className="mt-1 leading-relaxed">
                                    {item.followUp.userAns}
                                  </p>
                                </div>
                                {item.followUp.feedback && (
                                  <div className="rounded-lg border border-violet-200/70 bg-white/90 p-3 text-violet-900">
                                    <span className="block text-[11px] font-bold uppercase tracking-wider text-violet-700">
                                      Follow-Up Coaching
                                    </span>
                                    <p className="mt-1 leading-relaxed">
                                      {item.followUp.feedback}
                                    </p>
                                  </div>
                                )}
                              </div>
                            ) : (
                              <p className="mt-2 italic text-violet-700">
                                Follow-up probe was not answered during the
                                session.
                              </p>
                            )}
                          </div>
                        )}

                        {/* Grounded Sources (Hybrid RAG) */}
                        {item.citations && item.citations.length > 0 && (
                          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 text-xs text-slate-700">
                            <span className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-slate-700">
                              <BookOpen className="h-3.5 w-3.5 text-brand-600" />
                              Grounded Sources (Hybrid RAG)
                            </span>
                            <div className="mt-2.5 grid grid-cols-1 gap-2.5 md:grid-cols-2">
                              {item.citations.map((cite) => (
                                <div
                                  key={cite.chunkId}
                                  className="rounded-lg border border-slate-200/70 bg-white p-3"
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="font-semibold text-slate-900">
                                      {cite.docTitle}
                                      {cite.sectionTitle
                                        ? ` · ${cite.sectionTitle}`
                                        : ""}
                                    </span>
                                    <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-medium text-brand-700">
                                      {cite.matchedBy} · RRF{" "}
                                      {cite.score.toFixed(4)}
                                    </span>
                                  </div>
                                  <p className="mt-1.5 line-clamp-3 leading-relaxed text-slate-500">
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
                );
              })}
            </div>
          )}

          {/* Bottom Navigation Footer */}
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
            <p className="text-xs text-slate-500">
              Want to raise your score? Retake any question or export your full
              Markdown scorecard.
            </p>
            <div className="flex flex-wrap gap-2.5">
              <Button
                variant="outline"
                onClick={() => router.replace("/dashboard")}
              >
                <Home className="h-4 w-4" /> Dashboard
              </Button>
              <Button
                variant="outline"
                onClick={() =>
                  router.push(`/dashboard/interview/${params.interviewId}/start`)
                }
              >
                <Play className="h-4 w-4" /> Practice Again
              </Button>
              <Button onClick={handleExportReport}>
                <Download className="h-4 w-4" /> Export Markdown Report
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default Feedback;
