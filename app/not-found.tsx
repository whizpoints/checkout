import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Compass,
  Home,
  LayoutDashboard,
  LifeBuoy,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";

const destinations = [
  {
    href: "/",
    label: "Home",
    description: "Platform overview, payment rails and integration guides.",
    icon: Home,
    accent: "text-slate-900",
    surface: "bg-slate-100",
  },
  {
    href: "/docs",
    label: "Developer docs",
    description: "API reference, quickstart and SDK examples.",
    icon: BookOpen,
    accent: "text-paypal-blue",
    surface: "bg-blue-50",
  },
  {
    href: "/dashboard",
    label: "Merchant console",
    description: "Transactions, approvals, apps and webhook logs.",
    icon: LayoutDashboard,
    accent: "text-emerald-700",
    surface: "bg-emerald-50",
  },
  {
    href: "/contact",
    label: "Support",
    description: "Talk to the Whizpoint team on phone or WhatsApp.",
    icon: LifeBuoy,
    accent: "text-amber-700",
    surface: "bg-amber-50",
  },
];

export default function NotFound() {
  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col">
      <Navbar />

      <main className="relative flex-1 overflow-hidden">
        {/* Subtle background treatment */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, rgb(203 213 225 / 0.55) 1px, transparent 0)",
            backgroundSize: "26px 26px",
            maskImage:
              "linear-gradient(to bottom, black 0%, black 45%, transparent 88%)",
            WebkitMaskImage:
              "linear-gradient(to bottom, black 0%, black 45%, transparent 88%)",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 left-1/2 h-[420px] w-[620px] -translate-x-1/2 rounded-full bg-emerald-200/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 top-40 h-72 w-72 rounded-full bg-blue-200/30 blur-3xl"
        />

        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/90 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-600 shadow-2xs backdrop-blur">
              <Compass className="h-3.5 w-3.5 text-emerald-600" />
              <span>404 · Page not found</span>
            </div>

            <div className="relative mt-7 select-none" aria-hidden="true">
              <span className="block bg-gradient-to-b from-slate-300 via-slate-200 to-white bg-clip-text text-[112px] font-black leading-none tracking-[-0.08em] text-transparent sm:text-[168px]">
                404
              </span>
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-200 bg-white/90 text-slate-800 shadow-sm backdrop-blur sm:h-16 sm:w-16">
                  <Sparkles className="h-6 w-6 sm:h-7 sm:w-7" />
                </div>
              </div>
            </div>

            <h1 className="mt-5 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
              This page took a wrong turn.
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
              The link may be outdated, mistyped, or the checkout session has expired.
              Nothing has been charged. Pick a destination below and you will be back on track.
            </p>

            <div className="mt-7 flex flex-col items-center justify-center gap-2.5 sm:flex-row">
              <Link
                href="/"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-950 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-slate-800 sm:w-auto"
              >
                <Home className="h-4 w-4" />
                <span>Back to homepage</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/docs"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-800 transition hover:border-slate-400 hover:bg-slate-50 sm:w-auto"
              >
                <BookOpen className="h-4 w-4" />
                <span>Browse the docs</span>
              </Link>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[11px] font-semibold text-slate-500">
              <Link href="/login" className="inline-flex items-center gap-1 hover:text-slate-900">
                Sign in
                <ArrowUpRight className="h-3 w-3" />
              </Link>
              <Link href="/signup" className="inline-flex items-center gap-1 hover:text-slate-900">
                Create account
                <ArrowUpRight className="h-3 w-3" />
              </Link>
              <Link href="/legal/security" className="inline-flex items-center gap-1 hover:text-slate-900">
                Security
                <ArrowUpRight className="h-3 w-3" />
              </Link>
              <Link href="/contact" className="inline-flex items-center gap-1 hover:text-slate-900">
                Contact
                <ArrowUpRight className="h-3 w-3" />
              </Link>
            </div>
          </div>

          {/* Quick destinations */}
          <div className="mx-auto mt-12 max-w-5xl sm:mt-14">
            <div className="mb-3 flex items-center justify-between px-1">
              <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500">
                Popular destinations
              </h2>
              <span className="hidden text-[11px] font-medium text-slate-400 sm:inline">
                Everything still works
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {destinations.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="group rounded-xl border border-slate-200 bg-white p-4 shadow-2xs transition duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-sm"
                  >
                    <div className="flex items-start justify-between">
                      <div
                        className={`flex h-9 w-9 items-center justify-center rounded-lg ${item.surface} ${item.accent}`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <ArrowUpRight className="h-4 w-4 text-slate-300 transition group-hover:text-slate-600" />
                    </div>
                    <h3 className="mt-3 text-sm font-bold text-slate-950">{item.label}</h3>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                      {item.description}
                    </p>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Trust strip */}
          <div className="mx-auto mt-10 max-w-5xl rounded-xl border border-slate-200 bg-slate-50/90 p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-emerald-700 ring-1 ring-slate-200">
                  <ShieldCheck className="h-4.5 w-4.5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-900">
                    Your payment details are never exposed on unknown pages.
                  </p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">
                    Always open checkout links from the merchant you trust. Whizpoint never asks for
                    your M-Pesa PIN on a broken or expired page.
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-3 text-[10px] font-bold uppercase tracking-wide text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <LockKeyhole className="h-3.5 w-3.5 text-slate-400" />
                  AES-256
                </span>
                <span className="inline-flex items-center gap-1">
                  <Zap className="h-3.5 w-3.5 text-amber-500" />
                  M-Pesa
                </span>
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  PayPal
                </span>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
