"use client";

import { useEffect, useState } from "react";
import DashboardShell from "@/components/DashboardShell";
import {
  Settings,
  Mail,
  Shield,
  User,
  CheckCircle2,
  Lock,
  Server,
  Loader2,
  Building,
  Key,
  Database,
} from "lucide-react";

export default function SettingsPage() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadUser() {
      try {
        const res = await fetch("/api/auth/me");
        if (res.ok) {
          const data = await res.json();
          setUser(data.user);
        } else {
          window.location.href = "/login";
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }

    loadUser();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 text-paypal-blue animate-spin" />
          <p className="text-xs font-semibold text-slate-500">Loading settings...</p>
        </div>
      </div>
    );
  }

  return (
    <DashboardShell
      user={user}
      title="Merchant Settings"
      subtitle="Account profile, transactional notifications, and AES-256 security configuration"
      maxWidth="max-w-4xl"
    >
      <div className="space-y-4 sm:space-y-6">
        {/* Profile Card */}
        <div className="rounded-2xl border border-slate-200/90 bg-white shadow-card p-4 sm:p-6">
          <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
            <div className="h-10 w-10 rounded-xl bg-slate-100 flex items-center justify-center text-navy-800">
              <User className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-navy-950">
                Merchant Profile
              </h2>
              <p className="text-xs text-slate-500">Personal identity and primary business information</p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-bold text-navy-800 mb-1.5 uppercase tracking-wider text-[11px]">
                Full Name
              </label>
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 font-semibold text-navy-950">
                {user?.fullName || "—"}
              </div>
            </div>
            <div>
              <label className="block font-bold text-navy-800 mb-1.5 uppercase tracking-wider text-[11px]">
                Account Email
              </label>
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 font-semibold text-navy-950">
                {user?.email || "—"}
              </div>
            </div>
            <div className="sm:col-span-2">
              <label className="block font-bold text-navy-800 mb-1.5 uppercase tracking-wider text-[11px]">
                Company / Merchant Legal Name
              </label>
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 font-semibold text-navy-950">
                {user?.companyName || "Whizpoint Solutions Merchant"}
              </div>
            </div>
          </div>
        </div>

        {/* Brevo SMTP Notification Engine */}
        <div className="rounded-2xl border border-slate-200/90 bg-white shadow-card p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-3">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-blue-50 text-paypal-blue flex items-center justify-center shrink-0">
                <Mail className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-extrabold text-navy-950">
                  Brevo Transactional Email Engine
                </h2>
                <p className="text-xs text-slate-500">
                  Automated customer receipts, invoices, and payment notifications
                </p>
              </div>
            </div>
            <span className="self-start sm:self-auto inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-600/20">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Active Relay
            </span>
          </div>

          <div className="mt-5 space-y-2.5 text-xs text-slate-700">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between p-3 rounded-xl bg-slate-50/70 border border-slate-100 gap-1 sm:gap-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <span className="font-bold text-navy-950">Customer Payment Receipts & Invoices</span>
              </div>
              <span className="text-[11px] text-slate-500">Auto-sent on PayPal & M-Pesa capture</span>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between p-3 rounded-xl bg-slate-50/70 border border-slate-100 gap-1 sm:gap-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <span className="font-bold text-navy-950">Merchant Signup & Welcome Notifications</span>
              </div>
              <span className="text-[11px] text-slate-500">Instant notification via Brevo Transactional API</span>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between p-3 rounded-xl bg-slate-50/70 border border-slate-100 gap-1 sm:gap-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <span className="font-bold text-navy-950">Security & Sign In Alerts</span>
              </div>
              <span className="text-[11px] text-slate-500">Sent on device authentication</span>
            </div>
          </div>
        </div>

        {/* Security & Cryptography Card */}
        <div className="rounded-2xl border border-slate-200/90 bg-white shadow-card p-4 sm:p-6">
          <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
            <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-navy-950">
                Security & Cryptography
              </h2>
              <p className="text-xs text-slate-500">End-to-end multi-tenant credential protection architecture</p>
            </div>
          </div>

          <div className="mt-5 space-y-3.5 text-xs text-slate-600 leading-relaxed">
            <p>
              Every merchant&apos;s <strong>PayPal Client Secret</strong> and <strong>Safaricom Daraja Passkey / Consumer Secret</strong> are encrypted at rest using <strong>AES-256-GCM</strong> with an isolated Initialization Vector (IV) and authentication tag before storage.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 space-y-1">
                <div className="font-bold text-navy-950 flex items-center gap-1.5">
                  <Database className="h-3.5 w-3.5 text-slate-500" />
                  <span>Database Engine</span>
                </div>
                <div className="text-[11px] text-slate-600">Turso libSQL Serverless Distributed Cluster</div>
              </div>
              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 space-y-1">
                <div className="font-bold text-navy-950 flex items-center gap-1.5">
                  <Key className="h-3.5 w-3.5 text-slate-500" />
                  <span>Webhook Integrity</span>
                </div>
                <div className="text-[11px] text-slate-600">Cryptographically Signed HMAC-SHA256</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
