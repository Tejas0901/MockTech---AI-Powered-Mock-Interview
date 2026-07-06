import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BrainCircuit,
  Mic,
  LineChart,
  Sparkles,
  Video,
  BadgeCheck,
  Star,
} from "lucide-react";

const steps = [
  {
    icon: BrainCircuit,
    title: "Describe the role",
    desc: "Tell us the job position, tech stack, and your years of experience. Our AI instantly crafts a tailored question set.",
  },
  {
    icon: Video,
    title: "Take the mock interview",
    desc: "Answer real, role-specific questions out loud with your webcam and mic — just like the real thing.",
  },
  {
    icon: LineChart,
    title: "Get instant feedback",
    desc: "Receive a rating and actionable improvement notes for every answer, so you know exactly what to fix.",
  },
];

const features = [
  {
    icon: Sparkles,
    title: "AI-generated questions",
    desc: "Tailored to your exact role and seniority — never generic.",
  },
  {
    icon: Mic,
    title: "Speech-to-text answers",
    desc: "Speak naturally; we transcribe and evaluate your responses.",
  },
  {
    icon: BadgeCheck,
    title: "Actionable ratings",
    desc: "Per-question scores with clear areas of improvement.",
  },
];

const stats = [
  { value: "2×", label: "Higher offer rate" },
  { value: "10k+", label: "Mock interviews" },
  { value: "50+", label: "Roles covered" },
  { value: "4.9/5", label: "User rating" },
];

