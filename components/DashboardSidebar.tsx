"use client";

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
  Sparkles,
  LogOut,
  User,
  ArrowUpRight,
  BadgeCheck,
} from "lucide-react";

interface SidebarProps {
  user?: {
    email: string;
    fullName: string;
    companyName?: string;
  };
  onOpenTestModal?: () => void;
}

export default function DashboardSidebar({ user, onOpenTestModal }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  };

  const navItems = [
    { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
    { label: "Apps & API Keys", href: "/dashboard/apps", icon: Layers },
    { label: "Transactions", href: "/dashboard/transactions", icon: Receipt },
    { label: "Approvals", href: "/dashboard/approvals", icon: BadgeCheck },
    { label: "Webhook Logs", href: "/dashboard/webhooks", icon: Webhook },
    { label: "Settings", href: "/dashboard/settings", icon: Settings },
  ];

  return (
    <aside className="hidden lg:flex w-64 border-r border-slate-200/80 bg-white flex-col justify-between shrink-0 select-none sticky top-0 h-screen z-20">
      <div>
        {/* Brand Header */}
        <div className="h-18 flex items-center px-6 border-b border-slate-100">
          <Link href="/dashboard" className="transition hover:opacity-90">
            <WhizpointLogo size={32} />
          </Link>
        </div>

        {/* Quick Test Button */}
        {onOpenTestModal && (
          <div className="p-4 border-b border-slate-100/80">
            <button
              type="button"
              onClick={onOpenTestModal}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200/60 px-3.5 py-2.5 text-xs font-bold text-paypal-blue hover:from-blue-100 hover:to-indigo-100 transition shadow-2xs active:scale-98"
            >
              <Sparkles className="h-4 w-4" />
              <span>Test Hosted Checkout</span>
            </button>
          </div>
        )}

        {/* Navigation Links */}
        <nav className="p-4 space-y-1.5">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition ${
                  isActive
                    ? "bg-slate-100 text-paypal-blue shadow-2xs font-extrabold"
                    : "text-slate-600 hover:bg-slate-50 hover:text-navy-950"
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? "text-paypal-blue" : "text-slate-400"
                  }`}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Developer Portal Section */}
        <div className="px-4 pt-4 border-t border-slate-100">
          <p className="px-3.5 text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-2">
            Developer Console
          </p>
          <Link
            href="/docs"
            className="flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50 hover:text-navy-950 transition"
          >
            <div className="flex items-center gap-3">
              <BookOpen className="h-4 w-4 text-slate-400" />
              <span>API & SDK Docs</span>
            </div>
            <ArrowUpRight className="h-3 w-3 text-slate-400" />
          </Link>
        </div>
      </div>

      {/* User Footer */}
      <div className="p-4 border-t border-slate-200/80 bg-slate-50/60">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="h-8.5 w-8.5 rounded-full bg-white border border-slate-200 text-slate-700 flex items-center justify-center font-bold text-xs shrink-0 shadow-2xs">
              <User className="h-4 w-4 text-slate-600" />
            </div>
            <div className="overflow-hidden">
              <p className="text-xs font-bold text-navy-900 truncate">
                {user?.fullName || "Merchant"}
              </p>
              <p className="text-[11px] font-medium text-slate-500 truncate">{user?.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Log Out"
            className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition shrink-0"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
