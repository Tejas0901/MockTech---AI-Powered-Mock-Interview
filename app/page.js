import Image from "next/image";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  BarChart3,
  BookOpen,
  BrainCircuit,
  CheckCircle2,
  Database,
  FileText,
  MessageSquarePlus,
  Mic,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

const capabilities = [
  {
    icon: Database,
    title: "Hybrid RAG (pgvector + FTS)",
    desc: "Upload your resume PDF, full job description, or engineering guides. Reciprocal Rank Fusion combines dense embeddings and Postgres full-text search with source citations.",
  },
  {
    icon: Mic,
    title: "Cross-Browser AI Transcription",
    desc: "Record naturally via MediaRecorder on any modern browser. Gemini multimodal transcription preserves technical terms like pgvector, idempotency, and Kubernetes.",
  },
  {
    icon: BarChart3,
    title: "4-Dimension Weighted Rubric",
    desc: "Every answer is calibrated across Technical Accuracy, Depth & Trade-offs, Clarity, and Role Alignment—backed by verbatim evidence quotes and missed concepts.",
  },
  {
    icon: MessageSquarePlus,
    title: "Adaptive Follow-Up Probes",
    desc: "Give a surface-level answer and the AI interviewer automatically drills into specific trade-offs, edge cases, or failure modes just like a senior panel.",
  },
  {
    icon: Activity,
    title: "Observability & Evals",
    desc: "Inspect live p50/p95 latency, token cost, and golden-dataset Recall@K, MRR, and rubric MAE benchmarks directly inside the Observability studio.",
  },
  {
    icon: ShieldCheck,
    title: "Production Guardrails",
    desc: "Strict server-only API boundaries, salted scrypt & HMAC session isolation, sliding-window rate limiting, and XML-delimited prompt-injection defenses.",
  },
];

const steps = [
  {
    icon: FileText,
    title: "Ground with your Resume & JD",
    desc: "Upload a PDF resume or attach engineering docs in your Knowledge Base so questions target your real projects and stack.",
  },
  {
    icon: BrainCircuit,
    title: "Answer Live with AI Probes",
    desc: "Speak or edit your response, watch real-time SSE evaluation stages, and tackle adaptive follow-up questions.",
  },
  {
    icon: BookOpen,
    title: "Review Rubric & Export Report",
    desc: "Inspect evidence quotes, RAG citations, and competency bars—then export a Markdown scorecard for review.",
  },
];

const architectureChips = [
  "Next.js 14 + TypeScript",
  "Neon pgvector + HNSW",
  "Reciprocal Rank Fusion",
  "SSE Streaming + Evals",
];

