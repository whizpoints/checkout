"use client";

import { useEffect, useState } from "react";
import DashboardShell from "@/components/DashboardShell";
import {
  Receipt,
  Search,
  Filter,
  CreditCard,
  Smartphone,
  ExternalLink,
  Loader2,
  Calendar,
  CheckCircle2,
  Clock,
  XCircle,
  Phone,
  Mail,
  User,
  X,
} from "lucide-react";
import { MpesaLogo } from "@/components/Logos";

export default function TransactionsPage() {
  const [user, setUser] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [apps, setApps] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [statusFilter, setStatusFilter] = useState("");
  const [appFilter, setAppFilter] = useState("");
  const [search, setSearch] = useState("");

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
        console.error(err);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  const filteredTransactions = transactions.filter((t) => {
    if (statusFilter && t.status !== statusFilter) return false;
    if (appFilter && t.app_id !== appFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      const matchId = t.id?.toLowerCase().includes(q);
      const matchDesc = t.description?.toLowerCase().includes(q);
      const matchReceipt = t.mpesa_receipt_number?.toLowerCase().includes(q);
      const matchOrder = t.paypal_order_id?.toLowerCase().includes(q);
      const matchCustomer =
        t.customer_name?.toLowerCase().includes(q) ||
        t.customer_email?.toLowerCase().includes(q) ||
        t.customer_phone?.toLowerCase().includes(q);
      if (!matchId && !matchDesc && !matchCustomer && !matchReceipt && !matchOrder) return false;
    }
    return true;
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 text-paypal-blue animate-spin" />
          <p className="text-xs font-semibold text-slate-500">Loading transactions...</p>
        </div>
      </div>
    );
  }

  return (
    <DashboardShell
      user={user}
      title="Checkout Transactions"
      subtitle="Live audit trail of all hosted checkout sessions across your apps"
    >
      <div className="space-y-4 sm:space-y-6">
        {/* Filters Bar */}
        <div className="rounded-md border border-slate-200 bg-white p-3.5 sm:p-4 shadow-2xs space-y-3">
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-2.5" />
              <input
                type="text"
                placeholder="Search by ID, customer name, tell/phone, email, receipt..."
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

            {/* Filter Dropdowns */}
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

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 focus:border-slate-900 focus:outline-none"
              >
                <option value="">All Statuses</option>
                <option value="COMPLETED">Completed</option>
                <option value="PENDING">Pending</option>
                <option value="FAILED">Failed</option>
                <option value="CANCELLED">Cancelled</option>
              </select>

              {(statusFilter || appFilter || search) && (
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter("");
                    setAppFilter("");
                    setSearch("");
                  }}
                  className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition shrink-0"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-500 pt-1 border-t border-slate-100 font-medium">
            <span>
              Showing <strong className="text-slate-900">{filteredTransactions.length}</strong> of {transactions.length} transactions
            </span>
          </div>
        </div>

        {/* Transactions Display */}
        <div className="rounded-md border border-slate-200 bg-white shadow-2xs overflow-hidden">
          {filteredTransactions.length === 0 ? (
            <div className="p-8 sm:p-12 text-center">
              <Receipt className="h-10 w-10 text-slate-300 mx-auto" />
              <h3 className="mt-4 text-sm font-bold text-navy-950">No transactions match your filters</h3>
              <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
                Try clearing your search query or generate a test checkout session.
              </p>
              {(statusFilter || appFilter || search) && (
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter("");
                    setAppFilter("");
                    setSearch("");
                  }}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-navy-800 hover:bg-slate-50"
                >
                  Clear all filters
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Desktop Table View (lg and up) */}
              <div className="hidden lg:block overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50/80 border-b border-slate-100 text-slate-500 font-bold uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="px-6 py-3.5">Session ID</th>
                      <th className="px-6 py-3.5">App</th>
                      <th className="px-6 py-3.5">Customer / Contact</th>
                      <th className="px-6 py-3.5">Amount</th>
                      <th className="px-6 py-3.5">Payment Method</th>
                      <th className="px-6 py-3.5">Status</th>
                      <th className="px-6 py-3.5">Created</th>
                      <th className="px-6 py-3.5 text-right">Receipt / Page</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-navy-800">
                    {filteredTransactions.map((tx) => (
                      <tr key={tx.id} className="hover:bg-slate-50/70 transition">
                        <td className="px-6 py-4 font-mono font-bold text-navy-700 text-[11px]">
                          {tx.id}
                        </td>
                        <td className="px-6 py-4 font-semibold text-navy-950">{tx.app_name}</td>
                        <td className="px-6 py-4">
                          {tx.customer_name && (
                            <div className="font-bold text-navy-950 text-xs">{tx.customer_name}</div>
                          )}
                          <div className="text-xs text-slate-600">{tx.customer_email || "Guest"}</div>
                          {tx.customer_phone && (
                            <div className="text-[11px] font-mono text-slate-500 flex items-center gap-1 mt-0.5">
                              <Phone className="h-3 w-3 text-slate-400" />
                              <span>{tx.customer_phone}</span>
                            </div>
                          )}
                        </td>
                        <td className="px-6 py-4 font-extrabold text-navy-950 text-sm">
                          {tx.currency} {Number(tx.amount).toFixed(2)}
                        </td>
                        <td className="px-6 py-4">
                          {tx.payment_method === "mpesa" ? (
                            <div className="flex flex-col items-start gap-0.5">
                              <MpesaLogo className="h-4 w-auto inline-block" />
                              {tx.mpesa_receipt_number && (
                                <span className="font-mono text-[10px] font-bold text-mpesa-green bg-emerald-50 px-1.5 py-0.5 rounded">
                                  {tx.mpesa_receipt_number}
                                </span>
                              )}
                            </div>
                          ) : tx.payment_method === "paypal" ? (
                            <div className="flex flex-col items-start gap-0.5">
                              <span className="inline-flex items-center gap-1 text-paypal-blue font-bold">
                                <CreditCard className="h-3.5 w-3.5" /> PayPal
                              </span>
                              {tx.paypal_order_id && (
                                <span className="font-mono text-[10px] text-slate-500">
                                  {tx.paypal_order_id}
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-400 text-xs">Awaiting selection</span>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                              tx.status === "COMPLETED"
                                ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20"
                                : tx.status === "PENDING"
                                ? "bg-amber-50 text-amber-700 ring-1 ring-amber-600/20"
                                : "bg-rose-50 text-rose-700 ring-1 ring-rose-600/20"
                            }`}
                          >
                            {tx.status === "COMPLETED" && <CheckCircle2 className="h-3 w-3" />}
                            {tx.status === "PENDING" && <Clock className="h-3 w-3" />}
                            {tx.status === "FAILED" && <XCircle className="h-3 w-3" />}
                            <span>{tx.status}</span>
                          </span>
                        </td>
                        <td className="px-6 py-4 text-slate-500 font-mono text-[11px]">
                          {new Date(tx.created_at).toLocaleDateString()}{" "}
                          <span className="text-[10px] text-slate-400">
                            {new Date(tx.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <a
                            href={`/c/${tx.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-bold text-paypal-blue hover:underline"
                          >
                            <span>Open</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card Feed View (Under lg) */}
              <div className="lg:hidden divide-y divide-slate-100">
                {filteredTransactions.map((tx) => (
                  <div key={tx.id} className="p-4 space-y-3 hover:bg-slate-50/50 transition">
                    {/* Header Row: ID + Status */}
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-bold text-slate-600 truncate max-w-[200px]">
                        {tx.id}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                          tx.status === "COMPLETED"
                            ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20"
                            : tx.status === "PENDING"
                            ? "bg-amber-50 text-amber-700 ring-1 ring-amber-600/20"
                            : "bg-rose-50 text-rose-700 ring-1 ring-rose-600/20"
                        }`}
                      >
                        {tx.status === "COMPLETED" && <CheckCircle2 className="h-3 w-3" />}
                        {tx.status === "PENDING" && <Clock className="h-3 w-3" />}
                        {tx.status === "FAILED" && <XCircle className="h-3 w-3" />}
                        <span>{tx.status}</span>
                      </span>
                    </div>

                    {/* Amount & Method Row */}
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-lg font-black text-navy-950">
                          {tx.currency} {Number(tx.amount).toFixed(2)}
                        </div>
                        <div className="text-xs text-slate-500 font-semibold">
                          App: {tx.app_name}
                        </div>
                      </div>

                      <div className="text-right">
                        {tx.payment_method === "mpesa" ? (
                          <div className="flex flex-col items-end">
                            <MpesaLogo className="h-4 w-auto" />
                            {tx.mpesa_receipt_number && (
                              <span className="font-mono text-[10px] font-bold text-mpesa-green bg-emerald-50 px-1.5 py-0.5 rounded mt-0.5">
                                {tx.mpesa_receipt_number}
                              </span>
                            )}
                          </div>
                        ) : tx.payment_method === "paypal" ? (
                          <div className="flex flex-col items-end">
                            <span className="text-xs font-bold text-paypal-blue flex items-center gap-1">
                              <CreditCard className="h-3.5 w-3.5" /> PayPal
                            </span>
                            {tx.paypal_order_id && (
                              <span className="font-mono text-[10px] text-slate-500">
                                {tx.paypal_order_id.substring(0, 12)}...
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400 text-xs">Awaiting choice</span>
                        )}
                      </div>
                    </div>

                    {/* Customer Info Cardlet */}
                    {(tx.customer_name || tx.customer_phone || tx.customer_email) && (
                      <div className="rounded-xl bg-slate-50/80 p-2.5 text-xs text-slate-700 space-y-1 border border-slate-100">
                        {tx.customer_name && (
                          <div className="font-bold text-navy-950 flex items-center gap-1.5">
                            <User className="h-3 w-3 text-slate-400" />
                            <span>{tx.customer_name}</span>
                          </div>
                        )}
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600">
                          {tx.customer_phone && (
                            <span className="flex items-center gap-1 font-mono">
                              <Phone className="h-3 w-3 text-slate-400" />
                              <span>{tx.customer_phone}</span>
                            </span>
                          )}
                          {tx.customer_email && (
                            <span className="flex items-center gap-1">
                              <Mail className="h-3 w-3 text-slate-400" />
                              <span className="truncate max-w-[170px]">{tx.customer_email}</span>
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Footer Row: Date & Action Link */}
                    <div className="pt-1 flex items-center justify-between text-xs">
                      <div className="text-[11px] text-slate-400 flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        <span>{new Date(tx.created_at).toLocaleString()}</span>
                      </div>
                      <a
                        href={`/c/${tx.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 font-bold text-paypal-blue hover:underline bg-blue-50/60 px-2.5 py-1 rounded-lg border border-blue-200/50"
                      >
                        <span>Receipt / Checkout</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </DashboardShell>
  );
}
