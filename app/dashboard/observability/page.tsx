"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Activity,
  CheckCircle2,
  Coins,
  FlaskConical,
  Gauge,
  Globe,
  RefreshCw,
  Shield,
  ShieldCheck,
  Terminal,
  UserCheck,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  fetchAdminUsers,
  fetchObservability,
  updateAdminUser,
  type AdminUserItem,
  type LatestEvalReport,
  type ObservabilityTelemetrySummary,
  type PlatformStatsSummary,
  type UserRole,
} from "@/lib/api/interviews";

function ObservabilityPage() {
  const [scope, setScope] = useState<"personal" | "platform">("personal");
  const [userRole, setUserRole] = useState<UserRole>("user");
  const [telemetry, setTelemetry] =
    useState<ObservabilityTelemetrySummary | null>(null);
  const [platformStats, setPlatformStats] =
    useState<PlatformStatsSummary | null>(null);
  const [latestEval, setLatestEval] = useState<LatestEvalReport | null>(null);
  const [adminUsers, setAdminUsers] = useState<AdminUserItem[]>([]);
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchObservability(scope);
      setTelemetry(data.telemetry);
      setPlatformStats(data.platformStats);
      setLatestEval(data.latestEval);
      setUserRole(data.userRole);

      if (data.userRole === "admin") {
        try {
          const usersRes = await fetchAdminUsers();
          setAdminUsers(usersRes.users ?? []);
        } catch {
          // Non-fatal if user list is temporarily unavailable.
        }
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to load telemetry"
      );
    } finally {
      setLoading(false);
    }
  }, [scope]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleToggleRole = async (target: AdminUserItem) => {
    const nextRole: UserRole = target.role === "admin" ? "user" : "admin";
    setUpdatingUserId(target.id);
    try {
      const res = await updateAdminUser(target.id, { role: nextRole });
      setAdminUsers((prev) =>
        prev.map((u) => (u.id === target.id ? { ...u, ...res.user } : u))
      );
      toast.success(`Updated ${target.email} role to ${nextRole}`);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to update role"
      );
    } finally {
      setUpdatingUserId(null);
    }
  };

  const handleToggleActive = async (target: AdminUserItem) => {
    const nextActive = !target.isActive;
    setUpdatingUserId(target.id);
    try {
      const res = await updateAdminUser(target.id, { isActive: nextActive });
      setAdminUsers((prev) =>
        prev.map((u) => (u.id === target.id ? { ...u, ...res.user } : u))
      );
      toast.success(
        `${target.email} ${nextActive ? "reactivated" : "suspended"}`
      );
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to update status"
      );
    } finally {
      setUpdatingUserId(null);
    }
  };

  return (
    <div className="py-10">
      <div className="animate-fade-up flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-brand-200 bg-brand-50/80 px-3 py-1 text-xs font-medium text-brand-700">
            <Activity className="h-3.5 w-3.5" /> AI Telemetry & Evals
          </div>
          <h1 className="mt-2 text-4xl font-extrabold tracking-tight text-gray-900">
            System <span className="gradient-text">Observability</span>
          </h1>
          <p className="mt-1 max-w-2xl text-gray-500">
            Track live Gemini latency percentiles, token spend, RAG grounding
            metrics, and golden-benchmark evaluation scores.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {userRole === "admin" && (
            <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
              <button
                type="button"
                onClick={() => setScope("personal")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  scope === "personal"
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <UserCheck className="h-3.5 w-3.5" />
                My Telemetry
              </button>
              <button
                type="button"
                onClick={() => setScope("platform")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  scope === "platform"
                    ? "bg-brand-600 text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Globe className="h-3.5 w-3.5" />
                Platform-Wide (Admin)
              </button>
            </div>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={loadData}
            disabled={loading}
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
      </div>

      {loading && !telemetry ? (
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 animate-shimmer rounded-2xl" />
          ))}
        </div>
      ) : (
        <>
          {/* Admin Platform Overview Strip */}
          {userRole === "admin" && scope === "platform" && platformStats && (
            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="rounded-2xl border border-brand-200/70 bg-brand-50/40 p-4 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">
                  Registered Users
                </p>
                <p className="mt-1.5 text-2xl font-extrabold text-slate-900">
                  {platformStats.totalUsers}
                </p>
                <p className="text-xs text-slate-500">
                  {platformStats.activeUsers} active · {platformStats.adminUsers}{" "}
                  admin(s)
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Total Interviews
                </p>
                <p className="mt-1.5 text-2xl font-extrabold text-slate-900">
                  {platformStats.totalInterviews}
                </p>
                <p className="text-xs text-slate-500">
                  {platformStats.totalAnswers} answers evaluated
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Knowledge Docs
                </p>
                <p className="mt-1.5 text-2xl font-extrabold text-slate-900">
                  {platformStats.totalDocuments}
                </p>
                <p className="text-xs text-slate-500">
                  Global + user-indexed docs
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Telemetry Scope
                </p>
                <p className="mt-1.5 text-lg font-extrabold text-brand-700">
                  All Tenants
                </p>
                <p className="text-xs text-slate-500">
                  Aggregated platform metrics
                </p>
              </div>
            </div>
          )}

          {/* Live Telemetry Summary */}
          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs font-semibold text-gray-400">
                <span>AI CALLS</span>
                <Activity className="h-4 w-4 text-brand-600" />
              </div>
              <p className="mt-2 text-3xl font-extrabold text-gray-900">
                {telemetry?.totalCalls ?? 0}
              </p>
              <p className="mt-1 text-xs text-emerald-600">
                {telemetry?.successRate ?? 100}% success rate
              </p>
            </div>

            <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs font-semibold text-gray-400">
                <span>LATENCY (P50 / P95)</span>
                <Gauge className="h-4 w-4 text-brand-600" />
              </div>
              <p className="mt-2 text-3xl font-extrabold text-gray-900">
                {telemetry?.p50LatencyMs ?? 0}
                <span className="text-sm font-normal text-gray-400">ms</span>
              </p>
              <p className="mt-1 text-xs text-gray-500">
                p95: {telemetry?.p95LatencyMs ?? 0} ms
              </p>
            </div>

            <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs font-semibold text-gray-400">
                <span>TOTAL TOKENS</span>
                <Terminal className="h-4 w-4 text-brand-600" />
              </div>
              <p className="mt-2 text-3xl font-extrabold text-gray-900">
                {(telemetry?.totalTokens ?? 0).toLocaleString()}
              </p>
              <p className="mt-1 text-xs text-gray-500">
                Across last 200 requests
              </p>
            </div>

            <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs font-semibold text-gray-400">
                <span>EST. LLM SPEND</span>
                <Coins className="h-4 w-4 text-brand-600" />
              </div>
              <p className="mt-2 text-3xl font-extrabold text-gray-900">
                ${(telemetry?.totalCostUsd ?? 0).toFixed(4)}
              </p>
              <p className="mt-1 text-xs text-gray-500">
                Gemini Flash / Embeddings
              </p>
            </div>
          </div>

          {/* Eval Benchmarks */}
          <div className="mt-8 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900">
                <FlaskConical className="h-5 w-5 text-brand-600" /> Golden
                Benchmark Evaluations (<code>evals/</code>)
              </h2>
              {latestEval && (
                <span className="text-xs text-gray-400">
                  Last run: {new Date(latestEval.timestamp).toLocaleString()}
                </span>
              )}
            </div>

            {!latestEval ? (
              <div className="mt-4 rounded-xl border border-dashed border-gray-200 bg-secondary/40 p-6 text-sm text-gray-600">
                No live evaluation report saved yet. Run{" "}
                <code className="rounded bg-white px-2 py-0.5 text-xs font-semibold">
                  npm run eval
                </code>{" "}
                to benchmark Hybrid RAG Recall@K/MRR and Rubric Calibration.
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-brand-100 bg-brand-50/40 p-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-brand-700">
                    Hybrid RAG Retrieval ({latestEval.rag.totalCases} queries)
                  </h3>
                  <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-gray-500">Recall@3</span>
                      <p className="text-xl font-bold text-gray-900">
                        {Math.round(latestEval.rag.meanRecallAt3 * 100)}%
                      </p>
                    </div>
                    <div>
                      <span className="text-gray-500">MRR</span>
                      <p className="text-xl font-bold text-gray-900">
                        {latestEval.rag.meanMrr.toFixed(2)}
                      </p>
                    </div>
                    <div>
                      <span className="text-gray-500">Keyword Hit Rate</span>
                      <p className="text-xl font-bold text-gray-900">
                        {Math.round(latestEval.rag.meanKeywordRecall * 100)}%
                      </p>
                    </div>
                    <div>
                      <span className="text-gray-500">Avg Retrieval Latency</span>
                      <p className="text-xl font-bold text-gray-900">
                        {latestEval.rag.avgLatencyMs} ms
                      </p>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-emerald-100 bg-emerald-50/40 p-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                    Rubric Calibration & Safety ({latestEval.rubric.totalCases}{" "}
                    cases)
                  </h3>
                  <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-gray-500">Band Accuracy</span>
                      <p className="text-xl font-bold text-gray-900">
                        {latestEval.rubric.bandAccuracyPct}%
                      </p>
                    </div>
                    <div>
                      <span className="text-gray-500">Score MAE</span>
                      <p className="text-xl font-bold text-gray-900">
                        ±{latestEval.rubric.mae}
                      </p>
                    </div>
                    <div>
                      <span className="text-gray-500">Prompt Injection</span>
                      <p className="mt-1 flex items-center gap-1 font-bold text-emerald-700">
                        <ShieldCheck className="h-4 w-4" />
                        {latestEval.rubric.injectionBlocked
                          ? "Blocked"
                          : "Needs Tuning"}
                      </p>
                    </div>
                    <div>
                      <span className="text-gray-500">Avg Grading Latency</span>
                      <p className="text-xl font-bold text-gray-900">
                        {latestEval.rubric.avgLatencyMs} ms
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Operation Breakdown & Recent Trace Logs */}
          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm lg:col-span-5">
              <h2 className="text-lg font-bold text-gray-900">
                By AI Operation
              </h2>
              {!telemetry || telemetry.byOperation.length === 0 ? (
                <p className="mt-4 text-xs text-gray-500">
                  No AI requests recorded for your account yet.
                </p>
              ) : (
                <div className="mt-4 space-y-2.5">
                  {telemetry.byOperation.map((op) => (
                    <div
                      key={op.operation}
                      className="flex items-center justify-between rounded-xl border border-gray-100 p-3 text-xs"
                    >
                      <div>
                        <p className="font-mono font-semibold text-gray-900">
                          {op.operation}
                        </p>
                        <p className="text-gray-400">
                          {op.count} call(s) · {op.tokens.toLocaleString()}{" "}
                          tokens
                        </p>
                      </div>
                      <span className="rounded-full bg-brand-50 px-2.5 py-1 font-semibold text-brand-700">
                        {op.avgLatencyMs} ms avg
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm lg:col-span-7">
              <h2 className="text-lg font-bold text-gray-900">
                Recent AI Trace Logs
              </h2>
              {!telemetry || telemetry.recentLogs.length === 0 ? (
                <p className="mt-4 text-xs text-gray-500">
                  Create an interview, upload a resume, or submit an answer to
                  see live traces here.
                </p>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-gray-100 text-gray-400">
                        <th className="pb-2 font-semibold">Operation</th>
                        <th className="pb-2 font-semibold">Model</th>
                        <th className="pb-2 font-semibold">Latency</th>
                        <th className="pb-2 font-semibold">Tokens</th>
                        <th className="pb-2 font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {telemetry.recentLogs.map((log) => (
                        <tr key={log.id}>
                          <td className="py-2.5 font-mono text-gray-800">
                            {log.operation}
                          </td>
                          <td className="py-2.5 text-gray-500">{log.model}</td>
                          <td className="py-2.5 text-gray-700">
                            {log.latencyMs} ms
                          </td>
                          <td className="py-2.5 text-gray-500">
                            {log.totalTokens ?? "—"}
                          </td>
                          <td className="py-2.5">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                log.status === "success"
                                  ? "bg-emerald-100 text-emerald-700"
                                  : "bg-red-100 text-red-700"
                              }`}
                            >
                              {log.status === "success" && (
                                <CheckCircle2 className="h-3 w-3" />
                              )}
                              {log.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* Admin User & Role Management */}
          {userRole === "admin" && (
            <div className="mt-8 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                    <Users className="h-5 w-5 text-brand-600" />
                    User & Role Management (RBAC)
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Manage user roles and account access across your deployment.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
                  <Shield className="h-3.5 w-3.5" /> Admin Controls
                </span>
              </div>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-400">
                      <th className="pb-2.5 font-semibold">User</th>
                      <th className="pb-2.5 font-semibold">Role</th>
                      <th className="pb-2.5 font-semibold">Status</th>
                      <th className="pb-2.5 font-semibold">Interviews</th>
                      <th className="pb-2.5 text-right font-semibold">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {adminUsers.map((u) => (
                      <tr key={u.id}>
                        <td className="py-3 pr-3">
                          <p className="font-semibold text-slate-900">
                            {u.name}
                          </p>
                          <p className="text-slate-500">{u.email}</p>
                        </td>
                        <td className="py-3 pr-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase ${
                              u.role === "admin"
                                ? "bg-brand-100 text-brand-700"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {u.role}
                          </span>
                        </td>
                        <td className="py-3 pr-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              u.isActive
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-rose-100 text-rose-700"
                            }`}
                          >
                            {u.isActive ? "Active" : "Suspended"}
                          </span>
                        </td>
                        <td className="py-3 pr-3 font-medium tabular-nums text-slate-700">
                          {u.interviewCount}
                        </td>
                        <td className="py-3 text-right">
                          <div className="inline-flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={updatingUserId === u.id}
                              onClick={() => handleToggleRole(u)}
                              className="h-7 px-2.5 text-[11px]"
                            >
                              {u.role === "admin"
                                ? "Make User"
                                : "Make Admin"}
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={updatingUserId === u.id}
                              onClick={() => handleToggleActive(u)}
                              className="h-7 px-2.5 text-[11px]"
                            >
                              {u.isActive ? "Suspend" : "Activate"}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default ObservabilityPage;