export default function Home() {
  return (
    <div className="relative min-h-screen overflow-x-hidden bg-white">
      {/* Ambient gradient blobs */}
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="animate-blob absolute -top-24 -left-24 h-96 w-96 rounded-full bg-brand-400/30 blur-3xl" />
        <div className="animate-blob absolute top-10 right-0 h-96 w-96 rounded-full bg-fuchsia-300/30 blur-3xl [animation-delay:3s]" />
        <div className="animate-blob absolute top-[520px] left-1/3 h-80 w-80 rounded-full bg-violet-300/20 blur-3xl [animation-delay:6s]" />
      </div>

      {/* ================= Nav ================= */}
      <header className="sticky top-0 z-50 border-b border-white/50 bg-white/70 backdrop-blur-xl">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Image src="/logo.svg" width={170} height={40} alt="MockTech" priority />
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="hidden rounded-lg px-4 py-2 text-sm font-medium text-gray-600 transition-colors hover:text-brand-600 sm:block"
            >
              Dashboard
            </Link>
            <Link
              href="/dashboard"
              className="gradient-brand group inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold text-white shadow-brand transition-all duration-200 hover:-translate-y-0.5 hover:brightness-110"
            >
              Get Started
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </nav>
      </header>

      {/* ================= Hero ================= */}
      <section className="relative">
        <div className="bg-grid absolute inset-0 -z-10" />
        <div className="mx-auto max-w-4xl px-6 pt-20 pb-24 text-center lg:pt-28">
          <div className="animate-fade-up inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50/80 px-4 py-1.5 text-sm font-medium text-brand-700 backdrop-blur">
            <Sparkles className="h-4 w-4" />
            Powered by AI · Land your dream job faster
          </div>

          <h1 className="animate-fade-up delay-100 mt-7 text-4xl font-extrabold leading-[1.1] tracking-tight text-gray-900 sm:text-6xl lg:text-7xl">
            Your Personal
            <br />
            <span className="gradient-text">AI Interview Coach</span>
          </h1>

          <p className="animate-fade-up delay-200 mx-auto mt-6 max-w-2xl text-lg text-gray-500 sm:text-xl">
            Double your chances of landing that job offer with realistic,
            role-specific mock interviews and instant AI-powered feedback.
          </p>

          <div className="animate-fade-up delay-300 mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link
              href="/dashboard"
              className="gradient-brand group inline-flex w-full items-center justify-center gap-2 rounded-xl px-8 py-4 text-base font-semibold text-white shadow-brand transition-all duration-200 hover:-translate-y-0.5 hover:shadow-brand-lg hover:brightness-110 sm:w-auto"
            >
              Start Practicing Free
              <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
            </Link>
            <Link
              href="#how"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white/70 px-8 py-4 text-base font-semibold text-gray-700 backdrop-blur transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-300 hover:text-brand-600 sm:w-auto"
            >
              See how it works
            </Link>
          </div>

          {/* Stats */}
          <div className="animate-fade-up delay-500 mx-auto mt-16 grid max-w-3xl grid-cols-2 gap-4 sm:grid-cols-4">
            {stats.map((s) => (
              <div
                key={s.label}
                className="glass-card rounded-2xl px-4 py-5"
              >
                <div className="gradient-text text-3xl font-extrabold">
                  {s.value}
                </div>
                <div className="mt-1 text-xs font-medium text-gray-500">
                  {s.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================= How it works ================= */}
      <section id="how" className="relative py-24">
        <div className="mx-auto max-w-6xl px-6">
          <div className="text-center">
            <span className="text-sm font-semibold uppercase tracking-wider text-brand-600">
              How it works
            </span>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
              Ace your interview in 3 simple steps
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-gray-500">
              From zero to interview-ready in minutes. No setup, no fluff.
            </p>
          </div>

          <div className="mt-16 grid grid-cols-1 gap-6 md:grid-cols-3">
            {steps.map((step, i) => (
              <div
                key={step.title}
                className="glow-ring card-hover group relative rounded-2xl border border-gray-100 bg-white p-8"
              >
                <div className="gradient-brand flex h-14 w-14 items-center justify-center rounded-xl text-white shadow-brand transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3">
                  <step.icon className="h-7 w-7" />
                </div>
                <div className="mt-6 flex items-center gap-2">
                  <span className="text-sm font-bold text-brand-500">
                    0{i + 1}
                  </span>
                  <span className="h-px flex-1 bg-gradient-to-r from-brand-200 to-transparent" />
                </div>
                <h3 className="mt-3 text-xl font-bold text-gray-900">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-500">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================= Features ================= */}
      <section className="relative py-12">
        <div className="mx-auto max-w-6xl px-6">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {features.map((f) => (
              <div
                key={f.title}
                className="card-hover flex items-start gap-4 rounded-2xl border border-gray-100 bg-gradient-to-br from-white to-brand-50/40 p-6"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-600">
                  <f.icon className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">{f.title}</h3>
                  <p className="mt-1 text-sm text-gray-500">{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================= CTA ================= */}
      <section className="relative py-24">
        <div className="mx-auto max-w-5xl px-6">
          <div className="gradient-brand animate-gradient relative overflow-hidden rounded-3xl px-8 py-16 text-center shadow-brand-lg">
            <div className="pointer-events-none absolute -top-16 -right-16 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-16 -left-16 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
            <div className="mb-4 flex justify-center gap-1">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="h-5 w-5 fill-yellow-300 text-yellow-300" />
              ))}
            </div>
            <h2 className="text-3xl font-bold text-white sm:text-4xl">
              Ready to land your dream job?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-white/80">
              Join thousands of candidates practicing smarter with MockTech.
              It&apos;s free to get started.
            </p>
            <Link
              href="/dashboard"
              className="group mt-8 inline-flex items-center gap-2 rounded-xl bg-white px-8 py-4 text-base font-semibold text-brand-700 shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl"
            >
              Get Started Today
              <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </div>
      </section>

      {/* ================= Footer ================= */}
      <footer className="border-t border-gray-100 py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 sm:flex-row">
          <Image src="/logo.svg" width={140} height={32} alt="MockTech" />
          <p className="text-sm text-gray-400">
            © {new Date().getFullYear()} MockTech. Your Personal AI Interview Coach.
          </p>
        </div>
      </footer>
    </div>
  );
}
