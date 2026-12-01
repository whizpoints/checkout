"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  CheckCircle2,
  ShieldCheck,
  ArrowRight,
  Loader2,
  CreditCard,
  Smartphone,
  AlertCircle,
  Building2,
  Lock,
} from "lucide-react";
import { WhizpointLogo, MpesaLogo, PayPalLogo } from "@/components/Logos";

export default function HostedPaymentLinkPage() {
  const params = useParams();
  const router = useRouter();
  const linkId = params.id as string;

  const [link, setLink] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Customer form inputs
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    async function fetchLink() {
      try {
        const res = await fetch(`/api/payment-links/${linkId}`);
        const data = await res.json();
        if (!res.ok || !data.paymentLink) {
          setError(data.error || "Payment link not found or inactive.");
        } else {
          setLink(data.paymentLink);
        }
      } catch (err: any) {
        setError("Unable to load payment link details.");
      } finally {
        setLoading(false);
      }
    }

    if (linkId) {
      fetchLink();
    }
  }, [linkId]);

  const handleProceed = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      const res = await fetch(`/api/payment-links/${linkId}/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: name.trim() || undefined,
          customerEmail: email.trim() || undefined,
          customerPhone: phone.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.checkoutUrl) {
        throw new Error(data.error || "Failed to initialize payment session.");
      }

      router.push(data.checkoutUrl);
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred.");
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-7 w-7 text-slate-800 animate-spin" />
          <p className="text-xs font-semibold text-slate-500">Loading secure payment link...</p>
        </div>
      </div>
    );
  }

  if (error && !link) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-4 shadow-sm">
          <div className="h-12 w-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h2 className="text-base font-bold text-slate-900">Payment Link Unavailable</h2>
          <p className="text-xs text-slate-600 leading-relaxed">{error}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-900 text-white rounded-xl text-xs font-semibold hover:bg-slate-800 transition"
          >
            <span>Try Again</span>
          </button>
        </div>
      </div>
    );
  }

  const isUsd = link.currency?.toUpperCase() === "USD";
  const approxKes = isUsd ? Math.round(link.amount * 130) : null;
  const approxUsd = !isUsd ? (link.amount / 130).toFixed(2) : null;

  return (
    <div className="min-h-screen bg-slate-50/70 text-slate-900 selection:bg-slate-200 flex flex-col justify-between">
      {/* Top Header */}
      <header className="border-b border-slate-200/80 bg-white px-4 sm:px-8 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <WhizpointLogo size={22} />
          <span className="text-xs font-semibold text-slate-400">|</span>
          <span className="text-xs font-medium text-slate-600">Payment Link</span>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-md">
          <Lock className="h-3 w-3 text-emerald-600" />
          <span>256-bit Encrypted</span>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-lg w-full mx-auto p-4 sm:p-6 my-auto">
        <div className="bg-white border border-slate-200/90 rounded-2xl shadow-sm overflow-hidden">
          {/* Merchant Identity & Item Details */}
          <div className="p-6 sm:p-8 border-b border-slate-100 bg-gradient-to-b from-slate-50/50 to-white space-y-4">
            <div className="flex items-center gap-3">
              {link.brand_logo_url ? (
                <img
                  src={link.brand_logo_url}
                  alt={link.app_name}
                  className="h-11 w-11 rounded-lg object-contain border border-slate-200 bg-white p-1 shrink-0"
                />
              ) : (
                <div className="h-11 w-11 rounded-lg bg-slate-900 text-white flex items-center justify-center font-bold text-sm shrink-0">
                  {link.app_name?.substring(0, 2).toUpperCase() || "WP"}
                </div>
              )}
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="text-sm font-bold text-slate-900">{link.app_name}</h3>
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                </div>
                <p className="text-[11px] text-slate-500 font-medium">Verified Payment Request</p>
              </div>
            </div>

            <div className="space-y-1.5 pt-1">
              <h1 className="text-xl sm:text-2xl font-black text-slate-950 tracking-tight">
                {link.title}
              </h1>
              {link.description && (
                <p className="text-xs text-slate-600 leading-relaxed">{link.description}</p>
              )}
            </div>

            {/* Price Banner */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex items-baseline justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                  Total Payable
                </span>
                <span className="text-2xl sm:text-3xl font-black text-slate-950 tracking-tight">
                  {link.currency} {Number(link.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div className="text-right text-[11px] text-slate-500 font-medium">
                {approxKes && <span>&asymp; KES {approxKes.toLocaleString()}</span>}
                {approxUsd && <span>&asymp; ${approxUsd} USD</span>}
              </div>
            </div>
          </div>

          {/* Customer Input & Action Form */}
          <form onSubmit={handleProceed} className="p-6 sm:p-8 space-y-4">
            {error && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-3">
              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-700">
                  Your Name <span className="text-slate-400 font-normal">(optional)</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. John Doe"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900 transition"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-700">
                  Email Address <span className="text-slate-400 font-normal">(for receipt)</span>
                </label>
                <input
                  type="email"
                  placeholder="e.g. john@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900 transition"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-700">
                  Phone Number <span className="text-slate-400 font-normal">(for M-Pesa prompt)</span>
                </label>
                <input
                  type="tel"
                  placeholder="e.g. 0740841168"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900 transition"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs py-3.5 transition shadow-sm disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Redirecting to Checkout...</span>
                </>
              ) : (
                <>
                  <span>Proceed to Payment</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>

            {/* Payment Rails Logos */}
            <div className="pt-2 flex items-center justify-center gap-4 text-slate-400 text-[10px] font-medium border-t border-slate-100">
              <span className="flex items-center gap-1">
                <MpesaLogo className="h-3 w-auto" />
                <span>M-Pesa STK</span>
              </span>
              <span>&bull;</span>
              <span className="flex items-center gap-1">
                <PayPalLogo className="h-3 w-auto" />
                <span>PayPal</span>
              </span>
              <span>&bull;</span>
              <span className="flex items-center gap-1">
                <CreditCard className="h-3 w-3" />
                <span>Cards</span>
              </span>
            </div>
          </form>
        </div>
      </main>

      {/* Footer */}
      <footer className="py-4 text-center text-[11px] text-slate-400 border-t border-slate-200/60 bg-white">
        Powered by Whizpoint Checkout &bull; Direct Settlement via Safaricom & PayPal
      </footer>
    </div>
  );
}
