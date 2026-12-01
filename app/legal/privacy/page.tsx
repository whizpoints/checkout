import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { ShieldCheck, Lock, EyeOff, Database, Server, UserCheck, AlertCircle } from "lucide-react";
import Link from "next/link";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-white text-navy-900 selection:bg-brand-100 flex flex-col justify-between">
      <Navbar />

      <main className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-16 flex-1">
        {/* Header Banner */}
        <div className="border-b border-slate-200/80 pb-8 space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 ring-1 ring-emerald-600/20">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Data Protection & Privacy Architecture</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-navy-950">
            Privacy Policy & Data Processing Disclosure
          </h1>
          <p className="text-xs text-slate-500">
            Compliant with the Kenya Data Protection Act 2019 &bull; General Data Protection Regulation (GDPR) &bull; CCPA &bull; Last Revised: November 21, 2026
          </p>
        </div>

        {/* High-Level Privacy Shield Box */}
        <div className="mt-8 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-6 space-y-3 text-xs leading-relaxed text-emerald-950">
          <div className="flex items-center gap-2 font-black uppercase tracking-wider text-[11px] text-emerald-900">
            <Lock className="h-4 w-4 text-emerald-700 shrink-0" />
            <span>Zero Raw Cardholder Data & AES-256-GCM Cryptographic Vault</span>
          </div>
          <p>
            Whizpoint Checkout does <strong>never</strong> collect, capture, handle, process, or store raw credit or debit card numbers, Card Verification Values (CVVs), or primary account numbers (PANs). All credit card interactions are processed directly within PayPal&apos;s isolated, PCI-DSS Level 1 compliant iframes.
          </p>
          <p>
            Furthermore, all merchant secrets (including PayPal Client Secrets, Safaricom Daraja Passkeys, and Daraja Consumer Secrets) are encrypted at rest with <strong>AES-256-GCM</strong> cryptography before being written to our database. This policy explains our rigorous technical and operational standards for handling information.
          </p>
        </div>

        {/* Policy Body */}
        <div className="mt-12 space-y-12 text-xs sm:text-sm text-slate-700 leading-relaxed">
          {/* Section 1 */}
          <section id="section-1" className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold text-navy-950 flex items-center gap-2">
              <span className="text-paypal-blue">1.</span>
              <span>Our Role: Data Controller vs. Data Processor</span>
            </h2>
            <p className="text-slate-600">
              Depending on the context of the data processed, Whizpoint Solutions acts in two distinct capacities:
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                <span className="font-bold text-navy-950 text-xs uppercase tracking-wider block">
                  As Data Controller
                </span>
                <p className="text-xs text-slate-600">
                  We act as the Data Controller with respect to Merchant Account Information (e.g., your full name, work email address, company details, hashed passwords, and billing records) collected when you create and manage your Whizpoint account.
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                <span className="font-bold text-navy-950 text-xs uppercase tracking-wider block">
                  As Data Processor
                </span>
                <p className="text-xs text-slate-600">
                  We act as a Data Processor on behalf of the Merchant with respect to Customer Transaction Metadata (buyer email, mobile number for M-Pesa STK Push, order IDs, item descriptions, and session tokens) collected strictly to fulfill the payment workflow.
                </p>
              </div>
            </div>
          </section>

          {/* Section 2 */}
          <section id="section-2" className="space-y-3 pt-6 border-t border-slate-100">
            <h2 className="text-base sm:text-lg font-extrabold text-navy-950 flex items-center gap-2">
              <span className="text-paypal-blue">2.</span>
              <span>Information We Collect & Sources</span>
            </h2>
            <p className="text-slate-600">We collect information across three categories:</p>
            <div className="space-y-3 text-slate-600">
              <div>
                <strong className="text-navy-950 font-semibold block mb-0.5">
                  A. Merchant Profile & Identification Data:
                </strong>
                Full legal name, business email address, company or brand name, bcrypt-hashed login passwords, and gateway preferences.
              </div>
              <div>
                <strong className="text-navy-950 font-semibold block mb-0.5">
                  B. Merchant Credentials (Encrypted at Rest):
                </strong>
                PayPal Developer Client IDs, encrypted PayPal Client Secrets, Safaricom Daraja Shortcodes (Paybill / Till), encrypted Online Passkeys, and encrypted Consumer Secrets.
              </div>
              <div>
                <strong className="text-navy-950 font-semibold block mb-0.5">
                  C. Transactional & Customer Interaction Data:
                </strong>
                Customer email address (for Brevo receipt dispatch), customer phone number (formatted as 254XXXXXXXXX for Safaricom STK prompt generation), transaction amount, session identifiers (<code>sess_...</code>), M-Pesa receipt numbers, PayPal order IDs, IP addresses, browser user agent, and webhook delivery records.
              </div>
            </div>
          </section>

          {/* Section 3 */}
          <section id="section-3" className="space-y-3 pt-6 border-t border-slate-100">
            <h2 className="text-base sm:text-lg font-extrabold text-navy-950 flex items-center gap-2">
              <span className="text-paypal-blue">3.</span>
              <span>Zero Collection of Cardholder & Sensitive Financial Data</span>
            </h2>
            <p className="text-slate-600">
              We adhere strictly to the principle of data minimization and PCI scope avoidance:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
              <li>Whizpoint Checkout does not possess, receive, inspect, or store raw 16-digit credit/debit card numbers.</li>
              <li>Whizpoint Checkout does not receive or store card security codes (CVV / CVC).</li>
              <li>Whizpoint Checkout does not store M-Pesa mobile banking PINs. The customer enters their PIN exclusively on their own encrypted Safaricom SIM Toolkit / mobile device prompt.</li>
            </ul>
          </section>

          {/* Section 4 */}
          <section id="section-4" className="space-y-3 pt-6 border-t border-slate-100">
            <h2 className="text-base sm:text-lg font-extrabold text-navy-950 flex items-center gap-2">
              <span className="text-paypal-blue">4.</span>
              <span>Lawful Basis & Purposes of Data Processing</span>
            </h2>
            <p className="text-slate-600">
              We process personal data only when an authorized lawful basis exists under applicable data protection laws:
            </p>
            <div className="overflow-x-auto pt-2">
              <table className="w-full text-left text-xs border border-slate-200 rounded-xl overflow-hidden">
                <thead className="bg-slate-50 border-b border-slate-200 text-navy-900 font-bold uppercase tracking-wider">
                  <tr>
                    <th className="p-3">Processing Purpose</th>
                    <th className="p-3">Lawful Basis</th>
                    <th className="p-3">Data Categories</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  <tr>
                    <td className="p-3 font-semibold">Provisioning Merchant Accounts & API Keys</td>
                    <td className="p-3 text-paypal-blue">Contractual Performance (Art. 6(1)(b))</td>
                    <td className="p-3">Full name, email, company, password hash</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-semibold">Executing PayPal Capture & M-Pesa STK Pushes</td>
                    <td className="p-3 text-paypal-blue">Contractual Performance / Consent</td>
                    <td className="p-3">Phone number, amount, order ID</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-semibold">Sending Invoices & Receipts via Brevo</td>
                    <td className="p-3 text-emerald-700">Legitimate Interests / Fulfillment</td>
                    <td className="p-3">Customer email, receipt breakdown</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-semibold">Preventing Fraud, Rate Abuse & Bot Attacks</td>
                    <td className="p-3 text-purple-700">Legitimate Interests / Legal Duty</td>
                    <td className="p-3">IP address, user agent, session timestamps</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* Section 5 */}
          <section id="section-5" className="space-y-3 pt-6 border-t border-slate-100">
            <h2 className="text-base sm:text-lg font-extrabold text-navy-950 flex items-center gap-2">
              <span className="text-paypal-blue">5.</span>
              <span>Third-Party Sub-Processors & Data Sharing</span>
            </h2>
            <p className="text-slate-600">
              We share data only with authorized, highly audited third-party service providers essential for platform operations:
            </p>
            <ul className="list-disc pl-5 space-y-2 text-slate-600">
              <li>
                <strong>Turso DB (libSQL by ChiselStrike):</strong> Cloud-native distributed database hosted in secure AWS US-East-2 regions for encrypted state, metadata, and transaction session logs.
              </li>
              <li>
                <strong>Brevo (formerly Sendinblue):</strong> Transactional email service provider utilizing TLS-encrypted SMTP relays for automated customer payment receipts and merchant security alerts.
              </li>
              <li>
                <strong>Safaricom PLC:</strong> Telecommunications carrier in Kenya receiving formatted mobile numbers and amount values strictly to issue M-Pesa SIM STK push prompts.
              </li>
              <li>
                <strong>PayPal Inc.:</strong> Global payment rail for credit/debit card processing and wallet authorization.
              </li>
            </ul>
            <p className="text-slate-600">
              We never sell, rent, monetize, or lease your personal data or your customers&apos; transactional data to third-party advertisers or data brokers.
            </p>
          </section>

          {/* Section 6 */}
          <section id="section-6" className="space-y-3 pt-6 border-t border-slate-100">
            <h2 className="text-base sm:text-lg font-extrabold text-navy-950 flex items-center gap-2">
              <span className="text-paypal-blue">6.</span>
              <span>Data Retention & Deletion Schedules</span>
            </h2>
            <p className="text-slate-600">
              We retain personal data only for as long as necessary to fulfill the operational, tax, audit, and legal compliance obligations:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
              <li>
                <strong>Merchant Account Records:</strong> Retained for the duration of active account status, plus seven (7) years post-termination to satisfy statutory tax and commercial accounting mandates.
              </li>
              <li>
                <strong>Checkout Session Data:</strong> Retained for twenty-four (24) months for audit logging and webhook dispute verification, after which transactional metadata is archived or anonymized.
              </li>
              <li>
                <strong>Webhook & Email Delivery Logs:</strong> Automatically pruned after ninety (90) days.
              </li>
            </ul>
          </section>

          {/* Section 7 */}
          <section id="section-7" className="space-y-3 pt-6 border-t border-slate-100">
            <h2 className="text-base sm:text-lg font-extrabold text-navy-950 flex items-center gap-2">
              <span className="text-paypal-blue">7.</span>
              <span>Data Subject Rights</span>
            </h2>
            <p className="text-slate-600">
              Under the Kenya Data Protection Act 2019, GDPR, and relevant international privacy frameworks, you and your customers possess the following enforceable rights:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-slate-600">
              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50">
                <strong>Right to Access:</strong> Request a copy of all personal data held about you in portable format.
              </div>
              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50">
                <strong>Right to Rectification:</strong> Request correction of inaccurate or incomplete merchant records.
              </div>
              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50">
                <strong>Right to Erasure (&ldquo;To Be Forgotten&rdquo;):</strong> Request deletion of your personal data where statutory retention exceptions do not apply.
              </div>
              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50">
                <strong>Right to Restrict or Object:</strong> Restrict processing or object to automated telemetry.
              </div>
            </div>
            <p className="text-slate-600 pt-2">
              To exercise any of these rights, email our Data Protection Officer at{" "}
              <a href="mailto:billing@whizpoint.app" className="text-paypal-blue font-bold">
                billing@whizpoint.app
              </a>{" "}
              or message our WhatsApp legal desk at{" "}
              <a href="https://wa.me/254740841168" className="text-mpesa-green font-bold">
                +254 740 841 168
              </a>
              .
            </p>
          </section>

          {/* Section 8 */}
          <section id="section-8" className="space-y-3 pt-6 border-t border-slate-100">
            <h2 className="text-base sm:text-lg font-extrabold text-navy-950 flex items-center gap-2">
              <span className="text-paypal-blue">8.</span>
              <span>Data Breach Notification Protocols</span>
            </h2>
            <p className="text-slate-600">
              In the unlikely event of a security incident resulting in unlawful access, destruction, loss, or disclosure of personal data, Whizpoint Solutions maintains a formalized incident response procedure. We will notify the Office of the Data Protection Commissioner (ODPC) of Kenya and affected merchants within seventy-two (72) hours of becoming aware of the breach, alongside actionable mitigation advice.
            </p>
          </section>

          {/* Section 9 */}
          <section id="section-9" className="space-y-3 pt-6 border-t border-slate-100">
            <h2 className="text-base sm:text-lg font-extrabold text-navy-950 flex items-center gap-2">
              <span className="text-paypal-blue">9.</span>
              <span>Contact Our Privacy Office</span>
            </h2>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1 text-xs">
              <div className="font-bold text-navy-950">Whizpoint Solutions Data Protection Officer</div>
              <div>Telephone: <a href="tel:+254740841168" className="text-paypal-blue font-bold">0740841168</a></div>
              <div>WhatsApp: <a href="https://wa.me/254740841168" className="text-mpesa-green font-bold">+254 740 841 168</a></div>
              <div>Email: <a href="mailto:billing@whizpoint.app" className="text-paypal-blue font-semibold">billing@whizpoint.app</a></div>
              <div>Physical Address: Nairobi, Kenya</div>
            </div>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
