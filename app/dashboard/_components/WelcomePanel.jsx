import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BrainCircuit,
  Database,
  Mic,
  Sparkles,
} from "lucide-react";

const chips = [
  { icon: Database, label: "Hybrid RAG Grounded" },
  { icon: Mic, label: "AI Audio Transcribe" },
  { icon: BarChart3, label: "4-Part Rubric + Probes" },
];

function WelcomePanel() {
  return (
    <div className="gradient-brand animate-gradient relative flex h-full min-h-[210px] items-center justify-between gap-6 overflow-hidden rounded-2xl p-7 text-white shadow-brand-lg">
      {/* soft glows */}
      <div className="pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-20 right-24 h-56 w-56 rounded-full bg-white/10 blur-2xl" />

      {/* Text */}
      <div className="relative z-10 max-w-lg">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
          <Sparkles className="h-3.5 w-3.5" /> Hybrid-RAG Engine
        </span>
        <h2 className="mt-3.5 text-2xl font-extrabold leading-tight sm:text-3xl">
          Practice interviews grounded in your real experience
        </h2>
        <p className="mt-2 text-sm text-white/85">
          Attach your resume PDF or prep docs, record voice answers with Gemini
          transcription, and defend your architecture against adaptive follow-ups.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {chips.map((c) => (
            <span
              key={c.label}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-3 py-1.5 text-xs font-medium backdrop-blur"
            >
              <c.icon className="h-3.5 w-3.5" /> {c.label}
            </span>
          ))}
        </div>
        <div className="mt-4">
          <Link
            href="/dashboard/knowledge"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/95 underline-offset-4 hover:underline"
          >
            Upload Resume or Prep Docs in Knowledge Base
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Animated AI core */}
      <div className="relative hidden h-48 w-48 shrink-0 items-center justify-center lg:flex">
        <span className="absolute h-28 w-28 rounded-full border border-white/30 animate-pulse-ring" />
        <span className="absolute h-28 w-28 rounded-full border border-white/30 animate-pulse-ring delay-500" />
        <span className="absolute h-28 w-28 rounded-full border border-white/30 animate-pulse-ring [animation-delay:1.5s]" />

        <div className="animate-spin-slow absolute inset-2 rounded-full border border-dashed border-white/25">
          <span className="absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-white shadow-lg" />
          <span className="absolute -bottom-1.5 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-fuchsia-200 shadow-lg" />
          <span className="absolute top-1/2 -left-1.5 h-2 w-2 -translate-y-1/2 rounded-full bg-violet-200 shadow-lg" />
        </div>

        <div className="animate-float relative z-10 flex h-18 w-18 items-center justify-center rounded-full bg-white/15 p-4 backdrop-blur-md ring-1 ring-white/40">
          <BrainCircuit className="h-8 w-8" />
        </div>
      </div>
    </div>
  );
}

export default WelcomePanel;
