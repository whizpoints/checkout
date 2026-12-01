import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { ShieldAlert, Scale, CheckCircle2, AlertTriangle, FileText, Lock, Globe } from "lucide-react";
import Link from "next/link";

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-white text-navy-900 selection:bg-brand-100 flex flex-col justify-between">
      <Navbar />

      <main className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-16 flex-1">
        {/* Header Header */}
        <div className="border-b border-slate-200/80 pb-8 space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-paypal-blue ring-1 ring-paypal-blue/20">
            <Scale className="h-3.5 w-3.5" />
            <span>Master Merchant Agreement</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-navy-950">
            Terms of Service & Merchant Agreement
          </h1>
          <p className="text-xs text-slate-500">
            Effective Date: November 21, 2026 &bull; Version 2.4 &bull; Whizpoint Solutions
          </p>
        </div>

        {/* High-Level Important Legal Notice Box */}
        <div className="mt-8 rounded-2xl border border-amber-200 bg-amber-50/60 p-6 space-y-3 text-xs leading-relaxed text-amber-900">
          <div className="flex items-center gap-2 font-black text-amber-950 uppercase tracking-wider text-[11px]">
            <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
            <span>Crucial Legal Notice: Technical Gateway Wrapper Status</span>
          </div>
          <p>
            Whizpoint Checkout (&ldquo;the Platform&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;) operated by Whizpoint Solutions is strictly a <strong>technical orchestration software layer and API gateway</strong>. We are <strong>not</strong> a bank, licensed deposit-taking institution, payment service provider (PSP), money remitter, escrow agent, or money transmitter. 
          </p>
          <p>
            All financial transactions initiated through Whizpoint Checkout flow <strong>directly between your customer (the buyer) and your own third-party merchant accounts</strong> (such as your PayPal Business Account or your Safaricom M-Pesa Business Till/Paybill). Whizpoint Solutions never assumes custody of, holds in escrow, or takes beneficial ownership of any customer funds. By registering for or utilizing our API, SDK, or hosted checkout pages, you expressly agree to the terms set forth below.
          </p>
        </div>

        {/* Terms Sections */}
        <div className="mt-12 space-y-12 text-xs sm:text-sm text-slate-700 leading-relaxed">
          {/* Section 1 */}
          <section id="section-1" className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold text-navy-950 flex items-center gap-2">
              <span className="text-paypal-blue">1.</span>
              <span>Definitions & Interpretations</span>
            </h2>
            <p>
              Throughout this Agreement, the following terms shall have the meanings ascribed to them:
            </p>
            <ul className="list-disc pl-5 space-y-2 text-slate-600">
              <li>
                <strong>&ldquo;Platform&rdquo;</strong> refers to Whizpoint Checkout, accessible via <code>checkout.whizpoint.app</code>, <code>api.whizpoint.app</code>, the <code>@whizpoint/checkout</code> npm SDK, and associated software components.
              </li>
              <li>
                <strong>&ldquo;Merchant&rdquo;, &ldquo;You&rdquo;, &ldquo;Your&rdquo;</strong> refers to any individual, registered business, partnership, corporation, or entity that creates an account, provisions API keys, or routes transactions through the Platform.
              </li>
              <li>
                <strong>&ldquo;Buyer&rdquo;, &ldquo;Customer&rdquo;</strong> refers to the end-consumer who interacts with the hosted checkout interface (<code>/c/:sessionId</code>) to purchase goods or services offered by the Merchant.
              </li>
              <li>
                <strong>&ldquo;Payment Rails&rdquo;</strong> refers to independent third-party payment networks integrated via our interface, including PayPal Inc. (PayPal Wallet, Debit/Credit Card acquiring) and Safaricom PLC (M-Pesa Express / Daraja STK Push).
              </li>
              <li>
                <strong>&ldquo;Gateway API Key&rdquo;</strong> refers to the cryptographically generated authentication token (with prefix <code>whiz_live_</code> or <code>whiz_test_</code>) assigned to the Merchant for authorizing backend session creation.
              </li>
            </ul>
          </section>

          {/* Section 2 */}
          <section id="section-2" className="space-y-3 pt-6 border-t border-slate-100">
            <h2 className="text-base sm:text-lg font-extrabold text-navy-950 flex items-center gap-2">
              <span className="text-paypal-blue">2.</span>
              <span>Merchant Eligibility, Account Registration & KYC</span>
            </h2>
            <p>
              To access Whizpoint Checkout, you must register for a Merchant Account. By registering, you warrant and represent that:
            </p>
            <ol className="list-decimal pl-5 space-y-1.5 text-slate-600">
              <li>You are at least eighteen (18) years of age or the age of majority in your jurisdiction.</li>
              <li>You have full legal power and corporate authority to bind your organization to this Agreement.</li>
              <li>All information provided during signup (including legal full name, business identity, and contact email) is true, accurate, current, and complete.</li>
              <li>You maintain valid, independent merchant standing with PayPal Inc. and Safaricom PLC in full compliance with their respective developer and acceptable use agreements.</li>
            </ol>
            <p>
              We reserve the absolute right to suspend, terminate, or refuse service to any Merchant at our sole discretion, without liability, if fraudulent, deceptive, or unlawful activity is suspected.
            </p>
          </section>

          {/* Section 3 */}
          <section id="section-3" className="space-y-3 pt-6 border-t border-slate-100">
            <h2 className="text-base sm:text-lg font-extrabold text-navy-950 flex items-center gap-2">
              <span className="text-paypal-blue">3.</span>
              <span>Custody of API Credentials & AES-256-GCM Vault</span>
            </h2>
            <p>
              Whizpoint Checkout operates on a <strong>multi-tenant self-configuration model</strong>. Merchants input their third-party API credentials (such as PayPal Client ID, PayPal Client Secret, Safaricom Daraja Consumer Key, Consumer Secret, and Online Passkey) directly into their Dashboard settings.
            </p>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
              <p className="font-bold text-navy-950">Security Protocols & Scope of Storage:</p>
              <p className="text-slate-600">
                All sensitive third-party secrets are encrypted at rest using industry-standard <strong>AES-256-GCM</strong> encryption with unique 96-bit Initialization Vectors (IVs) and authentication tags before persistence in our database. While Whizpoint Solutions employs state-of-the-art cryptographic safeguards, you agree that:
              </p>
              <ul className="list-disc pl-5 space-y-1 text-slate-600">
                <li>You are solely responsible for keeping your Whizpoint Gateway API Keys confidential.</li>
                <li>Any transaction initiated using your active API Key will be deemed authorized by you.</li>
                <li>Whizpoint Solutions shall not be liable for any unauthorized charges, leaks, or misuse originating from your failure to secure your API keys or server environments.</li>
                <li>If you suspect your API Key or third-party developer accounts have been compromised, you must immediately use the &ldquo;Roll Key&rdquo; function in the dashboard and rotate your credentials with PayPal and Safaricom.</li>
              </ul>
            </div>
          </section>

          {/* Section 4 */}
          <section id="section-4" className="space-y-3 pt-6 border-t border-slate-100">
            <h2 className="text-base sm:text-lg font-extrabold text-navy-950 flex items-center gap-2">
              <span className="text-paypal-blue">4.</span>
              <span>Fund Flow, Zero Escrow & Third-Party Rail Dependencies</span>
            </h2>
            <p>
              Merchants acknowledge and unconditionally agree that:
            </p>
            <ul className="list-disc pl-5 space-y-2 text-slate-600">
              <li>
                <strong>Direct Settlement:</strong> When a buyer pays via PayPal or Safaricom M-Pesa on our hosted checkout page, the funds settle directly into the Merchant&apos;s own linked PayPal account or Safaricom Till/Paybill. Whizpoint Solutions is never an intermediary recipient or custodian of settlement balances.
              </li>
              <li>
                <strong>Third-Party Outages:</strong> Whizpoint Solutions does not own, control, or operate PayPal or Safaricom. We disclaim all responsibility for failed transactions, delayed settlements, funds frozen or placed on hold by PayPal risk engines, Safaricom SIM card failures, or unscheduled downtime on the part of Safaricom Daraja or PayPal APIs.
              </li>
              <li>
                <strong>Currency Exchange Rates:</strong> For transactions initiated in foreign currency (e.g., USD) paid via Kenyan Shillings (KES) on M-Pesa, the conversion rate displayed on the checkout page is an automated operational estimate. Whizpoint Solutions is not liable for minor foreign exchange variances.
              </li>
            </ul>
          </section>

          {/* Section 5 */}
          <section id="section-5" className="space-y-3 pt-6 border-t border-slate-100">
            <h2 className="text-base sm:text-lg font-extrabold text-navy-950 flex items-center gap-2">
              <span className="text-paypal-blue">5.</span>
              <span>Buyer Disputes, Chargebacks, Refunds & Customer Fulfillment</span>
            </h2>
            <p>
              The Merchant holds <strong>100% legal, commercial, and operational liability</strong> for all transactions conducted through the Platform:
            </p>
            <div className="space-y-2 text-slate-600">
              <p>
                <strong>(a) Merchant as Seller of Record:</strong> The commercial contract of sale is exclusively between the Merchant and the Customer. Whizpoint Solutions is not a party to the sale, warranty, shipment, delivery, or representation of any goods or services sold.
              </p>
              <p>
                <strong>(b) Chargebacks & Reversals:</strong> In the event that a Customer files a chargeback, claim, unauthorized transaction report, or dispute with PayPal or their issuing bank, or initiates an M-Pesa transaction reversal through Safaricom, the Merchant bears sole responsibility for responding, defending, and covering any financial debits or dispute fees. Whizpoint Solutions has no access to or liability for chargebacks.
              </p>
              <p>
                <strong>(c) Refunds:</strong> Refunds must be administered by the Merchant directly through their PayPal Business Portal or Safaricom B2C / Business portal. Whizpoint Checkout does not issue direct refunds from its platform.
              </p>
            </div>
          </section>

          {/* Section 6 */}
          <section id="section-6" className="space-y-3 pt-6 border-t border-slate-100">
            <h2 className="text-base sm:text-lg font-extrabold text-navy-950 flex items-center gap-2">
              <span className="text-paypal-blue">6.</span>
              <span>Prohibited Activities & Acceptable Use Policy (AUP)</span>
            </h2>
            <p>
              Merchants shall not use Whizpoint Checkout for any unlawful, deceptive, or high-risk activities. Prohibited merchant activities include, without limitation:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-slate-600 pt-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <span className="font-bold text-navy-900 block mb-1">Financial & Gambling Crimes</span>
                Unlicensed gambling, sports betting, lottery schemes, money laundering, pyramid or Ponzi schemes, binary options, and unregistered securities.
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <span className="font-bold text-navy-900 block mb-1">Regulated & Illicit Goods</span>
                Illegal narcotics, controlled substances, firearms, ammunition, military contraband, explosives, and counterfeit or stolen merchandise.
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <span className="font-bold text-navy-900 block mb-1">Harmful & Exploitative Content</span>
                Child sexual abuse material (CSAM), non-consensual imagery, hate speech, terrorism financing, and promotion of violence or self-harm.
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <span className="font-bold text-navy-900 block mb-1">Deceptive Software & Abuse</span>
                Malware, ransomware, phishing, automated spam scripts, or bypassing Safaricom network limitations via illegal SIM-boxing.
              </div>
            </div>
            <p className="text-slate-600 pt-2">
              Violation of this Acceptable Use Policy will result in immediate termination of account access, revocation of API keys, and potential reporting to law enforcement authorities.
            </p>
          </section>

          {/* Section 7 */}
          <section id="section-7" className="space-y-3 pt-6 border-t border-slate-100">
            <h2 className="text-base sm:text-lg font-extrabold text-navy-950 flex items-center gap-2">
              <span className="text-paypal-blue">7.</span>
              <span>Service Availability, Maintenance & Disclaimers</span>
            </h2>
            <p>
              THE PLATFORM, REST APIS, HOSTED CHECKOUT PAGES, AND SDK ARE PROVIDED ON AN <strong>&ldquo;AS IS&rdquo;</strong> AND <strong>&ldquo;AS AVAILABLE&rdquo;</strong> BASIS WITHOUT WARRANTIES OF ANY KIND, WHETHER EXPRESS, IMPLIED, STATUTORY, OR OTHERWISE, INCLUDING WITHOUT LIMITATION WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, AND NON-INFRINGEMENT.
            </p>
            <p className="text-slate-600">
              We do not warrant that the Platform will be uninterrupted, error-free, completely bug-free, or compatible with every device or browser. We reserve the right to perform scheduled and emergency maintenance without liability for any temporary downtime.
            </p>
          </section>

          {/* Section 8 */}
          <section id="section-8" className="space-y-3 pt-6 border-t border-slate-100">
            <h2 className="text-base sm:text-lg font-extrabold text-navy-950 flex items-center gap-2">
              <span className="text-paypal-blue">8.</span>
              <span>Limitation of Liability & Liquidated Damages</span>
            </h2>
            <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-4 space-y-2 text-rose-950 font-medium">
              <p>
                TO THE MAXIMUM EXTENT PERMITTED BY APPLICABLE LAW, IN NO EVENT SHALL WHIZPOINT SOLUTIONS, ITS DIRECTORS, OFFICERS, EMPLOYEES, AFFILIATES, AGENTS, OR LICENSORS BE LIABLE FOR ANY INDIRECT, PUNITIVE, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR EXEMPLARY DAMAGES, INCLUDING WITHOUT LIMITATION DAMAGES FOR LOSS OF PROFITS, GOODWILL, USE, DATA, LOST SALES, TRANSACTION TIMEOUTS, OR OTHER INTANGIBLE LOSSES ARISING OUT OF OR IN CONNECTION WITH THE USE OF OR INABILITY TO USE THE PLATFORM.
              </p>
              <p>
                WHIZPOINT SOLUTIONS&apos; TOTAL AGGREGATE LIABILITY UNDER THIS AGREEMENT, WHETHER IN CONTRACT, TORT (INCLUDING NEGLIGENCE), OR OTHERWISE, SHALL UNDER NO CIRCUMSTANCES EXCEED THE GREATER OF: (A) FIFTY UNITED STATES DOLLARS ($50.00 USD); OR (B) THE TOTAL FEES PAID BY THE MERCHANT TO WHIZPOINT SOLUTIONS IN THE THREE (3) MONTHS IMMEDIATELY PRECEDING THE CLAIM.
              </p>
            </div>
          </section>

          {/* Section 9 */}
          <section id="section-9" className="space-y-3 pt-6 border-t border-slate-100">
            <h2 className="text-base sm:text-lg font-extrabold text-navy-950 flex items-center gap-2">
              <span className="text-paypal-blue">9.</span>
              <span>Merchant Indemnification</span>
            </h2>
            <p className="text-slate-600">
              You agree to defend, indemnify, and hold harmless Whizpoint Solutions, its affiliates, directors, officers, and employees from and against any and all claims, liabilities, damages, losses, costs, and expenses (including reasonable attorneys&apos; fees) arising out of or resulting from:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
              <li>Your breach of any provision of this Agreement or violation of applicable laws;</li>
              <li>Your goods, services, representations, deliveries, customer support, or disputes;</li>
              <li>Any customer claim, chargeback, or dispute related to transactions processed using your credentials;</li>
              <li>Any compromise or unauthorized disclosure of your API Keys or merchant passwords.</li>
            </ul>
          </section>

          {/* Section 10 */}
          <section id="section-10" className="space-y-3 pt-6 border-t border-slate-100">
            <h2 className="text-base sm:text-lg font-extrabold text-navy-950 flex items-center gap-2">
              <span className="text-paypal-blue">10.</span>
              <span>Governing Law, Jurisdiction & Arbitration</span>
            </h2>
            <p className="text-slate-600">
              This Agreement shall be governed by, and construed in accordance with, the laws of the Republic of Kenya, without regard to its conflict of law principles. Any dispute, controversy, or claim arising out of or relating to this contract, including its formation or breach, shall first be subjected to good-faith commercial negotiation.
            </p>
            <p className="text-slate-600">
              If unresolved within thirty (30) days, the dispute shall be referred to and finally resolved by binding arbitration under the Rules of the Nairobi Centre for International Arbitration (NCIA). The place of arbitration shall be Nairobi, Kenya, and proceedings shall be conducted in English.
            </p>
          </section>

          {/* Section 11 */}
          <section id="section-11" className="space-y-3 pt-6 border-t border-slate-100">
            <h2 className="text-base sm:text-lg font-extrabold text-navy-950 flex items-center gap-2">
              <span className="text-paypal-blue">11.</span>
              <span>Contact & Legal Inquiries</span>
            </h2>
            <p className="text-slate-600">
              For any legal questions, notices, or inquiries regarding these Terms of Service, please contact our legal counsel:
            </p>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1 text-xs">
              <div className="font-bold text-navy-950">Whizpoint Solutions Legal Department</div>
              <div>Telephone: <a href="tel:+254740841168" className="text-paypal-blue font-bold">0740841168</a></div>
              <div>WhatsApp Direct: <a href="https://wa.me/254740841168" className="text-mpesa-green font-bold">+254 740 841 168</a></div>
              <div>Email: <a href="mailto:billing@whizpoint.app" className="text-paypal-blue font-semibold">billing@whizpoint.app</a></div>
              <div>Web Console: <span className="font-mono">checkout.whizpoint.app</span></div>
              <div>API Endpoint: <span className="font-mono">api.whizpoint.app</span></div>
            </div>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
