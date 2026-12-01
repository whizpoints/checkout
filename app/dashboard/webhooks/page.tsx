"use client";

import { useEffect, useState } from "react";
import DashboardShell from "@/components/DashboardShell";
import {
  Webhook,
  CheckCircle2,
  AlertCircle,
  Clock,
  ShieldCheck,
  Loader2,
  ExternalLink,
  Copy,
  Check,
  Globe,
  ArrowRight,
  Play,
  X,
  Code,
  Zap,
} from "lucide-react";
import Link from "next/link";

export default function WebhookLogsPage() {
  const [user, setUser] = useState<any>(null);
  const [apps, setApps] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedUrlId, setCopiedUrlId] = useState<string | null>(null);

  // Simulator Modal State
  const [simulatorOpen, setSimulatorOpen] = useState(false);
  const [simAppId, setSimAppId] = useState("");
  const [simEvent, setSimEvent] = useState("checkout.session.completed");
  const [simCustomUrl, setSimCustomUrl] = useState("");
  const [isSimulating, setIsSimulating] = useState(false);
  const [simResult, setSimResult] = useState<any | null>(null);
  const [simError, setSimError] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
      try {
        const [meRes, logsRes, appsRes] = await Promise.all([
          fetch("/api/auth/me"),
          fetch("/api/webhooks"),
          fetch("/api/apps"),
        ]);

        if (meRes.ok) {
          const meData = await meRes.json();
          setUser(meData.user);
        } else {
          window.location.href = "/login";
          return;
        }

        if (logsRes.ok) {
          const logsData = await logsRes.json();
          setLogs(logsData.webhookLogs || []);
        }

        if (appsRes.ok) {
          const appsData = await appsRes.json();
          const appList = appsData.apps || [];
          setApps(appList);
          if (appList.length > 0) {
            setSimAppId(appList[0].id);
            setSimCustomUrl(appList[0].webhook_url || "");
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  const handleAppChange = (id: string) => {
    setSimAppId(id);
    const found = apps.find((a) => a.id === id);
    if (found && found.webhook_url) {
      setSimCustomUrl(found.webhook_url);
    }
  };

  const runWebhookTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!simAppId) return;

    setIsSimulating(true);
    setSimError(null);
    setSimResult(null);

    try {
      const res = await fetch("/api/webhooks/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          appId: simAppId,
          event: simEvent,
          customUrl: simCustomUrl.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Webhook dispatch failed");
      }

      setSimResult(data);

      // Refresh logs list
      const r = await fetch("/api/webhooks");
      if (r.ok) {
        const logsData = await r.json();
        setLogs(logsData.webhookLogs || []);
      }
    } catch (err: any) {
      setSimError(err.message || "Failed to trigger test webhook.");
    } finally {
      setIsSimulating(false);
    }
  };

  const copyUrl = (url: string, id: string) => {
    navigator.clipboard.writeText(url);
    setCopiedUrlId(id);
    setTimeout(() => setCopiedUrlId(null), 2000);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-7 w-7 text-slate-800 animate-spin" />
          <p className="text-xs font-semibold text-slate-500">Loading webhook event logs...</p>
        </div>
      </div>
    );
  }

  return (
    <DashboardShell
      user={user}
      title="Signed Webhook Logs"
      subtitle="Audit trail of HTTP POST events sent to your configured endpoints"
      actions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSimulatorOpen(true);
              setSimResult(null);
              setSimError(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white shadow-2xs hover:bg-slate-800 transition"
          >
            <Play className="h-3.5 w-3.5 text-emerald-400 fill-emerald-400" />
            <span>Send Test Event</span>
          </button>

          <Link
            href="/docs#webhooks"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition shadow-2xs"
          >
            <span className="hidden sm:inline">Verification Guide</span>
            <span className="sm:hidden">Docs</span>
            <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
          </Link>
        </div>
      }
    >
      <div className="space-y-4 sm:space-y-6">
        {/* Security Banner */}
        <div className="rounded-xl border border-blue-200/80 bg-white p-4 sm:p-5 shadow-2xs flex flex-col sm:flex-row items-start gap-4">
          <div className="h-10 w-10 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center shrink-0 border border-blue-100">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div className="text-xs text-slate-700 space-y-1.5 flex-1">
            <p className="font-bold text-slate-950 text-sm">
              Cryptographic HMAC-SHA256 Delivery Guarantee
            </p>
            <p className="leading-relaxed text-slate-600">
              Every webhook sent by Whizpoint Checkout includes the header{" "}
              <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200 text-blue-900 font-bold">
                X-Whizpoint-Signature
              </code>
              . Verify this header using your app&apos;s Webhook Secret to guarantee origin authenticity.
            </p>
          </div>
        </div>

        {/* Logs Container */}
        <div className="rounded-xl border border-slate-200/90 bg-white shadow-2xs overflow-hidden">
          <div className="px-4 sm:px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-sm sm:text-base font-extrabold text-slate-950">
              Event Dispatch History
            </h2>
            <span className="text-xs font-semibold text-slate-500">
              {logs.length} events logged
            </span>
          </div>

          {logs.length === 0 ? (
            <div className="p-8 sm:p-12 text-center">
              <Webhook className="h-10 w-10 text-slate-300 mx-auto" />
              <h3 className="mt-4 text-sm font-bold text-slate-950">No webhook events logged yet</h3>
              <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
                When a payment completes or fails, an HTTP POST request is sent to your configured webhook URL and logged here.
              </p>
              <button
                type="button"
                onClick={() => setSimulatorOpen(true)}
                className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition"
              >
                <Play className="h-3 w-3 text-emerald-400" />
                <span>Trigger Test Webhook</span>
              </button>
            </div>
          ) : (
            <>
              {/* Desktop Table View */}
              <div className="hidden lg:block overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50/80 border-b border-slate-100 text-slate-500 font-bold uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="px-6 py-3.5">Status</th>
                      <th className="px-6 py-3.5">Application</th>
                      <th className="px-6 py-3.5">Destination URL</th>
                      <th className="px-6 py-3.5">Session ID</th>
                      <th className="px-6 py-3.5">Response Preview</th>
                      <th className="px-6 py-3.5 text-right">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                    {logs.map((log) => {
                      const isSuccess = log.status_code >= 200 && log.status_code < 300;
                      return (
                        <tr key={log.id} className="hover:bg-slate-50/70 transition">
                          <td className="px-6 py-4">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                                isSuccess
                                  ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20"
                                  : "bg-rose-50 text-rose-700 ring-1 ring-rose-600/20"
                              }`}
                            >
                              {isSuccess ? (
                                <CheckCircle2 className="h-3 w-3" />
                              ) : (
                                <AlertCircle className="h-3 w-3" />
                              )}
                              <span>HTTP {log.status_code || "ERR"}</span>
                            </span>
                          </td>
                          <td className="px-6 py-4 font-semibold text-slate-950">{log.app_name}</td>
                          <td className="px-6 py-4 font-mono text-[11px] text-slate-700 max-w-xs truncate">
                            {log.target_url}
                          </td>
                          <td className="px-6 py-4 font-mono text-[11px] text-slate-600">
                            {log.session_id}
                          </td>
                          <td className="px-6 py-4 font-mono text-[11px] text-slate-500 max-w-xs truncate">
                            {log.response_body || "—"}
                          </td>
                          <td className="px-6 py-4 font-mono text-slate-500 text-[11px] text-right">
                            {new Date(log.created_at).toLocaleString()}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card Feed View */}
              <div className="lg:hidden divide-y divide-slate-100">
                {logs.map((log) => {
                  const isSuccess = log.status_code >= 200 && log.status_code < 300;
                  return (
                    <div key={log.id} className="p-4 space-y-2.5 hover:bg-slate-50/50 transition">
                      <div className="flex items-center justify-between">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                            isSuccess
                              ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20"
                              : "bg-rose-50 text-rose-700 ring-1 ring-rose-600/20"
                          }`}
                        >
                          {isSuccess ? (
                            <CheckCircle2 className="h-3 w-3" />
                          ) : (
                            <AlertCircle className="h-3 w-3" />
                          )}
                          <span>HTTP {log.status_code || "ERR"}</span>
                        </span>

                        <span className="text-xs font-bold text-slate-950">
                          {log.app_name}
                        </span>
                      </div>

                      <div className="rounded-lg bg-slate-50 p-2.5 border border-slate-100 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 overflow-hidden">
                          <Globe className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                          <span className="font-mono text-[11px] text-slate-700 truncate">
                            {log.target_url}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => copyUrl(log.target_url, log.id)}
                          className="p-1 text-slate-400 hover:text-slate-600 transition shrink-0"
                          title="Copy destination URL"
                        >
                          {copiedUrlId === log.id ? (
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>

                      <div className="flex items-center justify-between text-xs text-slate-500 font-mono">
                        <span className="truncate max-w-[180px]">
                          sess: {log.session_id}
                        </span>
                        <span className="text-[10px]">
                          {new Date(log.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>

                      {log.response_body && (
                        <div className="rounded-lg bg-slate-100/70 p-2 text-[10px] font-mono text-slate-600 break-all">
                          response: {log.response_body.substring(0, 100)}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>

      {/* WEBHOOK SIMULATOR MODAL */}
      {simulatorOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-xs p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-xl w-full shadow-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150 flex flex-col max-h-[90vh]">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-slate-100 text-slate-800 flex items-center justify-center">
                  <Zap className="h-4 w-4 text-emerald-600" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Webhook Event Simulator</h3>
                  <p className="text-[11px] text-slate-500">Test and inspect webhook delivery with live HMAC signature</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSimulatorOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-md"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 flex-1">
              {simError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700 flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{simError}</span>
                </div>
              )}

              <form onSubmit={runWebhookTest} className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-slate-700">Application Account</label>
                    <select
                      value={simAppId}
                      onChange={(e) => handleAppChange(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:border-slate-900"
                    >
                      {apps.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-slate-700">Event Type</label>
                    <select
                      value={simEvent}
                      onChange={(e) => setSimEvent(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:border-slate-900"
                    >
                      <option value="checkout.session.completed">checkout.session.completed</option>
                      <option value="checkout.session.failed">checkout.session.failed</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700">Destination Webhook URL</label>
                  <input
                    type="url"
                    required
                    placeholder="https://yoursite.com/api/webhooks/whizpoint"
                    value={simCustomUrl}
                    onChange={(e) => setSimCustomUrl(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-mono font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900"
                  />
                  <p className="text-[10px] text-slate-500">
                    You can test with your production endpoint or a test tool like webhook.site
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={isSimulating}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs py-2.5 transition disabled:opacity-60"
                >
                  {isSimulating ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Sending Signed HTTP POST...</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5 text-emerald-400 fill-emerald-400" />
                      <span>Dispatch Test Webhook</span>
                    </>
                  )}
                </button>
              </form>

              {/* SIMULATION RESULT DISPLAY */}
              {simResult && (
                <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <span className="text-xs font-bold text-slate-900">Execution Result</span>
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-extrabold ${
                          simResult.success
                            ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                            : "bg-rose-100 text-rose-800 border border-rose-200"
                        }`}
                      >
                        {simResult.success ? <CheckCircle2 className="h-3 w-3" /> : <AlertCircle className="h-3 w-3" />}
                        <span>HTTP {simResult.statusCode || "ERR"}</span>
                      </span>
                      <span className="text-[10px] font-mono text-slate-500 bg-white px-2 py-0.5 rounded border border-slate-200">
                        {simResult.responseTimeMs}ms
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-xs font-mono">
                    <div className="flex justify-between text-slate-500 text-[10px]">
                      <span>X-Whizpoint-Signature:</span>
                      <span className="truncate max-w-[280px] text-slate-800">{simResult.signature}</span>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-lg p-2.5 text-[10px] text-slate-700 max-h-32 overflow-y-auto">
                      <span className="text-slate-400 block font-sans font-bold text-[9px] uppercase pb-1">
                        Endpoint Response
                      </span>
                      <pre className="whitespace-pre-wrap">{simResult.responseBody || "(Empty response)"}</pre>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
