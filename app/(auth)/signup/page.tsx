"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { WhizpointLogo, PayPalLogo, MpesaLogo } from "@/components/Logos";
import {
  Lock,
  Mail,
  User,
  Building2,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Loader2,
  AlertCircle,
} from "lucide-react";

export default function SignupPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, companyName, email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to create account");
      }

      router.push("/dashboard");
    } catch (err: any) {
      setError(err.message || "Failed to sign up");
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
            href="/login"
            className="text-xs font-semibold text-slate-700 hover:text-slate-900 md:hidden"
          >
            Sign in &rarr;
          </Link>
        </div>

        <div className="my-auto py-8 sm:py-10">
          <div className="space-y-1.5">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
              Register Merchant Account
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Create an account to start accepting Safaricom M-Pesa Express and PayPal payments.
            </p>
          </div>

          {error && (
            <div className="mt-4 flex items-center gap-2 rounded-md bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700 font-medium">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Full Name *
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    placeholder="Alex Kimani"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full rounded-md border border-slate-300 bg-white px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900 transition"
                  />
                  <User className="h-4 w-4 text-slate-400 absolute right-3 top-3 pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Company / Store
                </label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Acme Ltd"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="w-full rounded-md border border-slate-300 bg-white px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900 transition"
                  />
                  <Building2 className="h-4 w-4 text-slate-400 absolute right-3 top-3 pointer-events-none" />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-800 mb-1">
                Work Email Address *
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
              <label className="block text-xs font-semibold text-slate-800 mb-1">
                Password (min. 8 characters) *
              </label>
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

            <p className="text-[11px] text-slate-500 pt-1 leading-relaxed">
              By registering, you agree to the{" "}
              <Link href="/legal/terms" className="text-slate-800 font-medium underline">
                Terms of Service
              </Link>{" "}
              and{" "}
              <Link href="/legal/privacy" className="text-slate-800 font-medium underline">
                Privacy Policy
              </Link>
              .
            </p>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 w-full inline-flex items-center justify-center gap-2 rounded-md bg-slate-900 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-slate-800 transition disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Creating account...</span>
                </>
              ) : (
                <>
                  <span>Create Account</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-slate-600">
            Already registered?{" "}
            <Link href="/login" className="font-semibold text-slate-900 underline hover:text-slate-700">
              Sign in to console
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
            Developer Infrastructure
          </div>

          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight leading-snug">
            Direct Merchant Settlements
          </h2>

          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            Whizpoint Checkout operates a zero-escrow telemetry architecture. Funds from your customers go directly to your registered Safaricom Till or Paybill and your PayPal merchant account.
          </p>

          <div className="space-y-2.5 pt-2 text-xs text-slate-700">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
              <span>Immediate Daraja STK Push triggers on customer checkout</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
              <span>Automatic USD to KES conversion for dual-rail acceptance</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
              <span>Full transaction logs and downloadable vouchers</span>
            </div>
          </div>
        </div>

        <div className="border border-slate-200 rounded-md bg-white p-4 text-xs text-slate-600 space-y-1">
          <span className="font-semibold text-slate-900 block">Open Source & Verified SDK</span>
          <p className="text-slate-500">
            Published to npm as <code className="text-slate-800 bg-slate-100 px-1 py-0.5 rounded font-mono">@whizpoint/checkout</code>
          </p>
        </div>
      </div>
    </div>
  );
}
