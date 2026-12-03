# Whizpoint Checkout

> **Enterprise-Grade Multi-Tenant Hosted Checkout & Payment Gateway Platform**  
> Built by **Whizpoint Solutions** • Powered by Next.js 14, Turso DB (libSQL), PayPal Orders v2, and Safaricom Daraja M-Pesa Express.

---

## Architecture Overview

Whizpoint Checkout is a high-performance payment orchestration engine engineered to give African and global merchants seamless access to **PayPal** (Credit/Debit Cards & PayPal Wallet) and **Safaricom M-Pesa Express (STK Push)** with zero PCI compliance burden and sub-second checkout speeds.

### Key Architectural Pillars

1. **Multi-Tenant Credentials Architecture:**  
   PayPal and M-Pesa credentials are **NOT hardcoded in environment variables**. Each merchant tenant signs up, creates applications, and configures their own:
   - **PayPal:** Developer Client ID & Client Secret (Live or Sandbox).
   - **Safaricom M-Pesa:** Consumer Key, Consumer Secret, Business Shortcode (Paybill/Till), and Online Passkey (Live or Sandbox).
   Funds flow directly into the merchant's PayPal and Safaricom accounts without holding funds in escrow.

2. **AES-256-GCM Vault:**  
   Every merchant secret (`paypal_client_secret`, `mpesa_passkey`, `mpesa_consumer_secret`) is cryptographically encrypted at rest using AES-256-GCM with isolated 96-bit Initialization Vectors (IV) and authentication tags before hitting the Turso LibSQL database.

3. **Neutral STK Callback Routing (Firewall Evasion):**  
   Safaricom Daraja’s strict Web Application Firewall (WAF) rejects `CallBackURL` values containing keywords like `mpesa`, `payment`, `money`, `push`, `checkout`, or `stk`.  
   Whizpoint Checkout automatically handles this by generating clean, neutral telemetry callback endpoints (`/api/v1/sync/cb/:token`), guaranteeing 100% callback delivery.

4. **Brevo SMTP Invoicing & Notifications:**  
   Automated, modern light-theme HTML receipts and invoices are dispatched via Brevo SMTP to customers upon payment capture, alongside merchant security login notifications and welcome emails.

5. **HMAC-SHA256 Webhook Pipeline:**  
   Merchants configure a backend webhook URL. Every payment event (`checkout.session.completed`, `checkout.session.failed`) is signed with HMAC-SHA256 in the `X-Whizpoint-Signature` header.

---

## Directory Structure

```
checkout/
├── app/
│   ├── (auth)/
│   │   ├── login/page.tsx             # Split-screen merchant sign-in
│   │   └── signup/page.tsx            # Merchant registration & auto-key provisioning
│   ├── (dashboard)/
│   │   └── dashboard/
│   │       ├── page.tsx               # KPIs, analytics & recent transactions
│   │       ├── apps/page.tsx          # Multi-tenant PayPal & M-Pesa credentials vault
│   │       ├── transactions/page.tsx  # Filterable session audit trail
│   │       ├── webhooks/page.tsx      # Signed webhook delivery logs
│   │       └── settings/page.tsx      # Profile & Brevo SMTP relay status
│   ├── (marketing)/
│   │   ├── page.tsx                   # High-converting modern light landing page
│   │   ├── docs/page.tsx              # Interactive REST & SDK developer documentation
│   │   ├── contact/page.tsx           # Direct support (0740841168 / WhatsApp)
│   │   └── legal/
│   │       ├── privacy/page.tsx       # AES-256 encryption & data privacy policy
│   │       ├── terms/page.tsx         # Technical wrapper terms of service
│   │       ├── security/page.tsx      # Cryptographic compliance & PCI scope
│   │       └── cookies/page.tsx       # Essential session cookie disclosure
│   ├── c/[sessionId]/page.tsx         # Hosted Checkout (PayPal Smart Buttons + M-Pesa STK)
│   ├── api/
│   │   ├── auth/                      # Login, signup, me, logout
│   │   ├── apps/                      # Multi-tenant app CRUD & API key generation
│   │   ├── v1/
│   │   │   ├── checkout/sessions/     # POST create session
│   │   │   └── checkout/sessions/[id]/# capture, mpesa trigger, status polling
│   │   ├── sync/cb/[token]/           # Neutral Safaricom Daraja STK callback
│   │   ├── transactions/              # Merchant transactions query
│   │   └── webhooks/                  # Webhook audit log query
│   ├── layout.tsx
│   └── globals.css
├── components/
│   ├── Logos.tsx                      # Official PayPal, M-Pesa, Whizpoint & Trust SVGs
│   ├── Navbar.tsx                     # Responsive light header
│   ├── Footer.tsx                     # Comprehensive footer with legal & contact links
│   ├── DashboardSidebar.tsx           # Merchant navigation
│   └── QuickTestModal.tsx             # 1-click test checkout creator
├── lib/
│   ├── db.ts                          # Turso / libSQL client & migrations
│   ├── crypto.ts                      # AES-256-GCM cipher & HMAC-SHA256 signatures
│   ├── auth.ts                        # JWT session cookies & bcryptjs
│   ├── paypal.ts                      # PayPal Orders v2 API client
│   ├── mpesa.ts                       # Safaricom Daraja OAuth & STK Push client
│   ├── brevo.ts                       # Brevo SMTP Nodemailer templates
│   └── webhook.ts                     # Webhook dispatcher & retry logger
├── sdk/                               # Zero-dependency @whizpoint/checkout npm package
│   ├── src/index.ts
│   ├── dist/                          # Compiled JS & TypeScript declaration files
│   ├── package.json
│   └── README.md
├── .env.example
├── package.json
├── tailwind.config.ts
└── tsconfig.json
```

---

## Quickstart & Installation

### 1. Environment Configuration

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Configure your master variables:
- `TURSO_DATABASE_URL`: Defaults to `file:checkout.db` for local dev or `libsql://...` for production.
- `MASTER_ENCRYPTION_KEY`: 32-byte hex key for AES-256-GCM credential encryption.
- `JWT_SECRET`: Secret key for merchant session signing.
- `BREVO_SMTP_LOGIN` & `BREVO_SMTP_KEY`: Your Brevo SMTP relay credentials.

### 2. Start Development Server

```bash
npm run dev
```

Visit `http://localhost:3000` to access the platform.

---

## Support & Contact

- **Phone:** `0740841168` ([tel:+254740841168](tel:+254740841168))
- **WhatsApp:** `+254 740 841 168` ([https://wa.me/254740841168](https://wa.me/254740841168))
- **Web Console:** `https://checkout.whizpoint.app`
- **API Endpoint:** `https://checkout.whizpoint.app`
