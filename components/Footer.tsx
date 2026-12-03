import Link from "next/link";
import { WhizpointLogo } from "./Logos";
import { Phone, Mail, Globe, Shield, MessageCircle, ArrowUpRight } from "lucide-react";

export default function Footer() {
  return (
    <footer className="border-t border-slate-200/80 bg-surface text-navy-800">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-18">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-5">
          {/* Brand Info */}
          <div className="lg:col-span-2 space-y-4">
            <WhizpointLogo size={36} />
            <p className="max-w-sm text-xs leading-relaxed text-slate-600">
              Whizpoint Checkout is a high-performance multi-tenant hosted checkout and payment gateway platform. 
              Accept PayPal, Visa, Mastercard, and Safaricom M-Pesa Express directly in any web or mobile app in minutes.
            </p>
            <div className="flex items-center gap-3 pt-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-600/20">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                Gateways Operational
              </span>
              <span className="text-[11px] font-semibold text-slate-500">100% Up-time</span>
            </div>
          </div>

          {/* Product & Docs */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-navy-950">
              Product & Developers
            </h3>
            <ul className="mt-4 space-y-2.5 text-xs font-semibold text-slate-600">
              <li>
                <Link href="/#features" className="hover:text-paypal-blue transition">
                  Platform Features
                </Link>
              </li>
              <li>
                <Link href="/docs" className="hover:text-paypal-blue transition">
                  Developer Documentation
                </Link>
              </li>
              <li>
                <Link href="/docs#quickstart" className="hover:text-paypal-blue transition">
                  Quickstart Guide
                </Link>
              </li>
              <li>
                <Link href="/docs#sdk" className="hover:text-paypal-blue transition">
                  @whizpoint/checkout SDK
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="hover:text-paypal-blue transition flex items-center gap-1">
                  <span>Merchant Console</span>
                  <ArrowUpRight className="h-3 w-3 text-slate-400" />
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal & Compliance */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-navy-950">
              Legal & Compliance
            </h3>
            <ul className="mt-4 space-y-2.5 text-xs font-semibold text-slate-600">
              <li>
                <Link href="/legal/privacy" className="hover:text-paypal-blue transition">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/legal/terms" className="hover:text-paypal-blue transition">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link href="/legal/security" className="hover:text-paypal-blue transition">
                  Security & AES-256
                </Link>
              </li>
              <li>
                <Link href="/legal/cookies" className="hover:text-paypal-blue transition">
                  Cookie Policy
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact & Support */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-navy-950">
              Contact & Support
            </h3>
            <ul className="mt-4 space-y-3 text-xs text-slate-600">
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-paypal-blue shrink-0" />
                <a href="tel:+254740841168" className="hover:text-paypal-blue transition font-bold text-slate-800">
                  0740841168
                </a>
              </li>
              <li className="flex items-center gap-2">
                <MessageCircle className="h-4 w-4 text-mpesa-green shrink-0" />
                <a
                  href="https://wa.me/254740841168"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-mpesa-green transition font-bold text-slate-800"
                >
                  WhatsApp: +254 740 841 168
                </a>
              </li>
              <li className="flex items-center gap-2">
                <Globe className="h-4 w-4 text-slate-400 shrink-0" />
                <span className="font-mono text-[11px] text-slate-700">checkout.whizpoint.app</span>
              </li>
              <li className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-slate-400 shrink-0" />
                <span className="font-mono text-[11px] text-slate-700">checkout.whizpoint.app</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 border-t border-slate-200/80 pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
          <p>
            &copy; {new Date().getFullYear()} Whizpoint Solutions. All rights reserved. Whizpoint Checkout is a technical gateway wrapper.
          </p>
          <div className="flex items-center gap-6 font-medium">
            <span>AES-256-GCM Vault</span>
            <span>PCI Scope Reduction</span>
            <span>Brevo SMTP Relays</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
