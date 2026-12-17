import React from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  BarChart3,
  Database,
  FileText,
  Lightbulb,
  MessageSquarePlus,
  Mic,
  Sparkles,
} from "lucide-react";

const steps = [
  {
    icon: Database,
    title: "Ground with Resume & Docs",
    desc: "Upload your PDF resume, paste a job description, or add engineering guides in Knowledge Base. MockTech indexes chunks into Neon pgvector + Postgres FTS.",
  },
  {
    icon: Mic,
    title: "Answer & Defend Follow-Ups",
    desc: "Record audio on any browser (transcribed via Gemini multimodal AI) or edit text directly, watch SSE evaluation stages, and tackle adaptive follow-up probes.",
  },
  {
    icon: BarChart3,
    title: "Review Scorecard & Telemetry",
    desc: "Inspect your 4-dimension rubric scores, evidence quotes, missed concepts, and Hybrid RAG citations—then export a Markdown report or check Observability.",
  },
];

const tips = [
  {
    icon: FileText,
    title: "Attach your Resume",
    desc: "Attaching a PDF resume generates questions tailored to your actual systems, metrics, and tech stack.",
  },
  {
    icon: Lightbulb,
    title: "Cover Trade-offs",
    desc: "Explain why you picked an approach, edge cases, and failure modes to maximize Depth & Trade-offs (30%).",
  },
  {
    icon: MessageSquarePlus,
    title: "Answer Follow-Ups",
    desc: "When the AI interviewer triggers an Adaptive Follow-Up Probe, answering it can raise your final question score.",
  },
];

const faqs = [
  {
    q: "How does Hybrid RAG grounding work?",
    a: "Uploaded resumes, job descriptions, and prep docs are split into section-aware chunks, embedded into 768-dim pgvector vectors, and searched alongside Postgres full-text search using Reciprocal Rank Fusion (RRF).",
  },
  {
    q: "Which browsers support voice recording?",
    a: "Audio recording uses standard MediaRecorder and sends recordings to /api/transcribe (powered by Gemini multimodal transcription), so it works across Chrome, Edge, Firefox, and Safari—plus you can edit text anytime.",
  },
  {
    q: "How are answers scored?",
    a: "Answers are graded against a calibrated 4-dimension rubric: Technical Accuracy (35%), Depth & Trade-offs (30%), Clarity & Structure (20%), and Role Alignment (15%), complete with verbatim evidence quotes.",
  },
  {
    q: "What is on the Observability page?",
    a: "You can inspect live p50/p95 AI latency, token spend, recent trace logs, and golden-dataset benchmark results (Hybrid RAG Recall@K, MRR, and rubric MAE) generated via npm run eval.",
  },
];

function HowItWorks() {
  return (
    <div className="py-10 md:py-12">
      {/* Header */}
      <div className="animate-fade-up mx-auto max-w-2xl text-center">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white px-4 py-1.5 text-xs font-semibold text-brand-700 shadow-sm">
          <Sparkles className="h-3.5 w-3.5" /> Architecture &amp; Guide
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
          How <span className="gradient-text">MockTech</span> Works
        </h1>
        <p className="mt-3 text-sm text-slate-500 sm:text-base">
          A grounded Hybrid-RAG mock interview workflow built for realistic
          technical and behavioral practice.
        </p>
      </div>

      {/* Steps */}
      <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
        {steps.map((step, i) => (
          <div
            key={step.title}
            className="animate-fade-up glow-ring card-hover group relative rounded-2xl border border-slate-200/80 bg-white p-7 shadow-sm"
            style={{ animationDelay: `${i * 80}ms` }}
          >
            <div className="gradient-brand flex h-12 w-12 items-center justify-center rounded-xl text-white shadow-brand transition-transform duration-300 group-hover:scale-105">
              <step.icon className="h-6 w-6" />
            </div>
            <div className="mt-5 flex items-center gap-2">
              <span className="text-xs font-bold text-brand-600">0{i + 1}</span>
              <span className="h-px flex-1 bg-gradient-to-r from-brand-200 to-transparent" />
            </div>
            <h3 className="mt-3 text-lg font-bold text-slate-900">
              {step.title}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              {step.desc}
            </p>
          </div>
        ))}
      </div>

      {/* Tips */}
      <div className="mx-auto mt-14 max-w-5xl">
        <h3 className="text-center text-xs font-bold uppercase tracking-wider text-brand-600">
          Tips for higher scores
        </h3>
        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-3">
          {tips.map((tip) => (
            <div
              key={tip.title}
              className="card-hover flex items-start gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                <tip.icon className="h-5 w-5" />
              </div>
              <div>
                <h4 className="font-semibold text-slate-900">{tip.title}</h4>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {tip.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* FAQ */}
      <div className="mx-auto mt-14 max-w-3xl">
        <h3 className="text-center text-2xl font-bold tracking-tight text-slate-900">
          Frequently asked questions
        </h3>
        <div className="mt-6 space-y-3">
          {faqs.map((faq, i) => (
            <div
              key={i}
              className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm"
            >
              <h4 className="font-semibold text-slate-900">{faq.q}</h4>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                {faq.a}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* CTA */}
      <div className="mx-auto mt-14 max-w-4xl">
        <div className="gradient-brand animate-gradient relative overflow-hidden rounded-3xl px-8 py-11 text-center shadow-brand-lg">
          <div className="pointer-events-none absolute -top-16 -right-16 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
          <h2 className="text-2xl font-bold text-white sm:text-3xl">
            Ready to test your skills?
          </h2>
          <p className="mx-auto mt-2.5 max-w-lg text-sm text-white/85">
            Upload your resume in Knowledge Base or jump straight into a mock
            interview from your Dashboard.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/dashboard"
              className="group inline-flex items-center gap-2 rounded-xl bg-white px-7 py-3 text-sm font-bold text-brand-700 shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl"
            >
              Go to Dashboard
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
            <Link
              href="/dashboard/observability"
              className="inline-flex items-center gap-2 rounded-xl bg-white/15 px-6 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/25"
            >
              <Activity className="h-4 w-4" /> View Observability
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default HowItWorks;