export default function Home() {
  return (
    <div className="relative min-h-screen overflow-x-hidden bg-slate-50 text-slate-900">
      {/* Ambient gradient glows */}
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="animate-blob absolute -top-32 -left-24 h-[420px] w-[420px] rounded-full bg-brand-400/25 blur-3xl" />
        <div className="animate-blob absolute top-10 right-0 h-[420px] w-[420px] rounded-full bg-fuchsia-300/25 blur-3xl [animation-delay:3s]" />
      </div>

      {/* Navbar */}
      <header className="sticky top-0 z-50 border-b border-slate-200/70 bg-white/80 backdrop-blur-xl">
        <nav className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-3.5">
          <Link href="/" className="shrink-0">
            <Image src="/logo.svg" width={158} height={36} alt="MockTech" priority />
          </Link>

          <div className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex">
            <Link href="#features" className="transition-colors hover:text-brand-600">
              Capabilities
            </Link>
            <Link href="#how" className="transition-colors hover:text-brand-600">
              Workflow
            </Link>
            <Link href="/dashboard" className="transition-colors hover:text-brand-600">
              Dashboard
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/sign-in"
              className="hidden rounded-xl px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 sm:inline-flex"
            >
              Sign in
            </Link>
            <Link
              href="/dashboard"
              className="gradient-brand group inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-brand transition-all duration-200 hover:-translate-y-0.5 hover:brightness-110"
            >
              Open Studio
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </nav>
      </header>

      {/* Hero + Live Product Preview */}
      <section className="relative pb-20 pt-14 lg:pt-20">
        <div className="bg-grid absolute inset-0 -z-10" />
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-6 lg:grid-cols-12">
          {/* Left copy */}
          <div className="lg:col-span-6">
            <div className="animate-fade-up inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white/90 px-3.5 py-1.5 text-xs font-semibold text-brand-700 shadow-sm">
              <Sparkles className="h-3.5 w-3.5" />
              Hybrid-RAG AI Interview Studio
            </div>

            <h1 className="animate-fade-up delay-100 mt-5 text-4xl font-extrabold leading-[1.08] tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
              Master Technical Interviews{" "}
              <span className="gradient-text">Grounded in Your Resume</span>
            </h1>

            <p className="animate-fade-up delay-200 mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Upload your resume and job description, answer out loud with
              AI voice transcription, face adaptive follow-up probes, and get
              calibrated rubric scorecards backed by real citations.
            </p>

            <div className="animate-fade-up delay-300 mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/dashboard"
                className="gradient-brand group inline-flex items-center justify-center gap-2 rounded-xl px-7 py-3.5 text-sm font-semibold text-white shadow-brand transition-all duration-200 hover:-translate-y-0.5 hover:shadow-brand-lg hover:brightness-110"
              >
                Launch Interview Studio
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link
                href="#features"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-7 py-3.5 text-sm font-semibold text-slate-700 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-300 hover:text-brand-600"
              >
                Explore Architecture
              </Link>
            </div>

            <div className="animate-fade-up delay-400 mt-8 flex flex-wrap gap-2">
              {architectureChips.map((chip) => (
                <span
                  key={chip}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-white/80 px-3 py-1.5 text-xs font-medium text-slate-600"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-brand-600" />
                  {chip}
                </span>
              ))}
            </div>
          </div>

          {/* Right interactive-looking product preview */}
          <div className="animate-fade-up delay-200 lg:col-span-6">
            <div className="relative rounded-3xl border border-slate-200/80 bg-white p-5 shadow-2xl shadow-brand-500/10 sm:p-6">
              {/* Top window chrome */}
              <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                  <span className="ml-2 text-xs font-semibold text-slate-500">
                    MockTech Live Evaluation
                  </span>
                </div>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                  RAG Grounded · 6 chunks
                </span>
              </div>

              {/* Grounded Question preview */}
              <div className="mt-4 rounded-2xl border border-slate-100 bg-slate-50/80 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-brand-100 px-2.5 py-0.5 text-[11px] font-semibold text-brand-700">
                    Q2 · System Design
                  </span>
                  <span className="text-[11px] font-medium text-slate-500">
                    Grounded in: Resume · Caching Architecture
                  </span>
                </div>
                <p className="mt-2 text-sm font-semibold text-slate-900">
                  &ldquo;Your resume mentions Redis caching—how would you
                  prevent a cache stampede under burst read traffic?&rdquo;
                </p>
              </div>

              {/* Rubric Scorecard preview */}
              <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {[
                  { label: "Accuracy", score: "9/10" },
                  { label: "Depth", score: "8/10" },
                  { label: "Clarity", score: "9/10" },
                  { label: "Role Fit", score: "9/10" },
                ].map((metric) => (
                  <div
                    key={metric.label}
                    className="rounded-xl border border-slate-100 bg-white p-2.5 text-center shadow-sm"
                  >
                    <span className="text-[11px] font-medium text-slate-500">
                      {metric.label}
                    </span>
                    <p className="mt-0.5 text-base font-extrabold text-brand-700">
                      {metric.score}
                    </p>
                  </div>
                ))}
              </div>

              {/* Adaptive Follow-up + Citation preview */}
              <div className="mt-4 rounded-2xl border border-brand-200/80 bg-brand-50/60 p-4">
                <div className="flex items-center justify-between text-xs font-bold text-brand-700">
                  <span className="flex items-center gap-1.5">
                    <MessageSquarePlus className="h-4 w-4" />
                    Adaptive Follow-Up Probe
                  </span>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                    hybrid · RRF 0.0328
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                  &ldquo;Compare request coalescing (singleflight) vs
                  probabilistic early refresh if Redis latency spikes.&rdquo;
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities Grid */}
      <section id="features" className="border-t border-slate-200/70 bg-white py-20">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-wider text-brand-600">
              Engineering Capabilities
            </span>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Built like a real production AI system
            </h2>
            <p className="mt-3 text-slate-500">
              No generic static prompts—every session combines hybrid retrieval,
              calibrated rubrics, and measurable observability.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {capabilities.map((cap) => (
              <div
                key={cap.title}
                className="card-hover glow-ring rounded-2xl border border-slate-200/80 bg-slate-50/50 p-6"
              >
                <div className="gradient-brand flex h-11 w-11 items-center justify-center rounded-xl text-white shadow-brand">
                  <cap.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-lg font-bold text-slate-900">
                  {cap.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {cap.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Workflow */}
      <section id="how" className="py-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="text-center">
            <span className="text-xs font-bold uppercase tracking-wider text-brand-600">
              How it works
            </span>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              From resume upload to calibrated scorecard
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
            {steps.map((step, i) => (
              <div
                key={step.title}
                className="card-hover rounded-2xl border border-slate-200/80 bg-white p-7 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                    <step.icon className="h-6 w-6" />
                  </div>
                  <span className="text-sm font-extrabold text-brand-400">
                    0{i + 1}
                  </span>
                </div>
                <h3 className="mt-5 text-lg font-bold text-slate-900">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="pb-20">
        <div className="mx-auto max-w-5xl px-6">
          <div className="gradient-brand animate-gradient relative overflow-hidden rounded-3xl px-8 py-14 text-center shadow-brand-lg">
            <div className="pointer-events-none absolute -top-16 -right-16 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-16 -left-16 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
            <h2 className="text-3xl font-extrabold text-white sm:text-4xl">
              Ready for your next technical panel?
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-white/85 sm:text-base">
              Upload your resume, test your architecture depth against adaptive
              follow-up probes, and track your progress.
            </p>
            <Link
              href="/dashboard"
              className="group mt-7 inline-flex items-center gap-2 rounded-xl bg-white px-8 py-3.5 text-sm font-bold text-brand-700 shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl"
            >
              Start Practicing Now
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200/80 bg-white py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 sm:flex-row">
          <Image src="/logo.svg" width={132} height={30} alt="MockTech" />
          <p className="text-xs text-slate-500">
            © {new Date().getFullYear()} MockTech · Grounded Hybrid-RAG AI
            Interview Coach
          </p>
        </div>
      </footer>
    </div>
  );
}
