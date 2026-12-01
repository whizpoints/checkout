"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { WhizpointLogo } from "./Logos";
import { ArrowRight, Menu, X, ArrowUpRight } from "lucide-react";

export default function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 8);
    };
    window.addEventListener("scroll", handleScroll);

    if (document.cookie.includes("whiz_session")) {
      setIsLoggedIn(true);
    }

    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <>
      <header
        className={`sticky top-0 z-50 transition-colors duration-150 ${
          isScrolled || mobileMenuOpen
            ? "bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-2xs"
            : "bg-white border-b border-slate-200/80"
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8 h-16">
          <div className="flex items-center gap-8">
            <Link href="/" className="transition hover:opacity-90">
              <WhizpointLogo size={30} />
            </Link>
            <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-slate-600">
              <Link href="/#features" className="hover:text-slate-950 transition">
                Architecture
              </Link>
              <Link href="/#how-it-works" className="hover:text-slate-950 transition">
                Workflow
              </Link>
              <Link href="/docs" className="hover:text-slate-950 transition">
                API Docs
              </Link>
              <Link href="/contact" className="hover:text-slate-950 transition">
                Support
              </Link>
            </nav>
          </div>

          <div className="hidden md:flex items-center gap-2.5">
            {isLoggedIn ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition"
              >
                <span>Merchant Console</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-md px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-slate-950 hover:bg-slate-100 transition"
                >
                  Sign In
                </Link>
                <Link
                  href="/signup"
                  className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 transition"
                >
                  <span>Register Account</span>
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </>
            )}
          </div>

          {/* Mobile Navigation Trigger */}
          <div className="flex items-center gap-2 md:hidden">
            {isLoggedIn ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1 rounded bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white"
              >
                <span>Console</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            ) : (
              <Link
                href="/signup"
                className="inline-flex items-center gap-1 rounded bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white"
              >
                <span>Sign Up</span>
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="rounded p-1.5 text-slate-700 hover:bg-slate-100 transition"
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-b border-slate-200 bg-white px-4 pt-2 pb-5 space-y-2.5 shadow-md">
            <nav className="space-y-1 text-xs font-semibold text-slate-700">
              <Link
                href="/#features"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-between p-2 rounded hover:bg-slate-50"
              >
                <span>Architecture & Rails</span>
                <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
              </Link>
              <Link
                href="/#how-it-works"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-between p-2 rounded hover:bg-slate-50"
              >
                <span>Workflow & Integration</span>
                <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
              </Link>
              <Link
                href="/docs"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-between p-2 rounded hover:bg-slate-50"
              >
                <span>API Documentation & SDK</span>
                <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
              </Link>
              <Link
                href="/contact"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-between p-2 rounded hover:bg-slate-50"
              >
                <span>Support Line: 0740841168</span>
                <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
              </Link>
            </nav>

            <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
              {isLoggedIn ? (
                <Link
                  href="/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center rounded bg-slate-900 py-2.5 text-xs font-semibold text-white"
                >
                  Open Merchant Console
                </Link>
              ) : (
                <>
                  <Link
                    href="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full text-center rounded border border-slate-300 bg-white py-2 text-xs font-semibold text-slate-800"
                  >
                    Merchant Sign In
                  </Link>
                  <Link
                    href="/signup"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full text-center rounded bg-slate-900 py-2.5 text-xs font-semibold text-white"
                  >
                    Create Merchant Account
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>
    </>
  );
}
