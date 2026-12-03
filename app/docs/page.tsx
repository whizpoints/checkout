"use client";

import { useState } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import {
  BookOpen,
  Code2,
  Key,
  Webhook,
  Terminal,
  Shield,
  Copy,
  Check,
  ChevronRight,
  ExternalLink,
} from "lucide-react";
import Link from "next/link";

export default function DocsPage() {
  const [copiedSection, setCopiedSection] = useState<string | null>(null);

  const apiOrigin = typeof window !== "undefined" && window.location.origin
    ? window.location.origin
    : (process.env.NEXT_PUBLIC_APP_URL || "https://checkout.whizpoint.app");

  const copy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSection(id);
    setTimeout(() => setCopiedSection(null), 2000);
  };

  const aiDeveloperPrompt = `You are tasked with integrating Whizpoint Checkout into our web/mobile application.

### Integration Requirements:
1. **Gateway API Endpoint**: ${apiOrigin}/api/v1/checkout/sessions
2. **Authentication**: Header \`Authorization: Bearer <WHIZPOINT_API_KEY>\`
3. **Payload Structure**:
When a buyer clicks "Pay" or "Checkout", make a POST request with the following JSON:
{
  "amount": 2500, // Amount to charge (positive number)
  "currency": "KES", // "KES", "USD", "EUR", "GBP"
  "description": "Order #ORD-1092 - 2x Premium Coffee",
  "customer_name": "Jane Doe",
  "customer_email": "jane@example.com",
  "customer_phone": "0740841168", // Buyer's phone/mobile number (tell)
  "success_url": "https://your-domain.com/checkout/success",
  "cancel_url": "https://your-domain.com/checkout/cancel",
  "metadata": {
    "order_id": "ORD-1092",
    "user_id": "usr_9981"
  }
}

4. **Hosted Checkout Redirect**:
The API returns:
{
  "session_id": "sess_...",
  "checkout_url": "${apiOrigin}/c/sess_...",
  "status": "PENDING"
}
Redirect the user's browser to \`checkout_url\`. The user will complete payment using either M-Pesa STK Push or PayPal & Credit/Debit Cards.

5. **Customer Tracking Return URL (Success Page)**:
Upon payment completion, Whizpoint Checkout automatically redirects the user back to your \`success_url\` with rich tracking query parameters:
\`https://your-domain.com/checkout/success?session_id=sess_...&status=completed&amount=2500&currency=KES&customer_name=Jane+Doe&customer_phone=0740841168&customer_email=jane@example.com&payment_method=mpesa&reference=QHX82910&date=2026-11-22T08:00:00Z\`
Parse these query parameters on your success page to immediately display personalized receipts and track the purchase.

6. **Server Webhook Verification (HMAC-SHA256)**:
Whizpoint will also POST an asynchronous webhook event \`checkout.session.completed\` to your configured Webhook URL with header \`X-Whizpoint-Signature\`. Verify the signature using HMAC-SHA256 with your Webhook Secret before fulfilling the digital order.`;

  const curlExample = `curl -X POST ${apiOrigin}/api/v1/checkout/sessions \\
  -H "Authorization: Bearer whiz_live_your_api_key_here" \\
  -H "Content-Type: application/json" \\
  -d '{
    "amount": 2500,
    "currency": "KES",
    "description": "Order #ORD-1092",
    "customer_name": "Jane Doe",
    "customer_email": "jane@example.com",
    "customer_phone": "0740841168",
    "success_url": "https://your-domain.com/checkout/success",
    "cancel_url": "https://your-domain.com/checkout/cancel",
    "metadata": {
      "order_id": "ORD-1092",
      "user_id": "usr_9981"
    }
  }'`;

  const nodeExample = `import { WhizpointCheckout } from "@whizpoint/checkout";

const checkout = new WhizpointCheckout({
  apiKey: process.env.WHIZPOINT_API_KEY!, // e.g. whiz_live_...
  baseUrl: "${apiOrigin}", // optional
});

const session = await checkout.sessions.create({
  amount: 2500,
  currency: "KES",
  description: "Order #ORD-1092",
  customerName: "Jane Doe",
  customerEmail: "jane@example.com",
  customerPhone: "0740841168", // tell / mobile
  successUrl: "https://your-domain.com/checkout/success",
  cancelUrl: "https://your-domain.com/checkout/cancel",
  metadata: { orderId: "ORD-1092" },
});

// Redirect user to the hosted checkout page
console.log("Hosted checkout URL:", session.checkoutUrl);`;

  const pythonExample = `import requests

url = "${apiOrigin}/api/v1/checkout/sessions"
headers = {
    "Authorization": "Bearer whiz_live_your_api_key_here",
    "Content-Type": "application/json"
}
payload = {
    "amount": 2500,
    "currency": "KES",
    "description": "Order #ORD-1092",
    "customer_name": "Jane Doe",
    "customer_email": "jane@example.com",
    "customer_phone": "0740841168",
    "success_url": "https://your-domain.com/checkout/success",
    "cancel_url": "https://your-domain.com/checkout/cancel"
}

response = requests.post(url, json=payload, headers=headers)
session_data = response.json()
print("Checkout URL:", session_data["checkout_url"])`;

  const phpExample = `<?php
$ch = curl_init("${apiOrigin}/api/v1/checkout/sessions");
$payload = json_encode([
    "amount" => 2500,
    "currency" => "KES",
    "description" => "Order #ORD-1092",
    "customer_name" => "Jane Doe",
    "customer_email" => "jane@example.com",
    "customer_phone" => "0740841168",
    "success_url" => "https://your-domain.com/checkout/success",
    "cancel_url" => "https://your-domain.com/checkout/cancel"
]);

curl_setopt($ch, CURLOPT_POSTFIELDS, $payload);
curl_setopt($ch, CURLOPT_HTTPHEADER, [
    "Content-Type: application/json",
    "Authorization: Bearer whiz_live_your_api_key_here"
]);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
$response = curl_exec($ch);
curl_close($ch);

$data = json_decode($response, true);
header("Location: " . $data["checkout_url"]);
exit;`;

  const webhookVerifyExample = `import crypto from "crypto";

export function verifyWhizpointSignature(
  rawBody: string,
  signatureHeader: string,
  webhookSecret: string
): boolean {
  const expected = crypto
    .createHmac("sha256", webhookSecret)
    .update(rawBody)
    .digest("hex");

  return crypto.timingSafeEqual(
    Buffer.from(signatureHeader, "hex"),
    Buffer.from(expected, "hex")
  );
}`;

  return (
    <div className="min-h-screen bg-white text-navy-900 selection:bg-brand-100 flex flex-col justify-between">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12 flex-1">
        {/* Mobile Sticky Documentation Quick-Jump Bar (lg:hidden) */}
        <div className="lg:hidden sticky top-16 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/90 py-2.5 -mx-4 px-4 sm:-mx-6 sm:px-6 mb-6 overflow-x-auto scrollbar-none flex items-center gap-1.5">
          <a
            href="#overview"
            className="px-3 py-1.5 rounded-lg bg-slate-100 text-xs font-bold text-slate-700 whitespace-nowrap hover:bg-slate-200"
          >
            Overview
          </a>
          <a
            href="#developer-prompt"
            className="px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-300 text-xs font-bold text-amber-900 whitespace-nowrap"
          >
            ⚡ AI Prompt
          </a>
          <a
            href="#authentication"
            className="px-3 py-1.5 rounded-lg bg-slate-100 text-xs font-bold text-slate-700 whitespace-nowrap hover:bg-slate-200"
          >
            Auth
          </a>
          <a
            href="#creating-sessions"
            className="px-3 py-1.5 rounded-lg bg-slate-100 text-xs font-bold text-slate-700 whitespace-nowrap hover:bg-slate-200"
          >
            Sessions API
          </a>
          <a
            href="#tracking-urls"
            className="px-3 py-1.5 rounded-lg bg-emerald-50 text-xs font-bold text-emerald-800 whitespace-nowrap"
          >
            🎯 Tracking URLs
          </a>
          <a
            href="#sdk"
            className="px-3 py-1.5 rounded-lg bg-slate-100 text-xs font-bold text-slate-700 whitespace-nowrap hover:bg-slate-200"
          >
            Node.js SDK
          </a>
          <a
            href="#webhooks"
            className="px-3 py-1.5 rounded-lg bg-slate-100 text-xs font-bold text-slate-700 whitespace-nowrap hover:bg-slate-200"
          >
            Webhooks
          </a>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Docs Navigation Sidebar (Desktop) */}
          <aside className="hidden lg:block lg:col-span-3">
            <div className="sticky top-24 space-y-4">
              <div className="text-xs font-bold uppercase tracking-wider text-navy-500 px-3">
                Documentation
              </div>
              <nav className="space-y-1 text-xs font-semibold text-navy-700">
                <a
                  href="#overview"
                  className="flex items-center justify-between px-3 py-2 rounded-xl hover:bg-slate-100 text-paypal-blue"
                >
                  <span>Overview & Architecture</span>
                </a>
                <a
                  href="#developer-prompt"
                  className="flex items-center justify-between px-3 py-2 rounded-xl hover:bg-amber-50 text-amber-700 font-bold"
                >
                  <span className="flex items-center gap-1.5">
                    <span>⚡ AI / Developer Prompt</span>
                  </span>
                </a>
                <a
                  href="#authentication"
                  className="flex items-center justify-between px-3 py-2 rounded-xl hover:bg-slate-100"
                >
                  <span>API Authentication</span>
                </a>
                <a
                  href="#creating-sessions"
                  className="flex items-center justify-between px-3 py-2 rounded-xl hover:bg-slate-100"
                >
                  <span>Creating Checkout Sessions</span>
                </a>
                <a
                  href="#tracking-urls"
                  className="flex items-center justify-between px-3 py-2 rounded-xl hover:bg-slate-100 text-emerald-700 font-bold"
                >
                  <span>🎯 Tracking Redirect URLs</span>
                </a>
                <a
                  href="#sdk"
                  className="flex items-center justify-between px-3 py-2 rounded-xl hover:bg-slate-100"
                >
                  <span>@whizpoint/checkout SDK</span>
                </a>
                <a
                  href="#webhooks"
                  className="flex items-center justify-between px-3 py-2 rounded-xl hover:bg-slate-100"
                >
                  <span>Webhook Verification</span>
                </a>
                <a
                  href="#mpesa-paypal-setup"
                  className="flex items-center justify-between px-3 py-2 rounded-xl hover:bg-slate-100"
                >
                  <span>M-Pesa & PayPal Setup</span>
                </a>
              </nav>

              <div className="pt-4 border-t border-slate-100 px-3">
                <div className="rounded-xl border border-slate-200 bg-surface p-3 text-xs space-y-2">
                  <p className="font-bold text-navy-900">Need direct developer help?</p>
                  <p className="text-navy-600">
                    Our team provides 24/7 WhatsApp & telephone support:
                  </p>
                  <a
                    href="https://wa.me/254740841168"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold text-mpesa-green hover:underline block"
                  >
                    WhatsApp: +254 740 841 168
                  </a>
                </div>
              </div>
            </div>
          </aside>

          {/* Docs Content Column */}
          <div className="lg:col-span-9 space-y-12 max-w-3xl">
            {/* Section 1: Overview */}
            <section id="overview" className="space-y-4">
              <span className="text-xs font-bold uppercase tracking-wider text-paypal-blue">
                Platform Guide
              </span>
              <h1 className="text-3xl font-extrabold text-navy-900 tracking-tight">
                Whizpoint Checkout Documentation
              </h1>
              <p className="text-sm leading-relaxed text-navy-600">
                Whizpoint Checkout is a multi-tenant payment gateway wrapper. You connect your own PayPal Business credentials (Client ID & Secret) and Safaricom Daraja Till/Paybill credentials in your merchant dashboard. You then integrate with one unified REST API or our zero-dependency npm SDK.
              </p>
              <div className="rounded-2xl border border-slate-200 bg-surface p-4 text-xs text-navy-700 space-y-1">
                <span className="font-bold text-navy-900">Base API URL:</span>
                <div className="font-mono bg-white p-2 rounded border border-slate-200 select-all">
                  https://checkout.whizpoint.app
                </div>
              </div>
            </section>

            {/* Developer Hand-off / AI Prompt Kit */}
            <section
              id="developer-prompt"
              className="rounded-3xl border-2 border-amber-200 bg-gradient-to-br from-amber-50/70 via-white to-amber-50/30 p-6 sm:p-8 shadow-sm space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-2xl bg-amber-500 text-white flex items-center justify-center font-black shadow-sm">
                    ⚡
                  </div>
                  <div>
                    <h2 className="text-lg font-extrabold text-navy-950">
                      Developer Hand-off & AI Prompt Kit
                    </h2>
                    <p className="text-xs text-slate-600">
                      Give this exact prompt to your dev team or paste into ChatGPT, Claude, or Cursor:
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => copy(aiDeveloperPrompt, "ai-prompt")}
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-amber-600 transition active:scale-98"
                >
                  {copiedSection === "ai-prompt" ? (
                    <Check className="h-4 w-4 text-white" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                  <span>{copiedSection === "ai-prompt" ? "Prompt Copied!" : "Copy Full AI Prompt"}</span>
                </button>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">
                This prompt contains our complete API contract, required payload fields (customer name, tell/mobile, email, amount, currency), return URL query parameter tracking, and HMAC-SHA256 webhook verification.
              </p>

              <div className="relative">
                <pre className="rounded-2xl border border-amber-200 bg-slate-900 p-4 font-mono text-xs text-slate-200 max-h-64 overflow-y-auto leading-relaxed">
                  <code>{aiDeveloperPrompt}</code>
                </pre>
              </div>
            </section>

            {/* Section 2: Authentication */}
            <section id="authentication" className="space-y-4 pt-8 border-t border-slate-100">
              <h2 className="text-xl font-bold text-navy-900 flex items-center gap-2">
                <Key className="h-5 w-5 text-paypal-blue" />
                <span>Authentication</span>
              </h2>
              <p className="text-sm leading-relaxed text-navy-600">
                Authenticate all REST API calls using HTTP Bearer Authentication with the Gateway API Key generated for your app:
              </p>
              <div className="rounded-xl border border-slate-200 bg-slate-900 p-4 font-mono text-xs text-slate-200">
                Authorization: Bearer whiz_live_7a8b9c0d1e2f3g4h5i6j7k8l
              </div>
            </section>

            {/* Section 3: Creating a Session */}
            <section id="creating-sessions" className="space-y-4 pt-8 border-t border-slate-100">
              <h2 className="text-xl font-bold text-navy-900 flex items-center gap-2">
                <Terminal className="h-5 w-5 text-paypal-blue" />
                <span>Creating a Checkout Session</span>
              </h2>
              <p className="text-sm text-navy-600">
                Initiate a hosted checkout session by sending a POST request to{" "}
                <code className="font-mono bg-slate-100 px-1 py-0.5 rounded text-navy-900">
                  /api/v1/checkout/sessions
                </code>
                .
              </p>

              {/* cURL Example */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-navy-700">
                  <span>cURL</span>
                  <button
                    type="button"
                    onClick={() => copy(curlExample, "curl")}
                    className="inline-flex items-center gap-1 text-paypal-blue hover:underline"
                  >
                    {copiedSection === "curl" ? (
                      <Check className="h-3 w-3 text-emerald-600" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    <span>{copiedSection === "curl" ? "Copied" : "Copy"}</span>
                  </button>
                </div>
                <pre className="rounded-xl border border-slate-200 bg-slate-900 p-4 font-mono text-xs text-slate-200 overflow-x-auto">
                  <code>{curlExample}</code>
                </pre>
              </div>

              {/* Node.js Example */}
              <div className="space-y-2 pt-4">
                <div className="flex items-center justify-between text-xs font-bold text-navy-700">
                  <span>Node.js / TypeScript (@whizpoint/checkout)</span>
                  <button
                    type="button"
                    onClick={() => copy(nodeExample, "node")}
                    className="inline-flex items-center gap-1 text-paypal-blue hover:underline"
                  >
                    {copiedSection === "node" ? (
                      <Check className="h-3 w-3 text-emerald-600" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    <span>{copiedSection === "node" ? "Copied" : "Copy"}</span>
                  </button>
                </div>
                <pre className="rounded-xl border border-slate-200 bg-slate-900 p-4 font-mono text-xs text-slate-200 overflow-x-auto">
                  <code>{nodeExample}</code>
                </pre>
              </div>

              {/* Python Example */}
              <div className="space-y-2 pt-4">
                <div className="flex items-center justify-between text-xs font-bold text-navy-700">
                  <span>Python (requests)</span>
                  <button
                    type="button"
                    onClick={() => copy(pythonExample, "python")}
                    className="inline-flex items-center gap-1 text-paypal-blue hover:underline"
                  >
                    {copiedSection === "python" ? (
                      <Check className="h-3 w-3 text-emerald-600" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    <span>{copiedSection === "python" ? "Copied" : "Copy"}</span>
                  </button>
                </div>
                <pre className="rounded-xl border border-slate-200 bg-slate-900 p-4 font-mono text-xs text-slate-200 overflow-x-auto">
                  <code>{pythonExample}</code>
                </pre>
              </div>

              {/* PHP Example */}
              <div className="space-y-2 pt-4">
                <div className="flex items-center justify-between text-xs font-bold text-navy-700">
                  <span>PHP (cURL)</span>
                  <button
                    type="button"
                    onClick={() => copy(phpExample, "php")}
                    className="inline-flex items-center gap-1 text-paypal-blue hover:underline"
                  >
                    {copiedSection === "php" ? (
                      <Check className="h-3 w-3 text-emerald-600" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    <span>{copiedSection === "php" ? "Copied" : "Copy"}</span>
                  </button>
                </div>
                <pre className="rounded-xl border border-slate-200 bg-slate-900 p-4 font-mono text-xs text-slate-200 overflow-x-auto">
                  <code>{phpExample}</code>
                </pre>
              </div>
            </section>

            {/* Section: Unique Tracking Return URLs */}
            <section id="tracking-urls" className="space-y-4 pt-8 border-t border-slate-100">
              <div className="flex items-center gap-2">
                <span className="text-xl">🎯</span>
                <h2 className="text-xl font-bold text-navy-900">
                  Unique Tracking Redirect URLs (Success & Cancel)
                </h2>
              </div>
              <p className="text-sm text-navy-600 leading-relaxed">
                To make it seamless to identify, track, and credit users on your platform without waiting for webhooks, Whizpoint Checkout automatically attaches unique query parameters to your <code>success_url</code> and <code>cancel_url</code> when redirecting the buyer:
              </p>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
                <div className="text-xs font-bold text-navy-900 uppercase tracking-wider">
                  Success Redirect URL Format:
                </div>
                <div className="font-mono text-xs bg-slate-900 text-emerald-300 p-3.5 rounded-xl break-all">
                  https://your-domain.com/checkout/success?session_id=sess_...&status=completed&amount=2500&currency=KES&customer_name=Jane+Doe&customer_phone=0740841168&tell=0740841168&customer_email=jane@example.com&payment_method=mpesa&reference=QHX91823&date=2026-11-22T08:00:00Z
                </div>

                <div className="text-xs font-bold text-navy-900 pt-2">
                  Parameters Available on Redirect:
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border border-slate-200 rounded-xl overflow-hidden">
                    <thead className="bg-slate-50 text-navy-700 font-bold border-b border-slate-200">
                      <tr>
                        <th className="p-2.5">Parameter</th>
                        <th className="p-2.5">Example Value</th>
                        <th className="p-2.5">Description</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      <tr>
                        <td className="p-2.5 font-mono font-bold text-paypal-blue">session_id</td>
                        <td className="p-2.5 font-mono">sess_7a8b9c...</td>
                        <td className="p-2.5">Unique Whizpoint checkout session ID</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-mono font-bold text-emerald-600">status</td>
                        <td className="p-2.5 font-mono">completed</td>
                        <td className="p-2.5">Payment settlement outcome status</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-mono font-bold">customer_name</td>
                        <td className="p-2.5">Jane Doe</td>
                        <td className="p-2.5">Buyer name passed in creation payload</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-mono font-bold">customer_phone / tell</td>
                        <td className="p-2.5 font-mono">0740841168</td>
                        <td className="p-2.5">Buyer mobile telephone number</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-mono font-bold">customer_email</td>
                        <td className="p-2.5">jane@example.com</td>
                        <td className="p-2.5">Buyer email address</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-mono font-bold">payment_method</td>
                        <td className="p-2.5 font-mono">mpesa | paypal</td>
                        <td className="p-2.5">Settlement rail used by the buyer</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-mono font-bold">reference / txn_id</td>
                        <td className="p-2.5 font-mono">MPESA12345 / 8A912...</td>
                        <td className="p-2.5">Safaricom receipt code or PayPal capture ID</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-mono font-bold">date</td>
                        <td className="p-2.5 font-mono">2026-11-22T08:00:00Z</td>
                        <td className="p-2.5">ISO 8601 transaction timestamp</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </section>

            {/* Section 4: npm SDK */}
            <section id="sdk" className="space-y-4 pt-8 border-t border-slate-100">
              <h2 className="text-xl font-bold text-navy-900 flex items-center gap-2">
                <Code2 className="h-5 w-5 text-paypal-blue" />
                <span>Zero-Dependency npm SDK</span>
              </h2>
              <p className="text-sm text-navy-600 leading-relaxed">
                Install our lightweight TypeScript package:
              </p>
              <div className="rounded-xl border border-slate-200 bg-slate-900 p-4 font-mono text-xs text-emerald-400">
                npm install @whizpoint/checkout
              </div>
            </section>

            {/* Section 5: Webhooks */}
            <section id="webhooks" className="space-y-4 pt-8 border-t border-slate-100">
              <h2 className="text-xl font-bold text-navy-900 flex items-center gap-2">
                <Webhook className="h-5 w-5 text-paypal-blue" />
                <span>Webhook Signature Verification</span>
              </h2>
              <p className="text-sm text-navy-600 leading-relaxed">
                When a payment is captured via PayPal or confirmed via M-Pesa STK, our server makes an HTTP POST request to your webhook URL with the header{" "}
                <code className="font-mono bg-slate-100 px-1 py-0.5 rounded text-navy-900">
                  X-Whizpoint-Signature
                </code>
                . Verify it with HMAC-SHA256:
              </p>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-navy-700">
                  <span>Verification Example (Node.js)</span>
                  <button
                    type="button"
                    onClick={() => copy(webhookVerifyExample, "webhook")}
                    className="inline-flex items-center gap-1 text-paypal-blue hover:underline"
                  >
                    {copiedSection === "webhook" ? (
                      <Check className="h-3 w-3 text-emerald-600" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    <span>{copiedSection === "webhook" ? "Copied" : "Copy"}</span>
                  </button>
                </div>
                <pre className="rounded-xl border border-slate-200 bg-slate-900 p-4 font-mono text-xs text-slate-200 overflow-x-auto">
                  <code>{webhookVerifyExample}</code>
                </pre>
              </div>
            </section>

            {/* Section 6: M-Pesa & PayPal Setup */}
            <section id="mpesa-paypal-setup" className="space-y-4 pt-8 border-t border-slate-100">
              <h2 className="text-xl font-bold text-navy-900 flex items-center gap-2">
                <Shield className="h-5 w-5 text-emerald-600" />
                <span>M-Pesa & PayPal Configuration</span>
              </h2>
              <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4 text-xs text-navy-700">
                <div>
                  <h3 className="font-bold text-navy-900 text-sm mb-1">
                    1. Safaricom Daraja M-Pesa Setup:
                  </h3>
                  <p className="leading-relaxed">
                    Create an app at developer.safaricom.co.ke. Copy your Consumer Key, Consumer Secret, Business Shortcode (Paybill/Till), and Passkey into your Whizpoint App settings.
                  </p>
                </div>
                <div>
                  <h3 className="font-bold text-navy-900 text-sm mb-1">
                    2. PayPal Developer Setup:
                  </h3>
                  <p className="leading-relaxed">
                    Visit developer.paypal.com, create a REST API App in Sandbox or Live, and paste the Client ID and Secret into your app settings.
                  </p>
                </div>
              </div>
            </section>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
