"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { useParams } from "next/navigation";
import { WhizpointLogo, PayPalLogo, MpesaLogo } from "@/components/Logos";
import {
  Lock,
  Smartphone,
  CreditCard,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowRight,
  ArrowLeft,
  Printer,
  Copy,
  Check,
  Pause,
  Play,
  RotateCcw,
  Shield,
  HelpCircle,
  Building2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  ShieldCheck,
  Zap,
  Share2,
  Clock,
  Hourglass,
  KeyRound,
  ReceiptText,
  RefreshCw,
} from "lucide-react";

interface SessionDetails {
  id: string;
  amount: number;
  currency: string;
  description: string;
  status: "PENDING" | "AWAITING_APPROVAL" | "COMPLETED" | "FAILED" | "CANCELLED";
  paymentMethod?: string;
  paypalOrderId?: string;
  paypalClientId?: string;
  paypalMode?: "live" | "sandbox";
  paypalError?: string;
  mpesaError?: string | null;
  paypalEnabled?: boolean;
  mpesaEnabled?: boolean;
  mpesaShortcode?: string;
  mpesaType?: "paybill" | "till";
  mpesaPartyB?: string;
  mpesaReceiptNumber?: string;
  appName: string;
  brandLogoUrl?: string;
  brandColor?: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  successUrl?: string | null;
  cancelUrl?: string | null;
  successRedirectUrl?: string | null;
  cancelRedirectUrl?: string | null;
  metadata?: any;
  manualReviewStatus?: "PENDING" | "APPROVED" | "REJECTED" | null;
  manualSubmittedAt?: string | null;
  reviewEtaMinutes?: number;
  isUnderReview?: boolean;
  manualReviewNote?: string | null;
}

// Visual Card Badges for international payment trust
function CardBrandIcons() {
  return (
    <div className="flex items-center gap-1.5 opacity-90 select-none">
      {/* Visa */}
      <span className="inline-flex items-center justify-center px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-[10px] font-black tracking-wider text-[#1A1F71]">
        VISA
      </span>
      {/* Mastercard */}
      <span className="inline-flex items-center justify-center px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-[10px] font-black tracking-wider text-[#EB001B]">
        MC
      </span>
      {/* Amex */}
      <span className="inline-flex items-center justify-center px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-[10px] font-black tracking-wider text-[#006FCF]">
        AMEX
      </span>
      {/* Discover */}
      <span className="inline-flex items-center justify-center px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-[10px] font-black tracking-wider text-[#FF6000]">
        DISC
      </span>
    </div>
  );
}

