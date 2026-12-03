"use client";

import Link from "next/link";
import { useState } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { WhizpointLogo, PayPalLogo, MpesaLogo } from "@/components/Logos";
import {
  ArrowRight,
  Shield,
  Lock,
  Code2,
  CheckCircle2,
  Copy,
  Check,
  ChevronDown,
  Terminal,
  ExternalLink,
  Smartphone,
  CreditCard,
  Webhook,
  Layers,
  ArrowUpRight,
  Receipt,
  Server,
  FileCheck,
} from "lucide-react";

export default function LandingPage() {
  const [copiedSnippet, setCopiedSnippet] = useState(false);
  const [activeFaq, setActiveFaq] = useState<number | null>(null);
  const [codeTab, setCodeTab] = useState<"node" | "curl" | "python">("node");

  const snippets = {
    node: `import { WhizpointCheckout } from "@whizpoint/checkout";

const checkout = new WhizpointCheckout({
  apiKey: process.env.WHIZPOINT_API_KEY!,
});

// Create dual-rail session (Safaricom M-Pesa + PayPal Cards)
const session = await checkout.sessions.create({
  amount: 2500,
  currency: "KES",
  description: "Invoice #1092 - Annual Hosting",
  customerName: "Alex Kimani",
  customerPhone: "0740841168", // Automatically prompts M-Pesa SIM
  customerEmail: "alex@company.co.ke",
  successUrl: "https://yourstore.com/checkout/success",
  cancelUrl: "https://yourstore.com/checkout/cancel",
});

// Redirect customer to the hosted checkout:
window.location.href = session.checkoutUrl;`,

    curl: `curl -X POST https://checkout.whizpoint.app/api/v1/checkout/sessions \\
  -H "Authorization: Bearer whiz_live_your_api_key_here" \\
  -H "Content-Type: application/json" \\
  -d '{
    "amount": 2500,
    "currency": "KES",
    "description": "Invoice #1092",
    "customer_name": "Alex Kimani",
    "customer_phone": "0740841168",
    "customer_email": "alex@company.co.ke",
    "success_url": "https://yourstore.com/checkout/success",
    "cancel_url": "https://yourstore.com/checkout/cancel"
  }'`,

    python: `import requests

res = requests.post(
    "https://checkout.whizpoint.app/api/v1/checkout/sessions",
    headers={"Authorization": "Bearer whiz_live_your_api_key_here"},
    json={
        "amount": 2500,
        "currency": "KES",
        "description": "Invoice #1092",
        "customer_name": "Alex Kimani",
        "customer_phone": "0740841168",
        "success_url": "https://yourstore.com/checkout/success",
        "cancel_url": "https://yourstore.com/checkout/cancel",
    },
)

session = res.json()
print("Checkout URL:", session["checkout_url"])`,
  };

  const copyCode = () => {
    navigator.clipboard.writeText(snippets[codeTab]);
    setCopiedSnippet(true);
    setTimeout(() => setCopiedSnippet(false), 2000);
  };

  const faqs = [
    {
      q: "Does Whizpoint hold or escrow merchant funds?",
      a: "No. Whizpoint Checkout is purely a technical orchestration API and hosted interface. When a buyer pays via M-Pesa, funds flow directly into your Safaricom Business Till (Party B) or Paybill. When they pay with a credit card or PayPal, funds settle immediately into your PayPal Business wallet. We do not hold customer funds or enforce multi-week payout holds.",
    },
    {
      q: "How does Whizpoint handle both M-Pesa Till Numbers and Paybills?",
      a: "Our engine supports both Safaricom Lipa Na M-Pesa Buy Goods (Till Numbers) and Paybill Online. For Buy Goods, enter both your Daraja Store Shortcode (BusinessShortCode) and your Till Number (Party B). For Paybill, enter your Paybill number. Whizpoint configures the STK push payload accordingly.",
    },
    {
      q: "How does Whizpoint prevent Safaricom Daraja callback failures?",
      a: "Safaricom's network firewall automatically drops callbacks containing sensitive financial keywords like 'mpesa', 'pay', 'wallet', or 'stk' in the path. Whizpoint routes callbacks through neutral cryptographic token endpoints (/api/v1/sync/cb/[token]), ensuring 100% callback delivery.",
    },
    {
      q: "What happens if a buyer pays a KES invoice via PayPal?",
      a: "PayPal does not support Kenyan Shillings directly and rejects requests with a CURRENCY_NOT_SUPPORTED error. Whizpoint Checkout automatically handles dynamic exchange rate normalization into USD for PayPal orders while keeping your local accounting and M-Pesa STK push in KES.",
    },
    {
      q: "How do we receive payment confirmation on our servers?",
      a: "Two ways: First, customers are redirected back to your success_url with complete transaction query parameters (session_id, amount, reference, phone, status). Second, our server dispatches an asynchronous HMAC-SHA256 signed webhook (X-Whizpoint-Signature) with the checkout.session.completed event to your backend endpoint.",
    },
    {
      q: "Is there an npm SDK available?",
      a: "Yes. The official zero-dependency package @whizpoint/checkout is available on npm: run 'npm install @whizpoint/checkout' in any Node.js, Express, or Next.js project.",
    },
  ];

  return (
    <div className="min-h-screen bg-white text-slate-900 selection:bg-slate-200 flex flex-col justify-between">
      <Navbar />

      <main>
        {/* ============================================================= */}
        {/* HERO SECTION: Editorial, Authoritative, High-Information      */}
        {/* ============================================================= */}
        <section className="border-b border-slate-200 bg-slate-50/50 py-12 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              {/* Left Column: Clear Value Proposition */}
              <div className="lg:col-span-6 space-y-5">
                <div className="inline-flex items-center gap-2 border border-slate-200 bg-white px-3 py-1 rounded text-xs font-semibold text-slate-700">
                  <span className="h-2 w-2 rounded-full bg-emerald-600"></span>
                  <span>Hosted Payment Infrastructure</span>
                </div>

                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-950 leading-[1.15]">
                  Accept Safaricom M-Pesa and PayPal with one clean API.
                </h1>

                <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
                  Connect your Safaricom Daraja credentials (Till or Paybill) and PayPal Business account in minutes. Generate secure hosted checkouts, capture international credit cards, prompt mobile phones for M-Pesa PINs, and receive signed webhooks.
                </p>

                {/* Primary Actions */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
                  <Link
                    href="/signup"
                    className="inline-flex items-center justify-center gap-2 rounded-md bg-slate-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-slate-800 transition"
                  >
                    <span>Create Merchant Account</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>

                  <Link
                    href="/docs"
                    className="inline-flex items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                  >
                    <span>API Documentation</span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />
                  </Link>
                </div>

                {/* Core Technical Highlights */}
                <div className="pt-4 border-t border-slate-200/80 grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs text-slate-600">
                  <div>
                    <span className="font-bold text-slate-900 block">Zero Escrow</span>
                    <span className="text-[11px] text-slate-500">Direct settlement</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-900 block">Dual-Rail</span>
                    <span className="text-[11px] text-slate-500">M-Pesa + Cards</span>
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <span className="font-bold text-slate-900 block">npm SDK</span>
                    <span className="text-[11px] text-slate-500">@whizpoint/checkout</span>
                  </div>
                </div>
              </div>

              {/* Right Column: Concrete Live Preview */}
              <div className="lg:col-span-6">
                <div className="border border-slate-200 rounded-lg bg-white shadow-sm overflow-hidden">
                  {/* Code Box Tabs */}
                  <div className="bg-slate-900 px-4 py-2.5 border-b border-slate-800 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="text-slate-400 font-mono text-[11px]">POST /api/v1/checkout/sessions</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex bg-slate-800 rounded p-0.5 text-[11px] font-mono">
                        <button
                          type="button"
                          onClick={() => setCodeTab("node")}
                          className={`px-2 py-0.5 rounded transition ${
                            codeTab === "node" ? "bg-slate-700 text-white font-bold" : "text-slate-400 hover:text-white"
                          }`}
                        >
                          Node.js
                        </button>
                        <button
                          type="button"
                          onClick={() => setCodeTab("curl")}
                          className={`px-2 py-0.5 rounded transition ${
                            codeTab === "curl" ? "bg-slate-700 text-white font-bold" : "text-slate-400 hover:text-white"
                          }`}
                        >
                          cURL
                        </button>
                        <button
                          type="button"
                          onClick={() => setCodeTab("python")}
                          className={`px-2 py-0.5 rounded transition ${
                            codeTab === "python" ? "bg-slate-700 text-white font-bold" : "text-slate-400 hover:text-white"
                          }`}
                        >
                          Python
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={copyCode}
                        className="text-slate-400 hover:text-white transition p-1"
                        title="Copy code"
                      >
                        {copiedSnippet ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  </div>

                  {/* Code Area */}
                  <pre className="bg-slate-950 text-slate-200 p-4 font-mono text-xs overflow-x-auto leading-relaxed max-h-[340px]">
                    <code>{snippets[codeTab]}</code>
                  </pre>

                  {/* Returned Session Strip */}
                  <div className="bg-slate-50 border-t border-slate-200 p-3.5 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                        201 Created
                      </span>
                      <span className="font-mono text-slate-600 truncate max-w-[220px]">
                        checkout_url: &quot;https://checkout.whizpoint.app/c/sess_...&quot;
                      </span>
                    </div>

                    <Link
                      href="/dashboard"
                      className="text-slate-700 hover:text-slate-950 font-bold flex items-center gap-1 text-[11px] shrink-0"
                    >
                      <span>Try in Console</span>
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================= */}
        {/* PAYMENT RAILS STRIP                                           */}
        {/* ============================================================= */}
        <section className="border-b border-slate-200 bg-white py-5">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
            <span className="font-bold text-slate-700 uppercase tracking-wider text-[11px]">
              Direct Integration Channels:
            </span>

            <div className="flex flex-wrap items-center gap-6 sm:gap-8 font-semibold text-slate-800">
              <span className="flex items-center gap-1.5">
                <MpesaLogo className="h-4.5 w-auto" />
                <span>M-Pesa STK Push (Till & Paybill)</span>
              </span>
              <span className="text-slate-300">|</span>
              <span className="flex items-center gap-1.5">
                <PayPalLogo className="h-4 w-auto" />
                <span>PayPal Account & Cards</span>
              </span>
              <span className="text-slate-300">|</span>
              <span>Visa & Mastercard</span>
            </div>
          </div>
        </section>

        {/* ============================================================= */}
        {/* TECHNICAL ARCHITECTURE: Specific, Concrete, Credible          */}
        {/* ============================================================= */}
        <section id="features" className="py-16 sm:py-20 border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl space-y-2 mb-12">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Fintech Architecture
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-950 tracking-tight">
                Designed for reliable execution, not boilerplate.
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Direct integrations with Daraja and PayPal often take weeks of custom token maintenance, edge-case debugging, and security audits. Whizpoint eliminates this complexity at the infrastructure level.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {/* Feature 1 */}
              <div className="border border-slate-200 rounded-md p-5 bg-white space-y-2.5">
                <div className="h-8 w-8 rounded bg-slate-100 text-slate-800 flex items-center justify-center font-bold text-xs">
                  <Server className="h-4 w-4" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">Neutral Callback Routing</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Safaricom’s firewall rejects callback URLs containing words like &ldquo;mpesa&rdquo;, &ldquo;pay&rdquo;, or &ldquo;stk&rdquo;. Whizpoint automatically assigns neutral hash endpoints, ensuring 100% callback delivery.
                </p>
              </div>

              {/* Feature 2 */}
              <div className="border border-slate-200 rounded-md p-5 bg-white space-y-2.5">
                <div className="h-8 w-8 rounded bg-slate-100 text-slate-800 flex items-center justify-center font-bold text-xs">
                  <CreditCard className="h-4 w-4" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">Currency Normalization</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  PayPal rejects KES transactions with <code>CURRENCY_NOT_SUPPORTED</code>. Whizpoint automatically calculates real-time USD equivalents for international cards without disrupting your local accounting.
                </p>
              </div>

              {/* Feature 3 */}
              <div className="border border-slate-200 rounded-md p-5 bg-white space-y-2.5">
                <div className="h-8 w-8 rounded bg-slate-100 text-slate-800 flex items-center justify-center font-bold text-xs">
                  <Lock className="h-4 w-4" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">AES-256-GCM Vault</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Merchant Daraja Passkeys, Consumer Secrets, and PayPal Client Secrets are encrypted at rest with unique Initialization Vectors and authentication tags before hitting our database.
                </p>
              </div>

              {/* Feature 4 */}
              <div className="border border-slate-200 rounded-md p-5 bg-white space-y-2.5">
                <div className="h-8 w-8 rounded bg-slate-100 text-slate-800 flex items-center justify-center font-bold text-xs">
                  <Webhook className="h-4 w-4" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">HMAC-SHA256 Webhooks</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Every asynchronous event carries an <code>X-Whizpoint-Signature</code> header. Verify incoming events cryptographically with your secret or our zero-dependency SDK.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================= */}
        {/* HOW IT WORKS: Step-by-Step Practical Workflow                 */}
        {/* ============================================================= */}
        <section id="how-it-works" className="py-16 sm:py-20 border-b border-slate-200 bg-slate-50/50">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl space-y-2 mb-12">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Integration Lifecycle
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-950 tracking-tight">
                How a transaction executes from start to finish.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 text-xs">
              {/* Step 1 */}
              <div className="bg-white border border-slate-200 rounded-md p-5 space-y-2">
                <span className="font-mono text-slate-400 font-bold block text-[11px]">01 / CREDENTIALS</span>
                <h3 className="text-sm font-bold text-slate-900">Configure Merchant App</h3>
                <p className="text-slate-600 leading-relaxed">
                  Register your store in the merchant console. Save your Safaricom Daraja Till/Paybill credentials and PayPal API keys.
                </p>
              </div>

              {/* Step 2 */}
              <div className="bg-white border border-slate-200 rounded-md p-5 space-y-2">
                <span className="font-mono text-slate-400 font-bold block text-[11px]">02 / SESSIONS API</span>
                <h3 className="text-sm font-bold text-slate-900">Generate Checkout URL</h3>
                <p className="text-slate-600 leading-relaxed">
                  Send a POST request with the amount, currency, and return URLs. Whizpoint returns a hosted session URL in under 200ms.
                </p>
              </div>

              {/* Step 3 */}
              <div className="bg-white border border-slate-200 rounded-md p-5 space-y-2">
                <span className="font-mono text-slate-400 font-bold block text-[11px]">03 / PAYMENT CAPTURE</span>
                <h3 className="text-sm font-bold text-slate-900">Buyer Completes Flow</h3>
                <p className="text-slate-600 leading-relaxed">
                  The buyer enters their phone for an instant M-Pesa PIN prompt or completes payment via card / PayPal buttons.
                </p>
              </div>

              {/* Step 4 */}
              <div className="bg-white border border-slate-200 rounded-md p-5 space-y-2">
                <span className="font-mono text-slate-400 font-bold block text-[11px]">04 / RECONCILIATION</span>
                <h3 className="text-sm font-bold text-slate-900">Receipt & Webhook Dispatch</h3>
                <p className="text-slate-600 leading-relaxed">
                  Funds settle directly in your business account. Brevo dispatches a clean receipt, and your webhook endpoint receives signed confirmation.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================= */}
        {/* API SCHEMA REFERENCE: Practical & Transparent                */}
        {/* ============================================================= */}
        <section className="py-16 sm:py-20 border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl space-y-2 mb-8">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Payload Specification
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-950 tracking-tight">
                Simple, standardized request parameters.
              </h2>
            </div>

            <div className="border border-slate-200 rounded-md overflow-hidden text-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="px-4 py-3">Field</th>
                      <th className="px-4 py-3">Type</th>
                      <th className="px-4 py-3">Required</th>
                      <th className="px-4 py-3">Description</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 font-medium text-slate-800">
                    <tr>
                      <td className="px-4 py-3 font-mono font-bold text-slate-900">amount</td>
                      <td className="px-4 py-3 font-mono text-slate-500">number</td>
                      <td className="px-4 py-3 text-emerald-700 font-bold">Yes</td>
                      <td className="px-4 py-3 text-slate-600">The total charge amount (positive number).</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 font-mono font-bold text-slate-900">currency</td>
                      <td className="px-4 py-3 font-mono text-slate-500">string</td>
                      <td className="px-4 py-3 text-slate-400">Optional</td>
                      <td className="px-4 py-3 text-slate-600">e.g. &quot;KES&quot;, &quot;USD&quot;, &quot;EUR&quot;, &quot;GBP&quot;. Defaults to USD.</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 font-mono font-bold text-slate-900">customer_phone</td>
                      <td className="px-4 py-3 font-mono text-slate-500">string</td>
                      <td className="px-4 py-3 text-slate-400">Recommended</td>
                      <td className="px-4 py-3 text-slate-600">Pre-fills mobile number for M-Pesa STK Push.</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 font-mono font-bold text-slate-900">customer_email</td>
                      <td className="px-4 py-3 font-mono text-slate-500">string</td>
                      <td className="px-4 py-3 text-slate-400">Recommended</td>
                      <td className="px-4 py-3 text-slate-600">Recipient of automated Brevo payment invoice.</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 font-mono font-bold text-slate-900">success_url</td>
                      <td className="px-4 py-3 font-mono text-slate-500">string</td>
                      <td className="px-4 py-3 text-emerald-700 font-bold">Yes</td>
                      <td className="px-4 py-3 text-slate-600">Destination URL upon completed payment with query parameters.</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 font-mono font-bold text-slate-900">cancel_url</td>
                      <td className="px-4 py-3 font-mono text-slate-500">string</td>
                      <td className="px-4 py-3 text-emerald-700 font-bold">Yes</td>
                      <td className="px-4 py-3 text-slate-600">Return URL if the customer chooses to cancel.</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================= */}
        {/* FREQUENTLY ASKED QUESTIONS                                    */}
        {/* ============================================================= */}
        <section className="py-16 sm:py-20 border-b border-slate-200 bg-slate-50/50">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <div className="space-y-2 mb-10">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Merchant FAQ
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-950 tracking-tight">
                Common questions regarding integration and settlement.
              </h2>
            </div>

            <div className="space-y-3">
              {faqs.map((faq, idx) => (
                <div
                  key={idx}
                  className="border border-slate-200 bg-white rounded-md p-4 transition cursor-pointer"
                  onClick={() => setActiveFaq(activeFaq === idx ? null : idx)}
                >
                  <div className="flex items-center justify-between gap-4">
                    <h3 className="text-xs sm:text-sm font-bold text-slate-900">{faq.q}</h3>
                    <ChevronDown
                      className={`h-4 w-4 text-slate-400 shrink-0 transition-transform ${
                        activeFaq === idx ? "rotate-180" : ""
                      }`}
                    />
                  </div>
                  {activeFaq === idx && (
                    <p className="mt-2.5 text-xs text-slate-600 leading-relaxed pt-2.5 border-t border-slate-100">
                      {faq.a}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ============================================================= */}
        {/* GET STARTED ACTION BANNER                                     */}
        {/* ============================================================= */}
        <section className="bg-slate-900 text-white py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-1 max-w-xl">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
                Ready to deploy your payment gateway?
              </h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                Register your free merchant account, connect your Safaricom Till or Paybill and PayPal credentials, and run a live test in under 5 minutes.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/signup"
                className="inline-flex items-center gap-2 rounded-md bg-white px-5 py-2.5 text-xs font-bold text-slate-900 hover:bg-slate-100 transition"
              >
                <span>Create Merchant Account</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/contact"
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800 px-4 py-2.5 text-xs font-semibold text-slate-300 hover:bg-slate-700 transition"
              >
                <span>Support Line: 0740841168</span>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
