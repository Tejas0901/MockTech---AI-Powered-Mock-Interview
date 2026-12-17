"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  BrainCircuit,
  Database,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Mic,
  ShieldCheck,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const highlights = [
  {
    icon: Database,
    text: "Ground interviews in your resume PDF & job description via Hybrid RAG",
  },
  {
    icon: Mic,
    text: "Natural voice recording with Gemini multimodal transcription",
  },
  {
    icon: BrainCircuit,
    text: "4-dimension rubric calibration & adaptive follow-up probes",
  },
  {
    icon: ShieldCheck,
    text: "Private session-isolated workspace & Markdown scorecard exports",
  },
];

function sanitizeRedirect(target?: string): string {
  if (!target || !target.startsWith("/") || target.startsWith("//")) {
    return "/dashboard";
  }
  return target;
}

export default function AuthForm({
  mode,
  redirectTo,
}: {
  mode: "login" | "register";
  redirectTo?: string;
}) {
  const isRegister = mode === "register";
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const safeRedirect = sanitizeRedirect(redirectTo);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const endpoint = isRegister ? "/api/auth/register" : "/api/auth/login";
      const payload = isRegister
        ? { name: name.trim(), email: email.trim(), password }
        : { email: email.trim(), password };

      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };

      if (!response.ok) {
        setError(
          data.error ||
            (isRegister
              ? "Unable to create your account."
              : "Invalid email or password.")
        );
        return;
      }

      router.push(safeRedirect);
      router.refresh();
    } catch {
      setError("Network error while authenticating. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-12">
      {/* Left Brand Showcase */}
      <aside className="relative hidden overflow-hidden bg-slate-950 text-white lg:col-span-5 lg:flex lg:flex-col lg:justify-between lg:p-12 xl:col-span-6">
        <div className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-brand-600/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-0 h-96 w-96 rounded-full bg-accent-500/20 blur-3xl" />

        <div className="relative z-10 space-y-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-3.5 py-2 ring-1 ring-white/15 backdrop-blur transition hover:bg-white/15"
          >
            <Image
              src="/logo.svg"
              width={136}
              height={32}
              alt="MockTech logo"
              className="brightness-0 invert"
            />
          </Link>

          <div className="pt-4">
            <span className="inline-flex items-center rounded-full bg-brand-500/20 px-3 py-1 text-xs font-semibold text-brand-200 ring-1 ring-brand-400/30">
              AI Mock Interview Studio
            </span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              {isRegister
                ? "Create your private interview workspace"
                : "Welcome back to MockTech"}
            </h1>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-300">
              {isRegister
                ? "Practice system design, coding depth, and behavioral rounds calibrated to your real resume and target roles."
                : "Sign in to access your saved mock interviews, RAG knowledge base, and AI rubric scorecards."}
            </p>
          </div>
        </div>

        <ul className="relative z-10 space-y-3.5">
          {highlights.map((item) => (
            <li
              key={item.text}
              className="flex items-center gap-3.5 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-200 backdrop-blur"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-500/20 text-brand-300">
                <item.icon className="h-4 w-4" />
              </span>
              <span>{item.text}</span>
            </li>
          ))}
        </ul>
      </aside>

      {/* Right Form Panel */}
      <main className="relative flex min-h-screen items-center justify-center px-5 py-12 sm:px-8 lg:col-span-7 xl:col-span-6">
        <div className="w-full max-w-md">
          <div className="mb-8 text-center lg:hidden">
            <Link href="/" className="inline-block">
              <Image
                src="/logo.svg"
                width={150}
                height={36}
                alt="MockTech logo"
                className="mx-auto"
              />
            </Link>
          </div>

          <div className="rounded-3xl border border-slate-200/90 bg-white p-7 shadow-xl sm:p-9">
            <div className="mb-6">
              <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
                {isRegister ? "Create an account" : "Sign in"}
              </h2>
              <p className="mt-1.5 text-sm text-slate-500">
                {isRegister
                  ? "Start practicing with role-specific AI evaluations."
                  : "Enter your email and password to continue."}
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {isRegister && (
                <div>
                  <label
                    htmlFor="auth-name"
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600"
                  >
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="auth-name"
                      type="text"
                      required
                      minLength={2}
                      maxLength={80}
                      autoComplete="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Tejas Nigam"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 outline-none transition focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-500/20"
                    />
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="auth-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 outline-none transition focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-500/20"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="auth-password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={isRegister ? 8 : 1}
                    maxLength={128}
                    autoComplete={
                      isRegister ? "new-password" : "current-password"
                    }
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      isRegister
                        ? "At least 8 characters"
                        : "Enter your password"
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-11 text-sm text-slate-900 outline-none transition focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-500/20"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 transition hover:text-slate-700"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {isRegister && (
                  <p className="mt-1.5 text-xs text-slate-400">
                    Use at least 8 characters. Stored using salted scrypt hashing.
                  </p>
                )}
              </div>

              <Button
                type="submit"
                disabled={submitting}
                className="mt-2 h-11 w-full rounded-xl text-sm font-semibold shadow-sm"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {isRegister ? "Creating account..." : "Signing in..."}
                  </>
                ) : (
                  <>
                    {isRegister ? "Create Account" : "Sign In"}
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </Button>
            </form>

            <div className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-600">
              {isRegister ? (
                <>
                  Already have an account?{" "}
                  <Link
                    href={
                      redirectTo
                        ? `/sign-in?redirect=${encodeURIComponent(safeRedirect)}`
                        : "/sign-in"
                    }
                    className="font-semibold text-brand-600 hover:text-brand-700 hover:underline"
                  >
                    Sign in
                  </Link>
                </>
              ) : (
                <>
                  New to MockTech?{" "}
                  <Link
                    href={
                      redirectTo
                        ? `/sign-up?redirect=${encodeURIComponent(safeRedirect)}`
                        : "/sign-up"
                    }
                    className="font-semibold text-brand-600 hover:text-brand-700 hover:underline"
                  >
                    Create an account
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </main>
    </section>
  );
}
