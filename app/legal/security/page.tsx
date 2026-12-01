import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import {
  ShieldCheck,
  Lock,
  Key,
  Server,
  FileCheck2,
  Cpu,
  AlertTriangle,
  Bug,
} from "lucide-react";
import Link from "next/link";

export default function SecurityPage() {
  return (
    <div className="min-h-screen bg-white text-navy-900 selection:bg-brand-100 flex flex-col justify-between">
      <Navbar />

      <main className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-16 flex-1">
        {/* Header Banner */}
        <div className="border-b border-slate-200/80 pb-8 space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-paypal-blue ring-1 ring-paypal-blue/20">
            <Lock className="h-3.5 w-3.5" />
            <span>Cryptographic Architecture & Compliance</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-navy-950">
            Security, Cryptography & PCI Scope Reduction
          </h1>
          <p className="text-xs text-slate-500">
            Technical Specification &bull; SOC-2 Aligned Architecture &bull; Updated: November 2026
          </p>
        </div>

        {/* Security Overview Cards */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-slate-200 bg-surface p-5 space-y-2 shadow-2xs">
            <div className="flex items-center gap-2 text-paypal-blue font-bold text-xs uppercase tracking-wider">
              <Cpu className="h-4 w-4" />
              <span>AES-256-GCM Vault</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Every merchant secret (PayPal Client Secret, Daraja Passkey) is encrypted at rest using Galois/Counter Mode with 96-bit isolated IVs.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-surface p-5 space-y-2 shadow-2xs">
            <div className="flex items-center gap-2 text-emerald-600 font-bold text-xs uppercase tracking-wider">
              <Key className="h-4 w-4" />
              <span>HMAC-SHA256 Webhooks</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Outgoing HTTP POST events are signed cryptographically with constant-time validation to prevent replay attacks and tampering.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-surface p-5 space-y-2 shadow-2xs">
            <div className="flex items-center gap-2 text-purple-600 font-bold text-xs uppercase tracking-wider">
              <FileCheck2 className="h-4 w-4" />
              <span>PCI Scope: SAQ-A</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Credit card entries occur solely in PayPal&apos;s sandboxed iframes. Raw card numbers never touch merchant servers or our gateway.
            </p>
          </div>
        </div>

        {/* Deep Technical Content */}
        <div className="mt-12 space-y-12 text-xs sm:text-sm text-slate-700 leading-relaxed">
          {/* Section 1 */}
          <section id="section-1" className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold text-navy-950 flex items-center gap-2">
              <span className="text-paypal-blue">1.</span>
              <span>AES-256-GCM Credential Vaulting Architecture</span>
            </h2>
            <p className="text-slate-600">
              In a multi-tenant payment gateway, safeguarding merchant API credentials is paramount. Whizpoint Checkout enforces an envelope encryption model:
            </p>
            <div className="rounded-xl border border-slate-200 bg-slate-900 p-4 font-mono text-xs text-slate-200 overflow-x-auto space-y-1">
              <div>// High-Level Cryptographic Pipeline in lib/crypto.ts</div>
              <div className="text-emerald-400">cipher = crypto.createCipheriv(&apos;aes-256-gcm&apos;, MASTER_KEY, iv_96bit);</div>
              <div className="text-emerald-400">ciphertext = cipher.update(merchant_secret, &apos;utf8&apos;, &apos;hex&apos;) + cipher.final(&apos;hex&apos;);</div>
              <div className="text-emerald-400">authTag = cipher.getAuthTag().toString(&apos;hex&apos;); // 128-bit authentication tag</div>
            </div>
            <ul className="list-disc pl-5 space-y-1.5 text-slate-600 pt-2">
              <li>
                <strong>Master Key Protection:</strong> The 256-bit Master Encryption Key is never stored in the database or hardcoded in source repositories; it is loaded at runtime via isolated server environment variables.
              </li>
              <li>
                <strong>Unique IV per Secret:</strong> Every individual merchant secret receives a fresh, cryptographically random 12-byte (96-bit) Initialization Vector (IV) generated via <code>crypto.randomBytes(12)</code>.
              </li>
              <li>
                <strong>Tamper Resistance:</strong> The 16-byte (128-bit) GCM authentication tag verifies the integrity and authenticity of the encrypted ciphertext prior to any decryption routine.
              </li>
            </ul>
          </section>

          {/* Section 2 */}
          <section id="section-2" className="space-y-3 pt-6 border-t border-slate-100">
            <h2 className="text-base sm:text-lg font-extrabold text-navy-950 flex items-center gap-2">
              <span className="text-paypal-blue">2.</span>
              <span>PCI-DSS Scope Reduction (SAQ-A Qualification)</span>
            </h2>
            <p className="text-slate-600">
              The Payment Card Industry Data Security Standard (PCI-DSS) imposes rigorous technical requirements on entities that process, store, or transmit cardholder data. Whizpoint Checkout has been architected specifically to reduce your compliance overhead:
            </p>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 space-y-2 text-emerald-950">
              <span className="font-bold text-xs uppercase tracking-wider block">How We Curtail PCI Scope to SAQ-A:</span>
              <p className="text-xs leading-relaxed text-emerald-900">
                1. When a customer pays by card on our hosted checkout card (<code>/c/:sessionId</code>), credit and debit card fields are generated directly from PayPal&apos;s PCI-DSS Level 1 audited servers via the official PayPal JS SDK.<br/>
                2. Card data transits directly from the buyer&apos;s browser to PayPal&apos;s acquiring network over TLS 1.3.<br/>
                3. Raw card numbers, CVVs, and magnetic stripe data never traverse Whizpoint Checkout application servers or the merchant&apos;s backend.
              </p>
            </div>
            <p className="text-slate-600">
              As a result, merchants integrating Whizpoint Checkout qualify for the simplest PCI self-assessment tier (SAQ-A), eliminating the multi-thousand-dollar audits required for direct card handling.
            </p>
          </section>

          {/* Section 3 */}
          <section id="section-3" className="space-y-3 pt-6 border-t border-slate-100">
            <h2 className="text-base sm:text-lg font-extrabold text-navy-950 flex items-center gap-2">
              <span className="text-paypal-blue">3.</span>
              <span>M-Pesa SIM Security & Neutral Callback Routing</span>
            </h2>
            <p className="text-slate-600">
              For Safaricom M-Pesa transactions, security is inherently rooted in Safaricom&apos;s encrypted SIM Application Toolkit (STK):
            </p>
            <ul className="list-disc pl-5 space-y-2 text-slate-600">
              <li>
                <strong>Hardware-Level PIN Isolation:</strong> The buyer&apos;s secret M-Pesa PIN is entered directly on their mobile handset and processed within Safaricom&apos;s secure telecommunication network. No software, app, or browser can intercept or capture this PIN.
              </li>
              <li>
                <strong>Neutral Telemetry Callback URL Routing:</strong> Safaricom Daraja&apos;s Web Application Firewall drops incoming callbacks if the URL contains keywords like &ldquo;mpesa&rdquo;, &ldquo;stk&rdquo;, &ldquo;money&rdquo;, or &ldquo;push&rdquo;. Our architecture routes status confirmations via randomized, neutral endpoints (<code>/api/v1/sync/cb/:token</code>) to ensure uninterrupted, tamper-resistant webhook processing.
              </li>
            </ul>
          </section>

          {/* Section 4 */}
          <section id="section-4" className="space-y-3 pt-6 border-t border-slate-100">
            <h2 className="text-base sm:text-lg font-extrabold text-navy-950 flex items-center gap-2">
              <span className="text-paypal-blue">4.</span>
              <span>HMAC-SHA256 Webhook Integrity & Replay Mitigation</span>
            </h2>
            <p className="text-slate-600">
              When a payment succeeds, our backend dispatches an HTTP POST event to your configured webhook URL. To verify the payload originates strictly from Whizpoint Checkout:
            </p>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-xs">
              <p className="font-semibold text-navy-950">Verification Protocol:</p>
              <p className="text-slate-600">
                1. Inspect the header <code>X-Whizpoint-Signature</code>.<br/>
                2. Calculate the HMAC-SHA256 hash of the raw JSON body using your application&apos;s Webhook Secret.<br/>
                3. Compare using constant-time string comparison (e.g., <code>crypto.timingSafeEqual</code>) to prevent timing side-channel attacks.
              </p>
            </div>
          </section>

          {/* Section 5 */}
          <section id="section-5" className="space-y-3 pt-6 border-t border-slate-100">
            <h2 className="text-base sm:text-lg font-extrabold text-navy-950 flex items-center gap-2">
              <span className="text-paypal-blue">5.</span>
              <span>Network Defense, TLS 1.3 & Rate Limiting</span>
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
              <li>
                <strong>Strict Transport Security (HSTS):</strong> All web endpoints (<code>checkout.whizpoint.app</code>) and REST APIs (<code>api.whizpoint.app</code>) enforce HTTPS with 2048-bit RSA / ECDSA TLS certificates and automatic HTTP-to-HTTPS redirection.
              </li>
              <li>
                <strong>DDoS Mitigation & Rate Limiting:</strong> Automated burst rate-limiting shields our session creation and webhook endpoints from distributed denial-of-service and brute-force attacks.
              </li>
              <li>
                <strong>Brevo SMTP TLS 1.3 Relays:</strong> Customer invoices and merchant security notifications are transmitted via Brevo relays enforcing opportunistic and forced TLS 1.3 transport.
              </li>
            </ul>
          </section>

          {/* Section 6 */}
          <section id="section-6" className="space-y-3 pt-6 border-t border-slate-100">
            <h2 className="text-base sm:text-lg font-extrabold text-navy-950 flex items-center gap-2">
              <span className="text-paypal-blue">6.</span>
              <span>Responsible Vulnerability Disclosure Program</span>
            </h2>
            <p className="text-slate-600">
              We welcome reports from security researchers and developers. If you identify a potential security vulnerability in our gateway, SDK, or encryption architecture, please report it immediately:
            </p>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1 text-xs">
              <div className="font-bold text-navy-950 flex items-center gap-1.5">
                <Bug className="h-4 w-4 text-paypal-blue" />
                <span>Security Desk: Whizpoint Solutions Security Operations Center</span>
              </div>
              <div>Urgent WhatsApp Line: <a href="https://wa.me/254740841168" className="text-mpesa-green font-bold">+254 740 841 168</a></div>
              <div>Direct Phone: <a href="tel:+254740841168" className="text-paypal-blue font-bold">0740841168</a></div>
              <div>Email: <a href="mailto:billing@whizpoint.app" className="text-paypal-blue font-semibold">billing@whizpoint.app</a></div>
              <p className="text-[11px] text-slate-500 pt-1">
                We commit to acknowledging reports within 24 hours and do not pursue legal action against researchers who report vulnerabilities in good faith without accessing unauthorized customer data.
              </p>
            </div>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
