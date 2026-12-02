"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { WhizpointLogo } from "./Logos";
import {
  LayoutDashboard,
  Layers,
  Receipt,
  Webhook,
  Settings,
  BookOpen,
  LogOut,
  User,
  ArrowUpRight,
  Menu,
  X,
  Shield,
  HelpCircle,
  PlayCircle,
  Link2,
  BadgeCheck,
} from "lucide-react";

interface DashboardShellProps {
  user?: {
    email: string;
    fullName: string;
    companyName?: string;
  };
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  onOpenTestModal?: () => void;
  maxWidth?: string;
  children: React.ReactNode;
}

export default function DashboardShell({
  user,
  title,
  subtitle,
  actions,
  onOpenTestModal,
  maxWidth = "max-w-7xl",
  children,
}: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  };

  const navItems = [
    { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
    { label: "Payment Links & QR", href: "/dashboard/payment-links", icon: Link2 },
    { label: "Apps & Credentials", href: "/dashboard/apps", icon: Layers },
    { label: "Transactions", href: "/dashboard/transactions", icon: Receipt },
    { label: "Approvals", href: "/dashboard/approvals", icon: BadgeCheck },
    { label: "Webhooks", href: "/dashboard/webhooks", icon: Webhook },
    { label: "Settings", href: "/dashboard/settings", icon: Settings },
  ];

  return (
    <div className="min-h-screen flex bg-slate-50/70 text-slate-900 selection:bg-slate-200">
      {/* ================================================================= */}
      {/* 1. DESKTOP SIDEBAR (Visible on lg and larger screens)            */}
      {/* ================================================================= */}
      <aside className="hidden lg:flex w-64 border-r border-slate-200 bg-white flex-col justify-between shrink-0 select-none sticky top-0 h-screen z-20">
        <div className="flex flex-col h-full overflow-y-auto">
          {/* Brand Header */}
          <div className="h-14 flex items-center justify-between px-5 border-b border-slate-200">
            <Link href="/dashboard" className="transition hover:opacity-90">
              <WhizpointLogo size={26} />
            </Link>
            <div className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-[10px] font-bold text-emerald-800">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-600"></span>
              <span>Live System</span>
            </div>
          </div>

          {/* Quick Test Button */}
          {onOpenTestModal && (
            <div className="p-3 border-b border-slate-100">
              <button
                type="button"
                onClick={onOpenTestModal}
                className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-white border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition shadow-2xs"
              >
                <PlayCircle className="h-4 w-4 text-emerald-600" />
                <span>Create Test Checkout</span>
              </button>
            </div>
          )}

          {/* Navigation Links */}
          <nav className="p-3 space-y-1 flex-1">
            <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Merchant Console
            </div>
            {navItems.map((item) => {
              const isActive =
                item.href === "/dashboard"
                  ? pathname === "/dashboard"
                  : pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-semibold transition ${
                    isActive
                      ? "bg-slate-900 text-white font-bold"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? "text-white" : "text-slate-400"
                    }`}
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}

            {/* Developer Resources Section */}
            <div className="pt-4 mt-3 border-t border-slate-100">
              <div className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                Developer Resources
              </div>
              <Link
                href="/docs"
                className="flex items-center justify-between px-3 py-2 rounded-md text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition"
              >
                <div className="flex items-center gap-2.5">
                  <BookOpen className="h-4 w-4 text-slate-400" />
                  <span>API & SDK Docs</span>
                </div>
                <ArrowUpRight className="h-3 w-3 text-slate-400" />
              </Link>
              <Link
                href="/contact"
                className="flex items-center justify-between px-3 py-2 rounded-md text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition"
              >
                <div className="flex items-center gap-2.5">
                  <HelpCircle className="h-4 w-4 text-slate-400" />
                  <span>Merchant Support</span>
                </div>
                <ArrowUpRight className="h-3 w-3 text-slate-400" />
              </Link>
            </div>
          </nav>

          {/* User Profile Footer */}
          <div className="p-3 border-t border-slate-200 bg-slate-50">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 overflow-hidden">
                <div className="h-7 w-7 rounded bg-white border border-slate-200 text-slate-700 flex items-center justify-center font-bold text-xs shrink-0">
                  <User className="h-3.5 w-3.5 text-slate-600" />
                </div>
                <div className="overflow-hidden">
                  <p className="text-xs font-semibold text-slate-900 truncate">
                    {user?.fullName || "Merchant"}
                  </p>
                  <p className="text-[10px] text-slate-500 truncate">
                    {user?.email || "merchant@store.com"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                title="Log Out"
                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition shrink-0"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* ================================================================= */}
      {/* 2. MOBILE DRAWER OVERLAY (Slide out on mobile screens)            */}
      {/* ================================================================= */}
      {mobileDrawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileDrawerOpen(false)}
          />

          {/* Drawer Panel */}
          <div className="relative w-[280px] max-w-[85vw] bg-white h-full flex flex-col justify-between shadow-xl z-10 animate-in slide-in-from-left duration-200">
            <div>
              {/* Drawer Header */}
              <div className="h-14 flex items-center justify-between px-4 border-b border-slate-200">
                <Link
                  href="/dashboard"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="transition hover:opacity-90"
                >
                  <WhizpointLogo size={24} />
                </Link>
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition"
                  aria-label="Close menu"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Quick Test in Drawer */}
              {onOpenTestModal && (
                <div className="p-3 border-b border-slate-100">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileDrawerOpen(false);
                      onOpenTestModal();
                    }}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-white border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-800"
                  >
                    <PlayCircle className="h-4 w-4 text-emerald-600" />
                    <span>Create Test Checkout</span>
                  </button>
                </div>
              )}

              {/* Navigation Items */}
              <nav className="p-3 space-y-1">
                <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Menu
                </div>
                {navItems.map((item) => {
                  const isActive =
                    item.href === "/dashboard"
                      ? pathname === "/dashboard"
                      : pathname.startsWith(item.href);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileDrawerOpen(false)}
                      className={`flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-semibold transition ${
                        isActive
                          ? "bg-slate-900 text-white font-bold"
                          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          isActive ? "text-white" : "text-slate-400"
                        }`}
                      />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}

                <div className="pt-3 mt-2 border-t border-slate-100 space-y-1">
                  <Link
                    href="/docs"
                    onClick={() => setMobileDrawerOpen(false)}
                    className="flex items-center justify-between px-3 py-2 rounded-md text-xs font-medium text-slate-600 hover:bg-slate-100"
                  >
                    <div className="flex items-center gap-2.5">
                      <BookOpen className="h-4 w-4 text-slate-400" />
                      <span>API Documentation</span>
                    </div>
                    <ArrowUpRight className="h-3 w-3 text-slate-400" />
                  </Link>
                  <Link
                    href="/contact"
                    onClick={() => setMobileDrawerOpen(false)}
                    className="flex items-center justify-between px-3 py-2 rounded-md text-xs font-medium text-slate-600 hover:bg-slate-100"
                  >
                    <div className="flex items-center gap-2.5">
                      <HelpCircle className="h-4 w-4 text-slate-400" />
                      <span>Support & Help</span>
                    </div>
                    <ArrowUpRight className="h-3 w-3 text-slate-400" />
                  </Link>
                </div>
              </nav>
            </div>

            {/* User Profile in Drawer */}
            <div className="p-3 border-t border-slate-200 bg-slate-50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 overflow-hidden">
                  <div className="h-7 w-7 rounded bg-white border border-slate-200 text-slate-700 flex items-center justify-center font-bold text-xs shrink-0">
                    <User className="h-3.5 w-3.5 text-slate-600" />
                  </div>
                  <div className="overflow-hidden">
                    <p className="text-xs font-semibold text-slate-900 truncate">
                      {user?.fullName || "Merchant"}
                    </p>
                    <p className="text-[10px] text-slate-500 truncate">
                      {user?.email || "merchant@store.com"}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Log Out"
                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition shrink-0"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* 3. MAIN CONTENT CONTAINER                                         */}
      {/* ================================================================= */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        {/* Mobile Top Header (lg:hidden) */}
        <header className="lg:hidden sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="p-1.5 -ml-1 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Link href="/dashboard">
              <WhizpointLogo size={24} />
            </Link>
          </div>

          <div className="flex items-center gap-2">
            {actions}
          </div>
        </header>

        {/* Desktop Top Header (hidden lg:flex) */}
        <header className="hidden lg:flex h-14 border-b border-slate-200 bg-white px-8 items-center justify-between sticky top-0 z-10">
          <div>
            <h1 className="text-sm font-bold text-slate-900 tracking-tight">
              {title}
            </h1>
            {subtitle && (
              <p className="text-xs text-slate-500">
                {subtitle}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            {actions}
          </div>
        </header>

        {/* Page Content Body */}
        <main className={`flex-1 p-3.5 sm:p-6 lg:p-8 pb-20 lg:pb-12 ${maxWidth} w-full mx-auto`}>
          {/* Mobile In-Page Title if not in mobile header */}
          <div className="lg:hidden mb-4 space-y-0.5">
            <h1 className="text-lg font-bold text-slate-900 tracking-tight">
              {title}
            </h1>
            {subtitle && (
              <p className="text-xs text-slate-500">
                {subtitle}
              </p>
            )}
          </div>

          {children}
        </main>
      </div>

      {/* ================================================================= */}
      {/* 4. MOBILE BOTTOM APP BAR (Fixed at bottom for thumb accessibility) */}
      {/* ================================================================= */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-14 bg-white border-t border-slate-200 flex items-center justify-around px-2 select-none">
        {navItems
          .filter((item) =>
            ["/dashboard", "/dashboard/transactions", "/dashboard/approvals", "/dashboard/settings"].includes(
              item.href
            )
          )
          .map((item) => {
          const isActive =
            item.href === "/dashboard"
              ? pathname === "/dashboard"
              : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center py-1 px-2 rounded text-[10px] font-semibold transition ${
                isActive ? "text-slate-950 font-bold" : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <Icon
                className={`h-4 w-4 mb-0.5 ${
                  isActive ? "text-slate-950" : "text-slate-400"
                }`}
              />
              <span>{item.label.split(" ")[0]}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
