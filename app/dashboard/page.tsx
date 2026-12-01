"use client";

import { useEffect, useState } from "react";
import DashboardShell from "@/components/DashboardShell";
import QuickTestModal from "@/components/QuickTestModal";
import {
  TrendingUp,
  CheckCircle2,
  Layers,
  Webhook,
  ArrowUpRight,
  PlayCircle,
  Loader2,
  CreditCard,
  Smartphone,
  ExternalLink,
  ChevronRight,
  Activity,
  Code2,
} from "lucide-react";
import Link from "next/link";
import { MpesaLogo, PayPalLogo } from "@/components/Logos";

export default function DashboardOverviewPage() {
  const [user, setUser] = useState<any>(null);
  const [apps, setApps] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [testModalOpen, setTestModalOpen] = useState(false);

  useEffect(() => {
    async function loadData() {
      try {
        const [meRes, appsRes, txRes] = await Promise.all([
          fetch("/api/auth/me"),
          fetch("/api/apps"),
          fetch("/api/transactions"),
        ]);

        if (meRes.ok) {
          const meData = await meRes.json();
          setUser(meData.user);
        } else {
          window.location.href = "/login";
          return;
        }

        if (appsRes.ok) {
          const appsData = await appsRes.json();
          setApps(appsData.apps || []);
        }

        if (txRes.ok) {
          const txData = await txRes.json();
          setTransactions(txData.transactions || []);
        }
      } catch (err) {
        console.error("Dashboard load error:", err);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-2">
          <Loader2 className="h-6 w-6 text-slate-700 animate-spin" />
          <p className="text-xs font-semibold text-slate-500">Loading merchant console...</p>
        </div>
      </div>
    );
  }

  // Calculate KPIs
  const completedTx = transactions.filter((t) => t.status === "COMPLETED");
  const totalVolume = completedTx.reduce((acc, t) => acc + Number(t.amount), 0);
  const successRate =
    transactions.length > 0
      ? Math.round((completedTx.length / transactions.length) * 100)
      : 100;

  return (
    <DashboardShell
      user={user}
      title="Merchant Overview"
      subtitle={`Welcome back, ${user?.fullName || "Merchant"}`}
      onOpenTestModal={() => setTestModalOpen(true)}
      actions={
        <button
          type="button"
          onClick={() => setTestModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white shadow-2xs hover:bg-slate-800 transition"
        >
          <PlayCircle className="h-3.5 w-3.5 text-emerald-400" />
          <span className="hidden sm:inline">Create Test Checkout</span>
          <span className="sm:hidden">Test</span>
        </button>
      }
    >
      <div className="space-y-6">
        {/* KPI Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="rounded-md border border-slate-200 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Volume</span>
              <div className="p-1.5 bg-slate-100 text-slate-700 rounded">
                <TrendingUp className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                ${totalVolume.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
              <span className="text-xs font-semibold text-emerald-700 flex items-center">
                <ArrowUpRight className="h-3 w-3" /> Live
              </span>
            </div>
            <p className="mt-1 text-[11px] text-slate-500">Gross across all apps</p>
          </div>

          <div className="rounded-md border border-slate-200 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Success Rate
              </span>
              <div className="p-1.5 bg-emerald-50 text-emerald-700 rounded">
                <CheckCircle2 className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">{successRate}%</span>
              <span className="text-xs font-semibold text-slate-500">
                ({completedTx.length} completed)
              </span>
            </div>
            <p className="mt-1 text-[11px] text-slate-500">Checkout conversion</p>
          </div>

          <div className="rounded-md border border-slate-200 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Registered Apps
              </span>
              <div className="p-1.5 bg-slate-100 text-slate-700 rounded">
                <Layers className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">{apps.length}</span>
              <Link
                href="/dashboard/apps"
                className="text-xs font-semibold text-slate-800 hover:underline"
              >
                Manage &rarr;
              </Link>
            </div>
            <p className="mt-1 text-[11px] text-slate-500">Merchant stores</p>
          </div>

          <div className="rounded-md border border-slate-200 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Webhooks Pipeline
              </span>
              <div className="p-1.5 bg-slate-100 text-slate-700 rounded">
                <Webhook className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-sm font-bold text-slate-900 font-mono">HMAC-SHA256</span>
              <Link
                href="/dashboard/webhooks"
                className="text-xs font-semibold text-slate-800 hover:underline"
              >
                Logs &rarr;
              </Link>
            </div>
            <p className="mt-1 text-[11px] text-slate-500">Signed event telemetry</p>
          </div>
        </div>

        {/* Quick API Key Banner */}
        {apps.length > 0 && (
          <div className="rounded-md border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700">
                  <span>Primary App:</span>
                  <span className="text-slate-900 font-mono">{apps[0].name}</span>
                </div>
                <div className="text-xs sm:text-sm font-semibold text-slate-900 flex flex-wrap items-center gap-2">
                  <span>Gateway API Key:</span>
                  <code className="font-mono text-xs bg-slate-100 border border-slate-200 px-2 py-0.5 rounded text-slate-900 select-all font-semibold">
                    {apps[0].api_key_prefix}****************
                  </code>
                </div>
                <p className="text-xs text-slate-500">
                  Ready to accept payments. Deliver payloads to <code className="font-mono text-slate-700 font-semibold">/api/v1/checkout/sessions</code>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
                <Link
                  href="/dashboard/apps"
                  className="inline-flex items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition shadow-2xs"
                >
                  <span>Credentials</span>
                </Link>
                <Link
                  href="/docs"
                  className="inline-flex items-center justify-center gap-1.5 rounded-md bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 transition shadow-2xs"
                >
                  <span>SDK Docs</span>
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Recent Transactions Section */}
        <div className="rounded-md border border-slate-200 bg-white shadow-2xs overflow-hidden">
          <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900 tracking-tight">
                Recent Checkout Sessions
              </h2>
              <p className="text-xs text-slate-500">
                Payment sessions initiated across your applications
              </p>
            </div>
            <Link
              href="/dashboard/transactions"
              className="text-xs font-semibold text-slate-800 hover:underline flex items-center gap-1"
            >
              <span>View All</span>
              <ChevronRight className="h-3 w-3" />
            </Link>
          </div>

          {transactions.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No transactions recorded yet. Click &quot;Create Test Checkout&quot; to test your checkout flow.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-100 text-slate-500 font-bold uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="px-4 py-2.5">Session ID</th>
                    <th className="px-4 py-2.5">App</th>
                    <th className="px-4 py-2.5">Customer</th>
                    <th className="px-4 py-2.5">Amount</th>
                    <th className="px-4 py-2.5">Method</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                  {transactions.slice(0, 5).map((tx) => (
                    <tr key={tx.id} className="hover:bg-slate-50 transition">
                      <td className="px-4 py-3 font-mono font-semibold text-slate-700 text-[11px]">
                        {tx.id.substring(0, 16)}...
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-900">{tx.app_name}</td>
                      <td className="px-4 py-3 text-slate-600">
                        {tx.customer_name || tx.customer_phone || tx.customer_email || "Guest"}
                      </td>
                      <td className="px-4 py-3 font-bold text-slate-950">
                        {tx.currency} {Number(tx.amount).toFixed(2)}
                      </td>
                      <td className="px-4 py-3">
                        {tx.payment_method === "mpesa" ? (
                          <span className="font-semibold text-emerald-800 flex items-center gap-1">
                            <MpesaLogo className="h-3.5 w-auto" />
                            {tx.mpesa_receipt_number && (
                              <span className="font-mono text-[10px] bg-emerald-50 px-1 py-0.5 rounded">
                                {tx.mpesa_receipt_number}
                              </span>
                            )}
                          </span>
                        ) : tx.payment_method === "paypal" ? (
                          <span className="font-semibold text-slate-800 flex items-center gap-1">
                            <CreditCard className="h-3.5 w-3.5 text-paypal-blue" />
                            <span>PayPal</span>
                          </span>
                        ) : (
                          <span className="text-slate-400">Pending</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                            tx.status === "COMPLETED"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : tx.status === "PENDING"
                              ? "bg-amber-50 text-amber-700 border border-amber-200"
                              : "bg-rose-50 text-rose-700 border border-rose-200"
                          }`}
                        >
                          {tx.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <a
                          href={`/c/${tx.id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-semibold text-slate-800 hover:underline"
                        >
                          Open &rarr;
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <QuickTestModal
        isOpen={testModalOpen}
        onClose={() => setTestModalOpen(false)}
        apps={apps}
      />
    </DashboardShell>
  );
}
