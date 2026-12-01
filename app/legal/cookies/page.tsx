import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Cookie, ShieldCheck, CheckCircle2, Lock, Info } from "lucide-react";
import Link from "next/link";

export default function CookiesPage() {
  return (
    <div className="min-h-screen bg-white text-navy-900 selection:bg-brand-100 flex flex-col justify-between">
      <Navbar />

      <main className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-16 flex-1">
        {/* Header Banner */}
        <div className="border-b border-slate-200/80 pb-8 space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-paypal-blue ring-1 ring-paypal-blue/20">
            <Cookie className="h-3.5 w-3.5" />
            <span>Transparency & Device Storage</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-navy-950">
            Cookie & Local Storage Policy
          </h1>
          <p className="text-xs text-slate-500">
            Strictly Minimal &bull; Zero Third-Party Advertising Trackers &bull; Last Revised: November 2026
          </p>
        </div>

        {/* Highlight Box */}
        <div className="mt-8 rounded-2xl border border-blue-200 bg-blue-50/50 p-6 space-y-3 text-xs leading-relaxed text-blue-950">
          <div className="flex items-center gap-2 font-black uppercase tracking-wider text-[11px] text-blue-900">
            <ShieldCheck className="h-4 w-4 text-paypal-blue shrink-0" />
            <span>Zero Third-Party Advertising or Retargeting Cookies</span>
          </div>
          <p>
            Whizpoint Checkout does <strong>not</strong> install third-party tracking pixels, cross-site behavioral analytics, or data-broker retargeting cookies. We use cookies exclusively for <strong>strictly essential authentication, cryptographic session security, and CSRF protection</strong>.
          </p>
        </div>

        {/* Content Body */}
        <div className="mt-12 space-y-12 text-xs sm:text-sm text-slate-700 leading-relaxed">
          {/* Section 1 */}
          <section id="section-1" className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold text-navy-950 flex items-center gap-2">
              <span className="text-paypal-blue">1.</span>
              <span>What Are Cookies & How We Use Them</span>
            </h2>
            <p className="text-slate-600">
              A cookie is a small data file stored on your browser or device when you navigate a website. At Whizpoint Checkout, cookies serve strictly functional and technical security purposes:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
              <li>Authenticating logged-in merchants and maintaining valid dashboard sessions.</li>
              <li>Preventing Cross-Site Request Forgery (CSRF) and replay attacks.</li>
              <li>Maintaining secure cryptographic handshakes between your browser and our backend APIs.</li>
            </ul>
          </section>

          {/* Section 2 */}
          <section id="section-2" className="space-y-3 pt-6 border-t border-slate-100">
            <h2 className="text-base sm:text-lg font-extrabold text-navy-950 flex items-center gap-2">
              <span className="text-paypal-blue">2.</span>
              <span>Comprehensive Inventory of Cookies Used</span>
            </h2>
            <p className="text-slate-600">
              The table below outlines all cookies set by Whizpoint Checkout across <code>checkout.whizpoint.app</code>:
            </p>
            <div className="overflow-x-auto pt-2">
              <table className="w-full text-left text-xs border border-slate-200 rounded-xl overflow-hidden">
                <thead className="bg-slate-50 border-b border-slate-200 text-navy-900 font-bold uppercase tracking-wider">
                  <tr>
                    <th className="p-3">Cookie Name</th>
                    <th className="p-3">Category</th>
                    <th className="p-3">Duration</th>
                    <th className="p-3">Security Flags</th>
                    <th className="p-3">Purpose</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  <tr>
                    <td className="p-3 font-mono font-bold text-navy-900">whiz_session</td>
                    <td className="p-3 text-paypal-blue font-bold">Strictly Essential</td>
                    <td className="p-3">7 Days</td>
                    <td className="p-3 font-mono text-[11px]">HttpOnly, Secure, SameSite=Lax</td>
                    <td className="p-3">
                      Stores encrypted JSON Web Token (JWT) identifying the authenticated merchant session.
                    </td>
                  </tr>
                  <tr>
                    <td className="p-3 font-mono font-bold text-navy-900">whiz_csrf</td>
                    <td className="p-3 text-emerald-700 font-bold">Security</td>
                    <td className="p-3">Session</td>
                    <td className="p-3 font-mono text-[11px]">HttpOnly, Secure, SameSite=Strict</td>
                    <td className="p-3">
                      Mitigates cross-site request forgery attacks on credential updates and API key generation.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* Section 3 */}
          <section id="section-3" className="space-y-3 pt-6 border-t border-slate-100">
            <h2 className="text-base sm:text-lg font-extrabold text-navy-950 flex items-center gap-2">
              <span className="text-paypal-blue">3.</span>
              <span>Hosted Checkout Pages (End-Customer Experience)</span>
            </h2>
            <p className="text-slate-600">
              When an end-consumer lands on a hosted checkout page (e.g., <code>checkout.whizpoint.app/c/:sessionId</code>):
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
              <li>
                Whizpoint Checkout does <strong>not</strong> install persistent tracking cookies on the customer&apos;s device.
              </li>
              <li>
                The checkout session is identified strictly via the URL parameter (<code>:sessionId</code>) and in-memory React state.
              </li>
              <li>
                PayPal&apos;s official JavaScript SDK may place essential security and anti-fraud cookies (e.g., to prevent automated carding or fraud) governed directly by PayPal&apos;s Privacy Policy.
              </li>
            </ul>
          </section>

          {/* Section 4 */}
          <section id="section-4" className="space-y-3 pt-6 border-t border-slate-100">
            <h2 className="text-base sm:text-lg font-extrabold text-navy-950 flex items-center gap-2">
              <span className="text-paypal-blue">4.</span>
              <span>Managing, Blocking & Disabling Cookies</span>
            </h2>
            <p className="text-slate-600">
              You can control cookies through your browser settings. However, because our cookies are strictly essential for authentication, disabling <code>whiz_session</code> will prevent you from logging in to your Merchant Console.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-slate-600 text-xs">
              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50">
                <strong>Google Chrome:</strong> Settings &gt; Privacy and Security &gt; Third-party cookies.
              </div>
              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50">
                <strong>Mozilla Firefox:</strong> Settings &gt; Privacy &amp; Security &gt; Cookies and Site Data.
              </div>
              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50">
                <strong>Apple Safari:</strong> Preferences &gt; Privacy &gt; Block all cookies.
              </div>
              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50">
                <strong>Microsoft Edge:</strong> Settings &gt; Cookies and site permissions.
              </div>
            </div>
          </section>

          {/* Section 5 */}
          <section id="section-5" className="space-y-3 pt-6 border-t border-slate-100">
            <h2 className="text-base sm:text-lg font-extrabold text-navy-950 flex items-center gap-2">
              <span className="text-paypal-blue">5.</span>
              <span>Policy Updates & Contact</span>
            </h2>
            <p className="text-slate-600">
              We may update this Cookie Policy from time to time to reflect operational or regulatory changes. The latest version will always be accessible at <code>checkout.whizpoint.app/legal/cookies</code>.
            </p>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1 text-xs">
              <div className="font-bold text-navy-950">Whizpoint Solutions Compliance & Security Desk</div>
              <div>Telephone: <a href="tel:+254740841168" className="text-paypal-blue font-bold">0740841168</a></div>
              <div>WhatsApp: <a href="https://wa.me/254740841168" className="text-mpesa-green font-bold">+254 740 841 168</a></div>
              <div>Email: <a href="mailto:billing@whizpoint.app" className="text-paypal-blue font-semibold">billing@whizpoint.app</a></div>
            </div>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