function formatSubmittedAt(value: string | null | undefined) {
  if (!value) return null;
  const raw = String(value);
  const normalized = raw.includes("T") ? raw : `${raw.replace(" ", "T")}Z`;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function HostedCheckoutPage() {
  const params = useParams();
  const sessionId = params.sessionId as string;

  const [session, setSession] = useState<SessionDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Capability token embedded in the hosted checkout URL (?t=...). It unlocks
  // customer PII and payment mutations without requiring a merchant login.
  const [checkoutToken, setCheckoutToken] = useState<string | null>(null);
  const [tokenReady, setTokenReady] = useState(false);

  // Active payment method tab: 'mpesa' | 'paypal'
  const [activeTab, setActiveTab] = useState<"mpesa" | "paypal">("mpesa");

  // Mobile Order Summary Accordion
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);

  // M-Pesa STK state
  const [phone, setPhone] = useState("");
  const [isStkTriggering, setIsStkTriggering] = useState(false);
  const [stkPromptSent, setStkPromptSent] = useState(false);
  const [countdown, setCountdown] = useState(60);
  const [showManualMpesa, setShowManualMpesa] = useState(false);

  // Manual Till / Paybill confirmation-code state
  const [manualCode, setManualCode] = useState("");
  const [manualPhone, setManualPhone] = useState("");
  const [manualSubmitting, setManualSubmitting] = useState(false);
  const [manualError, setManualError] = useState<string | null>(null);
  const [manualSubmitted, setManualSubmitted] = useState(false);
  const [statusRefreshing, setStatusRefreshing] = useState(false);

  // Completion & Receipt state
  const [isCompleted, setIsCompleted] = useState(false);
  const [receiptNumber, setReceiptNumber] = useState<string>("");
  const [paidMethod, setPaidMethod] = useState<string>("mpesa");
  const [redirecting, setRedirecting] = useState(false);
  const [redirectCountdown, setRedirectCountdown] = useState<number>(10);
  const [isRedirectPaused, setIsRedirectPaused] = useState(false);

  // Clipboard feedback
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // PayPal specific states
  const [paypalLoaded, setPaypalLoaded] = useState(false);
  const [paypalError, setPaypalError] = useState<string | null>(null);
  const [paypalInitializing, setPaypalInitializing] = useState(false);
  const paypalContainerRef = useRef<HTMLDivElement>(null);
  const paypalButtonsRef = useRef<any>(null);

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  // 0. Read the checkout capability token from the URL (?t=...).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setCheckoutToken(params.get("t") || params.get("token"));
    setTokenReady(true);
  }, []);

  // 1. Fetch Session Status on Mount
  useEffect(() => {
    if (!tokenReady) return;

    let isMounted = true;
    const headers: Record<string, string> = checkoutToken
      ? { "x-checkout-token": checkoutToken }
      : {};

    async function fetchSession() {
      try {
        const res = await fetch(`/api/v1/checkout/sessions/${sessionId}/status`, {
          method: "POST",
          cache: "no-store",
          headers,
        });
        if (!res.ok) {
          throw new Error("Checkout session not found or has expired.");
        }
        const data = await res.json();
        if (!isMounted) return;

        const s = data.session as SessionDetails;
        setSession(s);

        if (s.customerPhone) {
          setPhone(s.customerPhone);
          setManualPhone(s.customerPhone);
        }

        if (s.status === "COMPLETED") {
          setIsCompleted(true);
          setReceiptNumber(s.mpesaReceiptNumber || s.paypalOrderId || sessionId);
          setPaidMethod(s.paymentMethod || "mpesa");
        }

        if (s.status === "AWAITING_APPROVAL") {
          setManualSubmitted(true);
          setManualCode(s.mpesaReceiptNumber || "");
          setStkPromptSent(false);
        }

        if (s.status === "FAILED" && s.manualReviewStatus === "REJECTED") {
          setManualSubmitted(false);
          setError(
            s.manualReviewNote ||
              s.mpesaError ||
              "Your confirmation code could not be verified. Please check it and try again."
          );
        }

        // Default to M-Pesa if currency is KES or if no PayPal Client ID configured
        if (s.currency?.toUpperCase() === "KES" || !s.paypalClientId) {
          setActiveTab("mpesa");
        } else {
          setActiveTab("paypal");
        }
      } catch (err: any) {
        if (isMounted) {
          setError(err.message || "Failed to load checkout details.");
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    fetchSession();
    return () => {
      isMounted = false;
    };
  }, [sessionId, tokenReady, checkoutToken]);

  // 2. Load PayPal JS SDK dynamically
  useEffect(() => {
    if (!session || !session.paypalClientId || isCompleted) return;

    const PAYPAL_CURRENCIES = [
      "USD", "EUR", "GBP", "CAD", "AUD", "JPY", "CHF", "NZD", "SGD", "HKD",
      "SEK", "DKK", "PLN", "NOK", "HUF", "CZK", "ILS", "MXN", "BRL", "MYR",
      "PHP", "TWD", "THB",
    ];
    const rawCurrency = (session.currency || "USD").toUpperCase();
    const currency = PAYPAL_CURRENCIES.includes(rawCurrency) ? rawCurrency : "USD";

    const scriptId = "paypal-sdk-script";
    const existingScript = document.getElementById(scriptId) as HTMLScriptElement | null;

    if (!existingScript) {
      const script = document.createElement("script");
      script.id = scriptId;
      script.src = `https://www.paypal.com/sdk/js?client-id=${session.paypalClientId}&currency=${currency}&intent=capture&enable-funding=card`;
      script.async = true;
      script.onload = () => setPaypalLoaded(true);
      script.onerror = () => {
        setPaypalError("Unable to load PayPal at this time. Please use M-Pesa to complete payment.");
      };
      document.head.appendChild(script);
    } else {
      if ((window as any).paypal) {
        setPaypalLoaded(true);
      } else {
        existingScript.addEventListener("load", () => setPaypalLoaded(true));
      }
    }
  }, [session, isCompleted]);

  // 3. Render PayPal buttons when PayPal tab is active and SDK is loaded
  const renderPayPalButtons = useCallback(() => {
    if (activeTab !== "paypal" || !paypalLoaded || isCompleted || !paypalContainerRef.current) {
      return;
    }

    const container = paypalContainerRef.current;
    container.innerHTML = "";

    try {
      if ((window as any).paypal && (window as any).paypal.Buttons) {
        setPaypalInitializing(true);
        const buttons = (window as any).paypal.Buttons({
          style: {
            layout: "vertical",
            color: "gold",
            shape: "rect",
            label: "pay",
            height: 48,
          },
          createOrder: async () => {
            if (session?.paypalOrderId) return session.paypalOrderId;
            try {
              const res = await fetch(`/api/v1/checkout/sessions/${session?.id}/paypal/order`, {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  ...(checkoutToken ? { "x-checkout-token": checkoutToken } : {}),
                },
              });
              const data = await res.json();
              if (!res.ok || !data.orderId) {
                const msg = data.message || data.error || "PayPal order creation failed.";
                setPaypalError(msg);
                throw new Error(msg);
              }
              return data.orderId;
            } catch (err: any) {
              const msg = err.message || "Failed to initialize PayPal order.";
              setPaypalError(msg);
              throw err;
            }
          },
          onApprove: async (data: any) => {
            setRedirecting(true);
            try {
              const captureRes = await fetch(`/api/v1/checkout/sessions/${session?.id}/capture`, {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  ...(checkoutToken ? { "x-checkout-token": checkoutToken } : {}),
                },
                body: JSON.stringify({ orderId: data.orderID, token: checkoutToken }),
              });
              const result = await captureRes.json();
              if (result.success) {
                setIsCompleted(true);
                setReceiptNumber(data.orderID || session?.id || "");
                setPaidMethod("paypal");
              } else {
                setPaypalError(result.error || "Payment verification failed. Please try again or switch to M-Pesa.");
                setRedirecting(false);
              }
            } catch (err: any) {
              setPaypalError(err.message || "Payment capture failed. Please try again.");
              setRedirecting(false);
            }
          },
          onCancel: () => {
            if (session?.cancelUrl) {
              window.location.href = session.cancelUrl;
            }
          },
          onError: (err: any) => {
            console.error("PayPal component error:", err);
            setPaypalError(
              "PayPal encountered an error. If your PayPal account has restrictions, you can complete payment seamlessly using M-Pesa."
            );
          },
        });

        paypalButtonsRef.current = buttons;
        buttons.render(container).then(() => {
          setPaypalInitializing(false);
        }).catch((renderErr: any) => {
          console.warn("PayPal button render notice:", renderErr);
          setPaypalInitializing(false);
        });
      }
    } catch (e: any) {
      console.error("PayPal render error:", e);
      setPaypalInitializing(false);
    }
  }, [activeTab, paypalLoaded, isCompleted, session, checkoutToken]);

  useEffect(() => {
    if (activeTab === "paypal" && !paypalError) {
      const timer = setTimeout(renderPayPalButtons, 120);
      return () => clearTimeout(timer);
    }
  }, [activeTab, paypalLoaded, paypalError, renderPayPalButtons]);

  // 4. Fast, resilient status refresh shared by polling and manual actions
  const refreshStatus = useCallback(
    async (opts?: { silent?: boolean }) => {
      if (!tokenReady) return null;
      if (!opts?.silent) setStatusRefreshing(true);

      try {
        const res = await fetch(`/api/v1/checkout/sessions/${sessionId}/status`, {
          method: "POST",
          cache: "no-store",
          headers: checkoutToken ? { "x-checkout-token": checkoutToken } : {},
        });
        if (!res.ok) return null;

        const data = await res.json();
        const next = data.session as SessionDetails | undefined;
        if (!next) return null;

        setSession((prev) => (prev ? { ...prev, ...next } : next));

        if (next.status === "COMPLETED") {
          setIsCompleted(true);
          setStkPromptSent(false);
          setManualSubmitted(false);
          setError(null);
          setReceiptNumber(next.mpesaReceiptNumber || next.paypalOrderId || sessionId);
          setPaidMethod(next.paymentMethod || "mpesa");
        } else if (next.status === "AWAITING_APPROVAL") {
          setManualSubmitted(true);
          setStkPromptSent(false);
        } else if (next.status === "FAILED") {
          if (next.manualReviewStatus === "REJECTED") {
            setManualSubmitted(false);
            setError(
              next.manualReviewNote ||
                next.mpesaError ||
                "Your confirmation code could not be verified. Please check it and try again."
            );
          } else if (stkPromptSent) {
            setStkPromptSent(false);
            setError(
              next.mpesaError ||
                "M-Pesa transaction was cancelled or timed out. Please try again."
            );
          }
        }

        return next;
      } catch {
        return null;
      } finally {
        if (!opts?.silent) setStatusRefreshing(false);
      }
    },
    [sessionId, tokenReady, checkoutToken, stkPromptSent]
  );

  // 5. Poll quickly while an STK prompt is live, and more gently while a
  // manual confirmation code is awaiting merchant approval. Also refresh on
  // focus/visibility so returning to the tab feels instant.
  useEffect(() => {
    if (!tokenReady || isCompleted) return;

    const shouldPoll =
      stkPromptSent ||
      manualSubmitted ||
      showManualMpesa ||
      session?.status === "AWAITING_APPROVAL";

    if (!shouldPoll) return;

    const intervalMs = stkPromptSent ? 1500 : 5000;
    const interval = setInterval(() => {
      refreshStatus({ silent: true });
    }, intervalMs);

    const onFocus = () => refreshStatus({ silent: true });
    const onVisibility = () => {
      if (document.visibilityState === "visible") refreshStatus({ silent: true });
    };

    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [
    tokenReady,
    isCompleted,
    stkPromptSent,
    manualSubmitted,
    showManualMpesa,
    session?.status,
    refreshStatus,
  ]);

  // 6. STK Prompt Countdown Timer. Reaching zero does NOT stop polling: the
  // Safaricom callback can arrive slightly later, and killing the timer here
  // was the reason a successful payment sometimes never updated the UI.
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (stkPromptSent && countdown > 0) {
      timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    } else if (countdown === 0 && stkPromptSent) {
      refreshStatus({ silent: true });
    }
    return () => clearTimeout(timer);
  }, [stkPromptSent, countdown, refreshStatus]);

  // 6. Post-completion automatic redirect countdown
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isCompleted && redirectCountdown > 0 && !isRedirectPaused) {
      timer = setTimeout(() => setRedirectCountdown(redirectCountdown - 1), 1000);
    } else if (isCompleted && redirectCountdown === 0 && !isRedirectPaused && session) {
      const targetUrl = session.successRedirectUrl || session.successUrl;
      if (targetUrl) {
        // Payment links without an external redirect_url use this same hosted
        // page as their success URL. Reloading it would restart the redirect
        // countdown forever, so keep the receipt on screen instead.
        try {
          const next = new URL(targetUrl, window.location.href);
          const isSameCheckout =
            next.origin === window.location.origin &&
            next.pathname === window.location.pathname;
          if (!isSameCheckout) {
            window.location.href = targetUrl;
          }
        } catch {
          window.location.href = targetUrl;
        }
      }
    }
    return () => clearTimeout(timer);
  }, [isCompleted, redirectCountdown, isRedirectPaused, session]);

  // Trigger M-Pesa STK push
  const handleMpesaStkPush = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanPhone = phone.replace(/[\s\-\+]/g, "");

    if (!cleanPhone || cleanPhone.length < 9) {
      setError("Please enter a valid mobile number (e.g. 0740841168 or 0110...)");
      return;
    }

    setError(null);
    setIsStkTriggering(true);

    try {
      const res = await fetch(`/api/v1/checkout/sessions/${sessionId}/mpesa`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(checkoutToken ? { "x-checkout-token": checkoutToken } : {}),
        },
        body: JSON.stringify({ phone: cleanPhone, token: checkoutToken }),
      });

      const data = await res.json();

      // The payment may have completed while this request was in flight (the
      // Daraja callback can beat the customer's phone). Surface the receipt
      // instead of an "already completed" error.
      if (data?.alreadyCompleted) {
        setStkPromptSent(false);
        await refreshStatus();
        return;
      }

      if (!res.ok) {
        throw new Error(data.error || "Failed to send M-Pesa STK push");
      }

      setManualSubmitted(false);
      setManualError(null);
      setStkPromptSent(true);
      setCountdown(60);
      setTimeout(() => refreshStatus({ silent: true }), 700);
    } catch (err: any) {
      // Before showing an error, check whether the payment actually landed.
      const latest = await refreshStatus({ silent: true });
      if (latest?.status === "COMPLETED") return;
      setError(err.message || "Failed to trigger M-Pesa STK push");
    } finally {
      setIsStkTriggering(false);
    }
  };

  // Submit a full M-Pesa confirmation code for merchant review. This is the
  // required path for direct Till / Paybill payments that cannot be matched
  // automatically by Daraja.
  const handleManualConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = manualCode.replace(/[\s-]/g, "").toUpperCase();

    if (!/^[A-Z0-9]{8,15}$/.test(cleanCode)) {
      setManualError(
        "Enter the full M-Pesa confirmation code from your SMS (letters and numbers only)."
      );
      return;
    }

    setManualError(null);
    setError(null);
    setManualSubmitting(true);

    try {
      const res = await fetch(
        `/api/v1/checkout/sessions/${sessionId}/manual-confirm`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(checkoutToken ? { "x-checkout-token": checkoutToken } : {}),
          },
          body: JSON.stringify({
            code: cleanCode,
            phone: manualPhone || phone || undefined,
            token: checkoutToken,
          }),
        }
      );

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to submit your M-Pesa confirmation code.");
      }

      setManualCode(cleanCode);
      setManualSubmitted(true);
      setStkPromptSent(false);
      setSession((prev) =>
        prev
          ? {
              ...prev,
              status: "AWAITING_APPROVAL",
              paymentMethod: "mpesa",
              mpesaReceiptNumber: cleanCode,
              manualReviewStatus: "PENDING",
              isUnderReview: true,
            }
          : prev
      );

      setTimeout(() => refreshStatus({ silent: true }), 800);
    } catch (err: any) {
      setManualError(err.message || "Failed to submit your M-Pesa confirmation code.");
    } finally {
      setManualSubmitting(false);
    }
  };

  const handlePrintReceipt = () => {
    window.print();
  };

  // Loading State
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 text-slate-800 animate-spin" />
          <p className="text-xs font-semibold text-slate-600">Initializing secure payment session...</p>
        </div>
      </div>
    );
  }

  // Error State (Session missing / expired)
  if (error && !session) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4 shadow-sm">
          <div className="h-12 w-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h2 className="text-base font-bold text-slate-900">Session Not Available</h2>
          <p className="text-xs text-slate-600 leading-relaxed">{error}</p>
          <a
            href="/"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-slate-900 text-white rounded-lg text-xs font-semibold hover:bg-slate-800 transition"
          >
            <span>Return to Store</span>
          </a>
        </div>
      </div>
    );
  }

  if (!session) return null;

  const isUsd = session.currency.toUpperCase() === "USD";
  const mpesaKesEquivalent = isUsd ? Math.round(session.amount * 130) : session.amount;
  const paypalUsdEquivalent = !isUsd
    ? Math.max(0.01, Number((session.amount / 130).toFixed(2)))
    : session.amount;

  // Determine actual Till Number vs Paybill Number for manual payment
  const isTill = session.mpesaType === "till";
  const manualNumberToDisplay = isTill
    ? (session.mpesaPartyB || session.mpesaShortcode || "3098707")
    : (session.mpesaShortcode || "7128505");
  const reviewCode = session.mpesaReceiptNumber || manualCode;
  const reviewSubmittedAt = formatSubmittedAt(session.manualSubmittedAt);
  const reviewEta = session.reviewEtaMinutes || 15;

  return (
    <div className="min-h-screen w-full bg-white text-slate-900 selection:bg-slate-200 flex flex-col justify-between">
      {/* ================================================================= */}
      {/* 1. STATE: PAYMENT COMPLETED RECEIPT (Printable & Downloadable)    */}
      {/* ================================================================= */}
      {isCompleted ? (
        <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 sm:p-8">
          <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden print-card">
            {/* Top Receipt Bar */}
            <div className="bg-slate-950 text-white p-6 sm:p-8">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-xs font-bold">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Payment Verified & Captured</span>
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Payment Receipt</h1>
                  <p className="text-xs text-slate-400">
                    Billed by <strong className="text-white">{session.appName}</strong>
                  </p>
                </div>

                <div className="sm:text-right">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                    Amount Paid
                  </span>
                  <span className="text-3xl font-black tracking-tight text-white">
                    {session.currency.toUpperCase()}{" "}
                    {session.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            </div>

            {/* Receipt Summary Grid */}
            <div className="p-6 sm:p-8 space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                <div>
                  <span className="text-slate-500 block text-[11px] font-medium">Receipt Code</span>
                  <div className="flex items-center gap-1 font-mono font-bold text-slate-950 mt-1">
                    <span className="truncate">{receiptNumber || "PAID"}</span>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(receiptNumber, "receipt")}
                      className="no-print text-slate-400 hover:text-slate-800 p-0.5"
                      title="Copy receipt number"
                    >
                      {copiedKey === "receipt" ? (
                        <Check className="h-3 w-3 text-emerald-600" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <span className="text-slate-500 block text-[11px] font-medium">Payment Rail</span>
                  <span className="font-semibold text-slate-900 mt-1 block">
                    {paidMethod === "mpesa" ? "Safaricom M-Pesa" : "PayPal / Card"}
                  </span>
                </div>

                <div>
                  <span className="text-slate-500 block text-[11px] font-medium">Date & Time</span>
                  <span className="font-semibold text-slate-900 mt-1 block">
                    {new Date().toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </span>
                </div>

                <div>
                  <span className="text-slate-500 block text-[11px] font-medium">Status</span>
                  <span className="font-bold text-emerald-700 mt-1 block">Completed</span>
                </div>
              </div>

              {/* Order breakdown */}
              <div className="border border-slate-200 rounded-lg overflow-hidden text-xs">
                <div className="bg-slate-100/70 px-4 py-2.5 font-bold uppercase tracking-wider text-slate-700 text-[11px] border-b border-slate-200">
                  Transaction Summary
                </div>
                <div className="p-4 space-y-3">
                  <div className="flex justify-between font-semibold text-slate-900 text-sm">
                    <span>{session.description || "General Purchase"}</span>
                    <span>
                      {session.currency.toUpperCase()}{" "}
                      {session.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                  {session.customerName && (
                    <div className="flex justify-between text-slate-600 text-xs pt-2 border-t border-slate-100">
                      <span>Customer Name:</span>
                      <span className="font-medium text-slate-900">{session.customerName}</span>
                    </div>
                  )}
                  {session.customerEmail && (
                    <div className="flex justify-between text-slate-600 text-xs">
                      <span>Confirmation Sent To:</span>
                      <span className="font-medium text-slate-900">{session.customerEmail}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-slate-500 text-[11px] font-mono pt-1">
                    <span>Session Reference:</span>
                    <span>{session.id}</span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="no-print pt-2 flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="w-full sm:w-auto flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePrintReceipt}
                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition"
                  >
                    <Printer className="h-4 w-4" />
                    <span>Download / Print</span>
                  </button>

                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(
                      `Payment Receipt for ${session.appName}\nAmount: ${session.currency.toUpperCase()} ${session.amount.toFixed(2)}\nRef: ${receiptNumber || session.id}\nReceipt Link: ${typeof window !== 'undefined' ? window.location.href : ''}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-300 rounded-lg hover:bg-emerald-100 transition"
                    title="Share receipt via WhatsApp"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    <span>WhatsApp</span>
                  </a>
                </div>

                <div className="w-full sm:w-auto flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsRedirectPaused(!isRedirectPaused)}
                    className="p-2.5 text-slate-500 hover:text-slate-800 border border-slate-200 rounded-lg bg-white"
                    title={isRedirectPaused ? "Resume auto-redirect" : "Pause auto-redirect"}
                  >
                    {isRedirectPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                  </button>

                  <a
                    href={session.successRedirectUrl || session.successUrl || undefined}
                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-6 py-2.5 text-xs font-bold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition"
                  >
                    <span>
                      Return to {session.appName}{" "}
                      {redirectCountdown > 0 && !isRedirectPaused ? `(${redirectCountdown}s)` : ""}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : manualSubmitted || session.status === "AWAITING_APPROVAL" ? (
        /* ================================================================= */
        /* 2. STATE: MANUAL M-PESA CONFIRMATION AWAITING MERCHANT APPROVAL   */
        /* ================================================================= */
        <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 sm:p-8">
          <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
            <div className="bg-slate-950 text-white p-6 sm:p-8">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-400/15 text-amber-300 border border-amber-400/30 text-[11px] font-bold uppercase tracking-wide">
                    <Hourglass className="h-3.5 w-3.5 animate-pulse" />
                    <span>Awaiting merchant approval</span>
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                    Confirming your payment
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-400 max-w-md leading-relaxed">
                    Your M-Pesa confirmation code was submitted to{" "}
                    <strong className="text-white">{session.appName}</strong>. The merchant is
                    verifying it against their M-Pesa statement.
                  </p>
                </div>

                <div className="sm:text-right shrink-0">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                    Amount
                  </span>
                  <span className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                    {session.currency.toUpperCase()}{" "}
                    {session.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-6 sm:p-8 space-y-5">
              <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-4 sm:p-5">
                <div className="flex items-start gap-3">
                  <div className="h-10 w-10 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                    <Clock className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-amber-950">
                      This usually takes about {reviewEta} minutes
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-amber-900/80">
                      Keep this page open and it will update automatically. You can also safely close
                      the tab — your receipt will be emailed once the merchant approves the payment.
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    M-Pesa confirmation code
                  </span>
                  <div className="mt-1.5 flex items-center gap-2">
                    <ReceiptText className="h-4 w-4 text-slate-400 shrink-0" />
                    <span className="font-mono text-base font-black tracking-wide text-slate-950 truncate">
                      {reviewCode || "Submitted"}
                    </span>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Submitted
                  </span>
                  <div className="mt-1.5 flex items-center gap-2">
                    <Clock className="h-4 w-4 text-slate-400 shrink-0" />
                    <span className="text-sm font-semibold text-slate-900">
                      {reviewSubmittedAt || "Just now"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                      <CheckCircle2 className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900">Confirmation code received</p>
                      <p className="text-[11px] text-slate-500">Submitted by you</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wide text-emerald-700">
                    Done
                  </span>
                </div>

                <div className="my-3 ml-4 h-6 border-l-2 border-dashed border-slate-200" />

                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                      <Loader2 className="h-4 w-4 animate-spin" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900">Merchant verification</p>
                      <p className="text-[11px] text-slate-500">
                        Matching the code against the M-Pesa statement
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wide text-amber-700">
                    In progress
                  </span>
                </div>

                <div className="my-3 ml-4 h-6 border-l-2 border-dashed border-slate-200" />

                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center shrink-0">
                      <ReceiptText className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-500">Payment receipt</p>
                      <p className="text-[11px] text-slate-400">Issued automatically after approval</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                    Next
                  </span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => refreshStatus()}
                  disabled={statusRefreshing}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 px-5 py-3 text-xs font-bold text-white transition disabled:opacity-60"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${statusRefreshing ? "animate-spin" : ""}`} />
                  <span>{statusRefreshing ? "Checking..." : "Check approval status"}</span>
                </button>

                <a
                  href={session.cancelRedirectUrl || session.cancelUrl || undefined}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Return to {session.appName}</span>
                </a>
              </div>

              <div className="flex items-start gap-2 rounded-lg bg-slate-50 border border-slate-200 p-3 text-[11px] text-slate-500">
                <KeyRound className="h-3.5 w-3.5 shrink-0 mt-0.5 text-slate-400" />
                <span>
                  Checkout reference <span className="font-mono text-slate-700">{session.id}</span>.
                  Only the M-Pesa confirmation code you submitted is used for verification.
                </span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* ================================================================= */
        /* 3. STATE: FULL-BLEED 2-COLUMN HOSTED CHECKOUT (Stripe-Caliber)    */
        /* ================================================================= */
        <div className="min-h-screen w-full flex flex-col lg:flex-row">
          {/* --------------------------------------------------------------- */}
          {/* MOBILE TOP BAR (Only visible on screens under 1024px)           */}
          {/* --------------------------------------------------------------- */}
          <div className="lg:hidden border-b border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                {session.brandLogoUrl ? (
                  <img
                    src={session.brandLogoUrl}
                    alt={session.appName}
                    className="h-8 w-8 rounded-md object-contain border border-slate-200 bg-white p-0.5 shrink-0"
                  />
                ) : (
                  <div className="h-8 w-8 rounded-md bg-slate-900 text-white flex items-center justify-center font-bold text-xs shrink-0">
                    {session.appName.substring(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <span className="text-xs font-bold text-slate-900 truncate">{session.appName}</span>
                    <CheckCircle2 className="h-3 w-3 text-emerald-600 shrink-0" />
                  </div>
                  <span className="text-[10px] text-slate-500 font-medium">Verified Checkout</span>
                </div>
              </div>

              <div className="text-right">
                <span className="text-[10px] uppercase font-semibold text-slate-400 block">Due Now</span>
                <span className="text-sm font-black text-slate-950">
                  {session.currency.toUpperCase()} {session.amount.toFixed(2)}
                </span>
              </div>
            </div>

            {/* Mobile Order Summary Toggle */}
            <button
              type="button"
              onClick={() => setMobileSummaryOpen(!mobileSummaryOpen)}
              className="mt-3 w-full flex items-center justify-between text-xs font-semibold text-slate-600 hover:text-slate-900 pt-2 border-t border-slate-200/80"
            >
              <span>{mobileSummaryOpen ? "Hide order details" : "Show order details"}</span>
              {mobileSummaryOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>

            {mobileSummaryOpen && (
              <div className="mt-3 p-3 bg-white rounded-lg border border-slate-200 text-xs space-y-2">
                <div className="flex justify-between text-slate-700">
                  <span>Description:</span>
                  <span className="font-semibold text-slate-900">{session.description || "General Purchase"}</span>
                </div>
                <div className="flex justify-between text-slate-500 text-[11px] font-mono">
                  <span>Session Ref:</span>
                  <span>{session.id.substring(0, 16)}...</span>
                </div>
                {session.customerName && (
                  <div className="flex justify-between text-slate-600 text-xs">
                    <span>Customer:</span>
                    <span className="font-medium text-slate-900">{session.customerName}</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* --------------------------------------------------------------- */}
          {/* LEFT HALF: ORDER SUMMARY & AMOUNT DUE (FIXED / STICKY ON DESKTOP) */}
          {/* --------------------------------------------------------------- */}
          <aside className="hidden lg:flex w-full lg:w-1/2 lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto bg-slate-50 border-r border-slate-200/80 p-8 sm:p-12 lg:p-14 xl:p-16 flex-col justify-between select-none">
            <div className="max-w-md w-full ml-auto space-y-7">
              {/* Back to Store Link */}
              <a
                href={session.cancelRedirectUrl || session.cancelUrl || undefined}
                className="group inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-slate-900 transition"
              >
                <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
                <span>Return to {session.appName}</span>
              </a>

              {/* Merchant Profile */}
              <div className="flex items-center gap-3.5">
                {session.brandLogoUrl ? (
                  <img
                    src={session.brandLogoUrl}
                    alt={session.appName}
                    className="h-12 w-12 rounded-lg object-contain border border-slate-200 bg-white p-1 shrink-0 shadow-2xs"
                  />
                ) : (
                  <div className="h-12 w-12 rounded-lg bg-slate-900 text-white flex items-center justify-center font-bold text-sm shrink-0 shadow-2xs">
                    {session.appName.substring(0, 2).toUpperCase()}
                  </div>
                )}
                <div>
                  <div className="flex items-center gap-1.5">
                    <h2 className="text-base font-extrabold text-slate-900">{session.appName}</h2>
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  </div>
                  <p className="text-xs text-slate-500 font-medium">Verified Merchant &bull; Direct Settlement</p>
                </div>
              </div>

              {/* Fixed Amount Due Hero Card */}
              <div className="border border-slate-200/90 rounded-xl bg-white p-6 shadow-2xs space-y-3">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                  Amount Due
                </span>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl sm:text-4xl font-black text-slate-950 tracking-tight">
                    {session.currency.toUpperCase()}{" "}
                    {session.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                </div>

                {/* Conversion Equivalent Pill */}
                {isUsd ? (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
                    <MpesaLogo className="h-3 w-auto" />
                    <span>M-Pesa Equivalent: &asymp; KES {mpesaKesEquivalent.toLocaleString()}</span>
                  </div>
                ) : (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-blue-50 border border-blue-200 text-xs font-semibold text-blue-900">
                    <CreditCard className="h-3 w-3 text-paypal-blue" />
                    <span>PayPal / Card Equivalent: &asymp; ${paypalUsdEquivalent.toFixed(2)} USD</span>
                  </div>
                )}

                <p className="text-[10px] text-slate-400 font-medium pt-0.5">
                  Guaranteed FX rate locked for this checkout session &bull; Direct settlement via Safaricom & PayPal
                </p>
              </div>

              {/* Order Ledger Card */}
              <div className="border border-slate-200/90 rounded-xl bg-white p-5 shadow-2xs space-y-3 text-xs">
                <div className="flex justify-between items-start py-1.5 border-b border-slate-100">
                  <span className="text-slate-500 font-medium">Order Description</span>
                  <span className="font-semibold text-slate-900 text-right max-w-[200px] truncate">
                    {session.description || "Merchant Purchase"}
                  </span>
                </div>

                <div className="flex justify-between items-center py-1.5 border-b border-slate-100 font-mono text-[11px]">
                  <span className="text-slate-500 font-sans">Session Reference</span>
                  <div className="flex items-center gap-1 text-slate-700">
                    <span>{session.id.substring(0, 18)}...</span>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(session.id, "session")}
                      className="text-slate-400 hover:text-slate-800"
                      title="Copy Session ID"
                    >
                      {copiedKey === "session" ? (
                        <Check className="h-3 w-3 text-emerald-600" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                    </button>
                  </div>
                </div>

                {session.customerName && (
                  <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
                    <span className="text-slate-500 font-medium">Customer</span>
                    <span className="font-semibold text-slate-900">{session.customerName}</span>
                  </div>
                )}

                {session.customerEmail && (
                  <div className="flex justify-between items-center py-1.5">
                    <span className="text-slate-500 font-medium">Receipt Email</span>
                    <span className="font-semibold text-slate-900">{session.customerEmail}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Security Seals (Stationary at bottom of left column) */}
            <div className="max-w-md w-full ml-auto pt-6 border-t border-slate-200/80 text-xs text-slate-500 space-y-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                <span className="font-semibold text-slate-700">256-Bit SSL Encrypted Payment Session</span>
              </div>
              <p className="text-[11px] leading-relaxed text-slate-500">
                Direct settlement telemetry. Funds are routed directly to the merchant without intermediate escrow holds.
              </p>
            </div>
          </aside>

          {/* --------------------------------------------------------------- */}
          {/* RIGHT HALF: PAYMENT CONTROLLER (INDEPENDENTLY SCROLLABLE)       */}
          {/* --------------------------------------------------------------- */}
          <main className="w-full lg:w-1/2 min-h-screen bg-white p-6 sm:p-10 lg:p-14 xl:p-16 flex flex-col justify-between overflow-y-auto">
            <div className="max-w-md w-full mr-auto space-y-6">
              {/* Compact logo-only channel selector with a sliding indicator */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">
                    Choose payment method
                  </h3>
                  <div className="hidden sm:flex items-center gap-1.5 text-[10px] text-slate-400 font-semibold">
                    <Lock className="h-3 w-3" />
                    <span>Secure checkout</span>
                  </div>
                </div>

                <div
                  className="relative grid grid-cols-2 gap-2 rounded-2xl bg-slate-100/90 p-1.5 ring-1 ring-slate-200/70"
                  role="tablist"
                  aria-label="Payment method"
                >
                  <span
                    aria-hidden="true"
                    className={`absolute top-1.5 bottom-1.5 rounded-xl bg-white shadow-sm ring-1 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      activeTab === "mpesa"
                        ? "ring-emerald-500/30"
                        : "ring-paypal-blue/30"
                    }`}
                    style={{
                      left: "0.375rem",
                      width: "calc(50% - 0.625rem)",
                      transform:
                        activeTab === "paypal"
                          ? "translateX(calc(100% + 0.5rem))"
                          : "translateX(0)",
                    }}
                  />

                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === "mpesa"}
                    aria-label="Pay with Safaricom M-Pesa"
                    onClick={() => {
                      setActiveTab("mpesa");
                      setError(null);
                    }}
                    className="relative z-10 h-11 sm:h-12 rounded-xl flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40 transition"
                  >
                    <MpesaLogo
                      className={`h-4.5 sm:h-5 w-auto transition-all duration-300 ${
                        activeTab === "mpesa"
                          ? "opacity-100 scale-100"
                          : "opacity-45 grayscale scale-95"
                      }`}
                    />
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === "paypal"}
                    aria-label="Pay with PayPal or card"
                    onClick={() => {
                      setActiveTab("paypal");
                      setError(null);
                      setPaypalError(null);
                    }}
                    className="relative z-10 h-11 sm:h-12 rounded-xl flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-paypal-blue/40 transition"
                  >
                    <PayPalLogo
                      className={`h-4.5 sm:h-5 w-auto transition-all duration-300 ${
                        activeTab === "paypal"
                          ? "opacity-100 scale-100"
                          : "opacity-45 grayscale scale-95"
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* Notification / Error Callout */}
              {error && (
                <div className="flex items-start gap-2.5 rounded-lg bg-rose-50 border border-rose-200 p-3.5 text-xs text-rose-700">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {/* ------------------------------------------------------------- */}
              {/* TAB 1: SAFARICOM M-PESA                                       */}
              {/* ------------------------------------------------------------- */}
              {activeTab === "mpesa" && (
                <div className="space-y-4">
                  {stkPromptSent ? (
                    <div className="border border-emerald-300 bg-emerald-50/70 rounded-xl p-6 text-center space-y-4 shadow-2xs">
                      <div className="relative mx-auto w-12 h-12 flex items-center justify-center">
                        <div className="absolute inset-0 rounded-full bg-emerald-200 animate-ping opacity-60"></div>
                        <div className="relative h-12 w-12 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-sm">
                          <Smartphone className="h-6 w-6" />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <h4 className="text-sm font-bold text-emerald-950">
                          SIM Prompt Dispatched to Mobile
                        </h4>
                        <p className="text-xs text-slate-700 leading-relaxed max-w-xs mx-auto">
                          Check your phone screen for the prompt of{" "}
                          <strong className="text-slate-950 font-bold">
                            KES {mpesaKesEquivalent.toLocaleString()}
                          </strong>
                          . Enter your M-Pesa PIN to complete checkout.
                        </p>
                      </div>

                      <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-white border border-emerald-200 rounded-full text-xs font-mono font-bold text-emerald-800 shadow-2xs">
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-600" />
                        <span>
                          {countdown > 0
                            ? `Awaiting PIN on ${phone} (${countdown}s)`
                            : "Still confirming with Safaricom..."}
                        </span>
                      </div>

                      <div className="pt-2 flex items-center justify-center gap-3 text-xs">
                        <button
                          type="button"
                          onClick={() => handleMpesaStkPush()}
                          disabled={isStkTriggering}
                          className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 font-semibold shadow-2xs transition"
                        >
                          Resend Prompt
                        </button>
                        <button
                          type="button"
                          onClick={() => setStkPromptSent(false)}
                          className="text-slate-600 hover:text-slate-900 underline font-medium"
                        >
                          Use another number
                        </button>
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={handleMpesaStkPush} className="space-y-4">
                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-800">
                          M-Pesa Mobile Number
                        </label>

                        <div className="relative flex items-center">
                          <div className="absolute left-3 flex items-center gap-1.5 pointer-events-none text-slate-500 font-semibold text-xs border-r border-slate-200 pr-2">
                            <span>🇰🇪 +254</span>
                          </div>
                          <input
                            type="tel"
                            required
                            placeholder="0740841168 or 0110..."
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            className="w-full rounded-xl border border-slate-300 bg-white pl-24 pr-4 py-3 text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:border-[#008738] focus:outline-none focus:ring-1 focus:ring-[#008738] transition"
                          />
                        </div>

                        {session.customerPhone && session.customerPhone !== phone && (
                          <button
                            type="button"
                            onClick={() => setPhone(session.customerPhone!)}
                            className="text-[11px] text-slate-500 hover:text-slate-800 hover:underline block pt-0.5"
                          >
                            Use pre-filled: {session.customerPhone}
                          </button>
                        )}

                        <p className="text-[11px] text-slate-500 leading-relaxed">
                          You will receive an instant SIM prompt on your phone for KES {mpesaKesEquivalent.toLocaleString()}.
                        </p>
                      </div>

                      <button
                        type="submit"
                        disabled={isStkTriggering}
                        className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#008738] hover:bg-[#00732f] px-5 py-3.5 text-sm font-bold text-white transition disabled:opacity-60 shadow-sm active:scale-[0.99]"
                      >
                        {isStkTriggering ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>Triggering SIM Prompt...</span>
                          </>
                        ) : (
                          <>
                            <span>Send M-Pesa Prompt &bull; KES {mpesaKesEquivalent.toLocaleString()}</span>
                            <ArrowRight className="h-4 w-4" />
                          </>
                        )}
                      </button>
                    </form>
                  )}

                  {/* Manual Lipa na M-Pesa Guide (Dynamically displaying Till Number or Paybill) */}
                  <div className="pt-2 border-t border-slate-200">
                    <button
                      type="button"
                      onClick={() => setShowManualMpesa(!showManualMpesa)}
                      className="w-full flex items-center justify-between text-left text-xs font-semibold text-slate-600 hover:text-slate-900 py-1.5 transition"
                    >
                      <span>Can&apos;t receive prompt? Pay manually with Lipa na M-Pesa</span>
                      {showManualMpesa ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                    </button>

                    {showManualMpesa && (
                      <div className="mt-2.5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs space-y-3 text-slate-800">
                        <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
                          <span className="font-bold text-slate-900">Lipa na M-Pesa Instructions</span>
                          <span className="text-[10px] font-mono font-semibold text-emerald-800 bg-emerald-100/70 px-2 py-0.5 rounded">
                            {isTill ? "Buy Goods / Till" : "Pay Bill"}
                          </span>
                        </div>

                        <div className="space-y-2 text-[11px] leading-relaxed">
                          {isTill ? (
                            <>
                              <p>1. Open SIM Toolkit or M-Pesa App &rarr; <strong>Lipa na M-Pesa</strong> &rarr; <strong>Buy Goods and Services</strong></p>
                              
                              <div className="flex items-center justify-between bg-white border border-slate-200 rounded-lg p-2.5">
                                <div>
                                  <span className="text-slate-500 block text-[10px] font-semibold uppercase">Till Number</span>
                                  <strong className="font-mono text-sm text-slate-950 font-bold">
                                    {manualNumberToDisplay}
                                  </strong>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => copyToClipboard(manualNumberToDisplay, "till")}
                                  className="px-2.5 py-1 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded border border-slate-300 transition"
                                >
                                  {copiedKey === "till" ? "Copied" : "Copy Till"}
                                </button>
                              </div>
                            </>
                          ) : (
                            <>
                              <p>1. Open SIM Toolkit or M-Pesa App &rarr; <strong>Lipa na M-Pesa</strong> &rarr; <strong>Pay Bill</strong></p>
                              
                              <div className="flex items-center justify-between bg-white border border-slate-200 rounded-lg p-2.5">
                                <div>
                                  <span className="text-slate-500 block text-[10px] font-semibold uppercase">Business Number</span>
                                  <strong className="font-mono text-sm text-slate-950 font-bold">
                                    {manualNumberToDisplay}
                                  </strong>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => copyToClipboard(manualNumberToDisplay, "paybill")}
                                  className="px-2.5 py-1 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded border border-slate-300 transition"
                                >
                                  {copiedKey === "paybill" ? "Copied" : "Copy Business No"}
                                </button>
                              </div>

                              <div className="flex items-center justify-between bg-white border border-slate-200 rounded-lg p-2.5">
                                <div>
                                  <span className="text-slate-500 block text-[10px] font-semibold uppercase">Account Number</span>
                                  <strong className="font-mono text-xs text-slate-950 font-bold">
                                    {session.appName || session.id.substring(0, 10)}
                                  </strong>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => copyToClipboard(session.appName || session.id.substring(0, 10), "account")}
                                  className="px-2.5 py-1 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded border border-slate-300 transition"
                                >
                                  {copiedKey === "account" ? "Copied" : "Copy Account"}
                                </button>
                              </div>
                            </>
                          )}

                          <div className="flex items-center justify-between bg-white border border-slate-200 rounded-lg p-2.5">
                            <div>
                              <span className="text-slate-500 block text-[10px] font-semibold uppercase">Exact Amount (KES)</span>
                              <strong className="font-mono text-sm text-slate-950 font-bold">
                                {mpesaKesEquivalent}
                              </strong>
                            </div>
                            <button
                              type="button"
                              onClick={() => copyToClipboard(String(mpesaKesEquivalent), "amount")}
                              className="px-2.5 py-1 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded border border-slate-300 transition"
                            >
                              {copiedKey === "amount" ? "Copied" : "Copy Amount"}
                            </button>
                          </div>

                          <p className="text-slate-500 pt-1 text-[10px]">
                            Enter your PIN and press Send. Then copy the full M-Pesa confirmation code
                            from the SMS and submit it below for merchant verification.
                          </p>
                        </div>

                        <form
                          onSubmit={handleManualConfirm}
                          className="mt-3 pt-3 border-t border-slate-200 space-y-2.5"
                        >
                          <div>
                            <label
                              htmlFor="manual-mpesa-code"
                              className="block text-[11px] font-bold text-slate-900"
                            >
                              Already paid? Enter your full M-Pesa confirmation code
                            </label>
                            <p className="mt-0.5 text-[10px] text-slate-500 leading-relaxed">
                              Find it in the SMS from M-Pesa (for example{" "}
                              <span className="font-mono font-semibold">SFJ8K2LM9Q</span>). The
                              merchant will verify it and approve your payment, usually within 15
                              minutes.
                            </p>
                          </div>

                          <div className="flex flex-col sm:flex-row gap-2">
                            <input
                              id="manual-mpesa-code"
                              type="text"
                              inputMode="text"
                              autoComplete="off"
                              spellCheck={false}
                              value={manualCode}
                              onChange={(e) => {
                                setManualCode(e.target.value.toUpperCase());
                                setManualError(null);
                              }}
                              placeholder="Full confirmation code"
                              className="flex-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-mono text-sm font-bold uppercase tracking-wide text-slate-900 placeholder:font-sans placeholder:font-medium placeholder:normal-case placeholder:tracking-normal placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600 transition"
                            />
                            <button
                              type="submit"
                              disabled={manualSubmitting || !manualCode.trim()}
                              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 px-4 py-2.5 text-xs font-bold text-white transition disabled:opacity-50 shrink-0"
                            >
                              {manualSubmitting ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <ShieldCheck className="h-3.5 w-3.5" />
                              )}
                              <span>{manualSubmitting ? "Submitting..." : "Submit for approval"}</span>
                            </button>
                          </div>

                          {manualError && (
                            <p className="flex items-start gap-1.5 text-[11px] font-medium text-rose-700">
                              <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                              <span>{manualError}</span>
                            </p>
                          )}
                        </form>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ------------------------------------------------------------- */}
              {/* TAB 2: CREDIT / DEBIT CARDS & PAYPAL                          */}
              {/* ------------------------------------------------------------- */}
              {activeTab === "paypal" && (
                <div className="space-y-4">
                  {/* Accepted Card Badges Banner */}
                  <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-xl p-3">
                    <div className="flex items-center gap-2">
                      <PayPalLogo className="h-4 w-auto" />
                      <span className="text-slate-300">|</span>
                      <span className="text-xs font-semibold text-slate-700">Cards Accepted</span>
                    </div>
                    <CardBrandIcons />
                  </div>

                  {redirecting ? (
                    <div className="py-12 text-center space-y-3 bg-slate-50 border border-slate-200 rounded-xl">
                      <Loader2 className="h-8 w-8 text-slate-800 animate-spin mx-auto" />
                      <p className="text-sm font-bold text-slate-900">
                        Authorizing payment with PayPal...
                      </p>
                      <p className="text-xs text-slate-500">Please do not refresh or close this window.</p>
                    </div>
                  ) : paypalError ? (
                    <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-3">
                      <div className="flex items-start gap-2.5">
                        <AlertCircle className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
                        <div className="text-xs text-amber-950 space-y-1">
                          <span className="font-bold block">Payment System Notice</span>
                          <p className="leading-relaxed">
                            {paypalError.includes("RESTRICTED")
                              ? "The merchant's PayPal account is currently undergoing routine verification. You can complete your purchase instantly using Safaricom M-Pesa."
                              : paypalError}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setPaypalError(null);
                            setTimeout(renderPayPalButtons, 150);
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-slate-800 text-xs font-bold hover:bg-slate-50 shadow-2xs transition"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Retry PayPal</span>
                        </button>

                        {session.mpesaEnabled && (
                          <button
                            type="button"
                            onClick={() => {
                              setActiveTab("mpesa");
                              setPaypalError(null);
                            }}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#008738] hover:bg-[#00732f] text-white text-xs font-bold transition shadow-xs"
                          >
                            <span>Pay with M-Pesa</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ) : session.paypalClientId ? (
                    <div className="space-y-3">
                      {/* Currency notice */}
                      {!isUsd && (
                        <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-center">
                          Billed in USD as approx. <strong className="text-slate-950">${paypalUsdEquivalent.toFixed(2)} USD</strong> (converted from KES {session.amount.toLocaleString()}).
                        </div>
                      )}

                      {paypalInitializing && (
                        <div className="py-6 text-center flex items-center justify-center gap-2 text-xs text-slate-500">
                          <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
                          <span>Loading secure card and PayPal fields...</span>
                        </div>
                      )}

                      {/* Main PayPal SDK Button & Hosted Card Container */}
                      <div
                        ref={paypalContainerRef}
                        className="w-full min-h-[160px] overflow-hidden"
                      />
                    </div>
                  ) : (
                    <div className="border border-dashed border-slate-300 rounded-xl p-8 text-center space-y-3">
                      <p className="text-xs text-slate-600">
                        PayPal and card payments are not configured for this application.
                      </p>
                      {session.mpesaEnabled && (
                        <button
                          type="button"
                          onClick={() => setActiveTab("mpesa")}
                          className="text-xs font-bold text-emerald-700 hover:underline inline-flex items-center gap-1"
                        >
                          <span>Pay with Safaricom M-Pesa</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right Side Footer (Terms & Cancellation) */}
            <div className="max-w-md w-full mr-auto pt-8 border-t border-slate-100 text-center space-y-2">
              <a
                href={session.cancelRedirectUrl || session.cancelUrl || undefined}
                className="text-xs text-slate-500 hover:text-slate-800 transition block font-medium"
              >
                Cancel payment and return to {session.appName}
              </a>
              <div className="flex items-center justify-center gap-2 text-[11px] text-slate-400">
                <span>Whizpoint Encrypted Telemetry</span>
                <span>&bull;</span>
                <span className="flex items-center gap-1 font-semibold text-slate-600">
                  <Shield className="h-3 w-3 text-emerald-600" />
                  Zero Escrow
                </span>
              </div>
            </div>
          </main>
        </div>
      )}
    </div>
  );
}
