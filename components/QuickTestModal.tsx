"use client";

import { useState } from "react";
import { X, ExternalLink, Loader2, Sparkles, AlertCircle } from "lucide-react";

interface QuickTestModalProps {
  apps: Array<{ id: string; name: string; api_key_prefix: string }>;
  isOpen: boolean;
  onClose: () => void;
}

export default function QuickTestModal({ apps, isOpen, onClose }: QuickTestModalProps) {
  const [selectedAppId, setSelectedAppId] = useState(apps[0]?.id || "");
  const [amount, setAmount] = useState("10");
  const [currency, setCurrency] = useState("USD");
  const [description, setDescription] = useState("Test Order #101");
  const [loading, setLoading] = useState(false);
  const [testUrl, setTestUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleCreateTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAppId) {
      setError("Please select an app to test.");
      return;
    }

    setLoading(true);
    setError(null);
    setTestUrl(null);

    try {
      const res = await fetch("/api/checkout/test-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          appId: selectedAppId,
          amount: parseFloat(amount),
          currency,
          description,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to create test checkout session");
      }

      setTestUrl(data.checkoutUrl);
    } catch (err: any) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/50 backdrop-blur-xs p-3 sm:p-4">
      <div className="w-full max-w-md rounded-2xl sm:rounded-3xl bg-white border border-slate-200 shadow-modal p-5 sm:p-6 max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-paypal-blue">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-navy-900">Create Test Checkout</h3>
              <p className="text-xs text-navy-500">Test your hosted checkout flow in 1-click</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-navy-400 hover:bg-slate-100 hover:text-navy-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div className="mt-4 flex items-center gap-2 rounded-xl bg-rose-50 p-3 text-xs text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {testUrl ? (
          <div className="mt-6 space-y-4">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 text-center">
              <p className="text-xs font-semibold text-emerald-800">
                Test Checkout Session Ready!
              </p>
              <div className="mt-2 text-xs font-mono text-navy-700 break-all bg-white p-2.5 rounded-lg border border-slate-200 select-all">
                {testUrl}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <a
                href={testUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-paypal-blue px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-600 transition"
              >
                <span>Launch Hosted Checkout</span>
                <ExternalLink className="h-4 w-4" />
              </a>
              <button
                type="button"
                onClick={() => setTestUrl(null)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-navy-700 hover:bg-slate-50"
              >
                Reset
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleCreateTest} className="mt-4 space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-navy-700 mb-1">
                Select Merchant App
              </label>
              <select
                value={selectedAppId}
                onChange={(e) => setSelectedAppId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-navy-900 focus:border-paypal-blue focus:outline-none focus:ring-1 focus:ring-paypal-blue"
              >
                {apps.map((app) => (
                  <option key={app.id} value={app.id}>
                    {app.name} ({app.api_key_prefix})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-navy-700 mb-1">
                  Amount
                </label>
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-navy-900 focus:border-paypal-blue focus:outline-none focus:ring-1 focus:ring-paypal-blue"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-navy-700 mb-1">
                  Currency
                </label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-navy-900 focus:border-paypal-blue focus:outline-none focus:ring-1 focus:ring-paypal-blue"
                >
                  <option value="USD">USD ($)</option>
                  <option value="KES">KES (Ksh)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-navy-700 mb-1">
                Item Description
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-navy-900 focus:border-paypal-blue focus:outline-none focus:ring-1 focus:ring-paypal-blue"
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-paypal-blue px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-brand-600 transition disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Generating session...</span>
                  </>
                ) : (
                  <>
                    <span>Generate & Open Checkout</span>
                    <Sparkles className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
