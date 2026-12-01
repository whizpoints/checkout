"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { WhizpointLogo, PayPalLogo, MpesaLogo } from "@/components/Logos";
import {
  Lock,
  Mail,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Loader2,
  AlertCircle,
  Building2,
} from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to sign in");
      }

      router.push("/dashboard");
    } catch (err: any) {
      setError(err.message || "Invalid credentials");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-white selection:bg-slate-200">
      {/* Left Form Column */}
      <div className="flex-1 flex flex-col justify-between p-6 sm:p-10 lg:p-14 max-w-xl mx-auto w-full">
        <div className="flex items-center justify-between">
          <Link href="/" className="transition hover:opacity-90">
            <WhizpointLogo size={28} />
          </Link>
          <Link
            href="/signup"
            className="text-xs font-semibold text-slate-700 hover:text-slate-900 md:hidden"
          >
            Create account &rarr;
          </Link>
        </div>

        <div className="my-auto py-8 sm:py-12">
          <div className="space-y-1.5">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
              Merchant Sign In
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Sign in to manage your merchant API credentials, inspect transactions, and monitor webhook delivery.
            </p>
          </div>

          {error && (
            <div className="mt-4 flex items-center gap-2 rounded-md bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700 font-medium">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-800 mb-1">
                Work Email Address
              </label>
              <div className="relative">
                <input
                  type="email"
                  required
                  placeholder="name@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-md border border-slate-300 bg-white px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900 transition"
                />
                <Mail className="h-4 w-4 text-slate-400 absolute right-3 top-3 pointer-events-none" />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-slate-800">
                  Password
                </label>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-md border border-slate-300 bg-white px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-slate-400 hover:text-slate-700 absolute right-3 top-3 p-0.5"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 w-full inline-flex items-center justify-center gap-2 rounded-md bg-slate-900 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-slate-800 transition disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-slate-600">
            Don&apos;t have a merchant account?{" "}
            <Link href="/signup" className="font-semibold text-slate-900 underline hover:text-slate-700">
              Create an account
            </Link>
          </p>
        </div>

        <div className="text-xs text-slate-500 flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-slate-100">
          <span>&copy; {new Date().getFullYear()} Whizpoint Solutions</span>
          <Link href="/contact" className="hover:underline text-slate-600">
            Support: 0740841168
          </Link>
        </div>
      </div>

      {/* Right Architecture Column (Desktop) */}
      <div className="hidden md:flex flex-1 bg-slate-50 border-l border-slate-200 p-10 lg:p-14 flex-col justify-between">
        <div className="flex items-center gap-3">
          <MpesaLogo className="h-5 w-auto" />
          <span className="text-slate-300 font-light text-sm">/</span>
          <PayPalLogo className="h-5 w-auto" />
        </div>

        <div className="max-w-md space-y-5">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Multi-Tenant Payment Orchestration
          </div>

          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight leading-snug">
            Safaricom M-Pesa & PayPal Unified Gateway
          </h2>

          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            Whizpoint Checkout bridges local Kenyan mobile money and international cards into a single API integration with zero-escrow direct merchant settlement.
          </p>

          <div className="space-y-2.5 pt-2 text-xs text-slate-700">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
              <span>Direct settlement to your Safaricom Paybill/Till & PayPal</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
              <span>AES-256-GCM encrypted merchant credential vault</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
              <span>HMAC-SHA256 signed webhooks for automated order dispatch</span>
            </div>
          </div>
        </div>

        <div className="border border-slate-200 rounded-md bg-white p-4 text-xs text-slate-600 space-y-1">
          <span className="font-semibold text-slate-900 block">Production Ready SDK</span>
          <p className="text-slate-500">
            Install the official zero-dependency client: <code className="text-slate-800 bg-slate-100 px-1 py-0.5 rounded font-mono">npm install @whizpoint/checkout</code>
          </p>
        </div>
      </div>
    </div>
  );
}
