"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import DashboardShell from "@/components/DashboardShell";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Loader2,
  Phone,
  RefreshCw,
  ReceiptText,
  Search,
  ShieldCheck,
  User,
  X,
  XCircle,
} from "lucide-react";

function formatDate(value: string | null | undefined) {
  if (!value) return "—";
  const raw = String(value);
  const normalized = raw.includes("T") ? raw : `${raw.replace(" ", "T")}Z`;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return raw;
  return date.toLocaleString();
}

function timeAgo(value: string | null | undefined) {
  if (!value) return "";
  const raw = String(value);
  const normalized = raw.includes("T") ? raw : `${raw.replace(" ", "T")}Z`;
  const ms = Date.parse(normalized);
  if (Number.isNaN(ms)) return "";
  const mins = Math.max(0, Math.floor((Date.now() - ms) / 60000));
  if (mins < 1) return "just now";
  if (mins === 1) return "1 min ago";
  if (mins < 60) return `${mins} mins ago`;
  const hours = Math.floor(mins / 60);
  return hours === 1 ? "1 hour ago" : `${hours} hours ago`;
}

export default function ApprovalsPage() {
  const [user, setUser] = useState<any>(null);
  const [apps, setApps] = useState<any[]>([]);
  const [approvals, setApprovals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [appFilter, setAppFilter] = useState("");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<any | null>(null);
  const [rejectNote, setRejectNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  const loadApprovals = useCallback(
    async (showSpinner = false) => {
      if (showSpinner) setRefreshing(true);
      try {
        const [meRes, appsRes, approvalsRes] = await Promise.all([
          fetch("/api/auth/me", { cache: "no-store" }),
          fetch("/api/apps", { cache: "no-store" }),
          fetch("/api/approvals", { cache: "no-store" }),
        ]);

        if (!meRes.ok) {
          window.location.href = "/login";
          return;
        }

        const meData = await meRes.json();
        setUser(meData.user);

        if (appsRes.ok) {
          const appsData = await appsRes.json();
          setApps(appsData.apps || []);
        }

        if (approvalsRes.ok) {
          const approvalsData = await approvalsRes.json();
          setApprovals(approvalsData.approvals || []);
          setError(null);
        } else {
          const data = await approvalsRes.json().catch(() => ({}));
          setError(data.error || "Unable to load pending approvals.");
        }
      } catch (err) {
        setError("Unable to load pending approvals. Check your connection and retry.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    []
  );

  useEffect(() => {
    loadApprovals();
    const interval = setInterval(() => loadApprovals(false), 30000);
    return () => clearInterval(interval);
  }, [loadApprovals]);

  const filtered = useMemo(() => {
    return approvals.filter((item) => {
      if (appFilter && item.app_id !== appFilter) return false;
      if (!search) return true;
      const q = search.toLowerCase();
      return (
        String(item.id).toLowerCase().includes(q) ||
        String(item.mpesa_receipt_number || "").toLowerCase().includes(q) ||
        String(item.customer_name || "").toLowerCase().includes(q) ||
        String(item.customer_phone || "").toLowerCase().includes(q) ||
        String(item.customer_email || "").toLowerCase().includes(q)
      );
    });
  }, [approvals, appFilter, search]);

  const review = async (id: string, action: "approve" | "reject", note?: string) => {
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(`/api/approvals/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, note }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to review this payment.");
      }
      setApprovals((prev) => prev.filter((item) => item.id !== id));
      setRejectTarget(null);
      setRejectNote("");
    } catch (err: any) {
      setError(err.message || "Unable to review this payment.");
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 text-paypal-blue animate-spin" />
          <p className="text-xs font-semibold text-slate-500">Loading pending approvals...</p>
        </div>
      </div>
    );
  }

  return (
    <DashboardShell
      user={user}
      title="Pending M-Pesa Approvals"
      subtitle="Verify manually submitted Till / Paybill confirmation codes against your M-Pesa statement"
    >
      <div className="space-y-4 sm:space-y-6">
        <div className="rounded-md border border-amber-200 bg-amber-50/80 p-4">
          <div className="flex items-start gap-3">
            <div className="h-9 w-9 rounded-md bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div className="text-xs text-amber-950 leading-relaxed">
              <p className="font-bold text-sm">Manual verification is the final authority for direct Till payments.</p>
              <p className="mt-0.5">
                Check each confirmation code against your M-Pesa statement or SMS before approving. Approving
                dispatches the customer receipt and the signed merchant webhook immediately. Typical review time is
                about 15 minutes.
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-md border border-slate-200 bg-white p-3.5 sm:p-4 shadow-2xs space-y-3">
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-2.5" />
              <input
                type="text"
                placeholder="Search code, customer, phone, email or session..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-md border border-slate-300 bg-white pl-9 pr-8 py-1.5 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none transition"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600 p-0.5"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0">
              <select
                value={appFilter}
                onChange={(e) => setAppFilter(e.target.value)}
                className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 focus:border-slate-900 focus:outline-none"
              >
                <option value="">All Applications</option>
                {apps.map((app) => (
                  <option key={app.id} value={app.id}>
                    {app.name}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => loadApprovals(true)}
                disabled={refreshing}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 transition shrink-0"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
                <span>Refresh</span>
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-500 pt-1 border-t border-slate-100 font-medium">
            <span>
              <strong className="text-slate-900">{filtered.length}</strong> pending of {approvals.length} submitted
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
              Auto-refreshes every 30s
            </span>
          </div>
        </div>

        {error && (
          <div className="rounded-md border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {filtered.length === 0 ? (
          <div className="rounded-md border border-slate-200 bg-white p-10 text-center">
            <div className="h-12 w-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-sm font-bold text-navy-950">No payments awaiting approval</h3>
            <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
              Manual Till / Paybill claims will appear here as soon as a customer submits their M-Pesa confirmation
              code.
            </p>
          </div>
        ) : (
          <div className="grid gap-3">
            {filtered.map((item) => {
              const busy = busyId === item.id;
              return (
                <div
                  key={item.id}
                  className="rounded-md border border-slate-200 bg-white shadow-2xs overflow-hidden"
                >
                  <div className="p-4 sm:p-5">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="h-10 w-10 rounded-md bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center shrink-0">
                          <Clock className="h-5 w-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-black text-navy-950">
                              {item.currency} {Number(item.amount).toFixed(2)}
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-extrabold text-amber-700 ring-1 ring-amber-600/20">
                              <Clock className="h-3 w-3" />
                              Awaiting approval
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs font-semibold text-slate-700 truncate">
                            {item.description || "Manual M-Pesa payment"}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {item.app_name} • submitted {timeAgo(item.manual_submitted_at || item.created_at)}
                          </p>
                        </div>
                      </div>

                      <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 sm:text-right shrink-0">
                        <span className="block text-[9px] font-bold uppercase tracking-wider text-slate-500">
                          Confirmation code
                        </span>
                        <span className="font-mono text-sm font-black tracking-wide text-slate-950">
                          {item.mpesa_receipt_number || "—"}
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 grid sm:grid-cols-2 gap-2 text-xs">
                      <div className="rounded-md border border-slate-100 bg-slate-50/70 p-2.5 flex items-center gap-2">
                        <User className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        <span className="text-slate-500">Customer</span>
                        <span className="ml-auto font-semibold text-slate-900 truncate">
                          {item.customer_name || "Guest"}
                        </span>
                      </div>
                      <div className="rounded-md border border-slate-100 bg-slate-50/70 p-2.5 flex items-center gap-2">
                        <Phone className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        <span className="text-slate-500">Phone</span>
                        <span className="ml-auto font-mono font-semibold text-slate-900 truncate">
                          {item.customer_phone || "—"}
                        </span>
                      </div>
                      <div className="rounded-md border border-slate-100 bg-slate-50/70 p-2.5 flex items-center gap-2 sm:col-span-2">
                        <ReceiptText className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        <span className="text-slate-500">Checkout reference</span>
                        <span className="ml-auto font-mono text-[11px] font-semibold text-slate-900 truncate">
                          {item.id}
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                      <span className="text-[11px] text-slate-500">
                        Submitted {formatDate(item.manual_submitted_at || item.created_at)}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setRejectTarget(item);
                            setRejectNote("");
                          }}
                          disabled={busy}
                          className="inline-flex flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-md border border-rose-300 bg-white px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-60 transition"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          <span>Reject</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => review(item.id, "approve")}
                          disabled={busy}
                          className="inline-flex flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-md bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-xs font-bold text-white disabled:opacity-60 transition"
                        >
                          {busy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          )}
                          <span>Approve payment</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {rejectTarget && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-3 sm:p-6">
          <div
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-sm"
            onClick={() => {
              if (!busyId) setRejectTarget(null);
            }}
          />
          <div className="relative w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl overflow-hidden">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 p-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Reject this payment?</h3>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Code {rejectTarget.mpesa_receipt_number} • {rejectTarget.currency}{" "}
                  {Number(rejectTarget.amount).toFixed(2)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                disabled={Boolean(busyId)}
                className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-4 space-y-2">
              <label className="block text-xs font-bold text-slate-700">
                Reason shown to the customer (optional)
              </label>
              <textarea
                value={rejectNote}
                onChange={(e) => setRejectNote(e.target.value)}
                rows={3}
                maxLength={500}
                placeholder="e.g. The confirmation code was not found on our M-Pesa statement."
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none resize-none"
              />
              <p className="text-[10px] text-slate-500">
                Rejecting notifies the customer that the code could not be verified. They can submit the correct code
                again.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2 border-t border-slate-100 bg-slate-50/60 p-3">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                disabled={Boolean(busyId)}
                className="rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => review(rejectTarget.id, "reject", rejectNote)}
                disabled={Boolean(busyId)}
                className="inline-flex items-center gap-1.5 rounded-md bg-rose-600 hover:bg-rose-700 px-3.5 py-2 text-xs font-bold text-white disabled:opacity-60"
              >
                {busyId === rejectTarget.id ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <XCircle className="h-3.5 w-3.5" />
                )}
                <span>Confirm rejection</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
