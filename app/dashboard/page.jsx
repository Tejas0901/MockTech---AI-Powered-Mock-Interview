import React from "react";
import Link from "next/link";
import { Activity, Database, Sparkles } from "lucide-react";
import AddNewInterview from "./_components/AddNewInterview";
import InterviewList from "./_components/InterviewList";
import WelcomePanel from "./_components/WelcomePanel";

function Dashboard() {
  return (
    <div className="py-8 md:py-10">
      <div className="animate-fade-up flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="flex flex-col gap-1.5">
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-brand-200 bg-white px-3 py-1 text-xs font-semibold text-brand-700 shadow-sm">
            <Sparkles className="h-3.5 w-3.5" />
            AI Mock Interview Studio
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Dashboard
          </h1>
          <p className="text-sm text-slate-500 sm:text-base">
            Create, practice, and review RAG-grounded AI mock interviews.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/dashboard/knowledge"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm transition-all hover:border-brand-300 hover:text-brand-700"
          >
            <Database className="h-4 w-4 text-brand-600" />
            Knowledge Base
          </Link>
          <Link
            href="/dashboard/observability"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm transition-all hover:border-brand-300 hover:text-brand-700"
          >
            <Activity className="h-4 w-4 text-brand-600" />
            Telemetry & Evals
          </Link>
        </div>
      </div>

      <div className="animate-fade-up delay-100 my-7 grid grid-cols-1 items-stretch gap-6 md:grid-cols-3">
        <AddNewInterview />
        <div className="md:col-span-2">
          <WelcomePanel />
        </div>
      </div>

      {/* Previous Interview List */}
      <InterviewList />
    </div>
  );
}

export default Dashboard;
