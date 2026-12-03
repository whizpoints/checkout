# Whizpoint Checkout — Latest Update (2 December 2026)

This document covers the latest hosted-checkout reliability, manual M-Pesa verification, API hardening, responsive UI, and 404-page work in `C:\Users\whizpoint\Documents\codes\checkout`.

---

## 1. What was fixed

### 1.0 Successful M-Pesa payments now appear immediately (edge-cache fix)

**Production symptom (2 December 2026)**

- The customer paid, Safaricom delivered the callback, and the receipt emails reached both the customer and the merchant.
- The hosted checkout page still showed the payment form and never redirected to the merchant success page.
- Trying to pay again returned `Session is already completed`.
- The merchant site stayed pending because its reconciliation call still saw the old status.

**Root cause**

- Production (`checkout.whizpoint.app`, Render behind Cloudflare) was serving `GET /api/v1/checkout/sessions/[id]/status` from an edge cache.
- That cache ignored `Cache-Control: no-store`, `Pragma: no-cache`, cache-busting query strings, and `dynamic = "force-dynamic"`.
- It cached the first response for a session URL and replayed it indefinitely. A session that later became `COMPLETED` in Turso (for example `sess_ad01a7884a6b80062eeffea18429`, receipt `UL2KZ4L6E3`) kept returning `PENDING`, `paymentMethod: null`, and no receipt.
- `POST` is never cached by those edges. The same session returned `Session is already completed` from `POST /mpesa`, proving the database was correct and only the cached `GET` response was stale.

**Fix**

- `GET` and `POST` on the status route now share one handler. `POST` is the uncached live-status path.
- The hosted checkout uses `POST` for the initial load and every poll.
- The merchant website (`Whiz-ID/website/lib/checkout.ts`) uses `POST` for status reconciliation, so it sees `COMPLETED` and fulfils the order.
- Server-to-server status calls may authenticate with the app's Bearer API key. The route grants sensitive access only when the key belongs to the app that owns the session.
- `POST /mpesa` on an already-completed session now returns `200 { success: true, alreadyCompleted: true }` instead of an error, and the checkout UI refreshes straight to the receipt.
- The checkout UI also refreshes status before showing an STK error, covering the race where the callback lands while the request is still in flight.

### 1.1 STK Push confirmation now appears immediately

**Previous behaviour**

- The status endpoint queried Daraja while a session was `PENDING`.
- If Daraja had not yet returned a terminal result, the fallback could mark the session `FAILED` roughly 18 seconds after the STK prompt.
- The checkout page then stopped polling, even when the customer later entered their PIN and Safaricom sent a successful callback.
- This made a successful payment appear to vanish and left the status display blank/stale.

**New behaviour**

- STK requests now record `mpesa_last_request_at`, `mpesa_request_count`, and `mpesa_last_query_at`.
- The Daraja fallback query is throttled to once every 4 seconds.
- A user cancellation (`1032`) does not fail the payment until at least 90 seconds after the request.
- The session is only marked expired after 10 minutes.
- The checkout page polls every **1.5 seconds** while an STK prompt is active.
- Polling continues after the 60-second visual countdown reaches zero. The countdown no longer kills the polling loop.
- Polling also refreshes when the browser tab regains focus or becomes visible.
- The page now requests status with `cache: "no-store"` plus the checkout access token.

**Result:** the receipt/pending state updates within roughly 1–2 seconds of the Safaricom callback, with a direct Daraja query as a fallback.

### 1.2 Direct Till / Paybill payments can be manually confirmed

Direct Till/Paybill payments cannot always be matched automatically to a checkout session. Customers now:

1. Pay manually using the displayed Till/Paybill number and exact amount.
2. Copy the full M-Pesa confirmation code from the Safaricom SMS.
3. Submit it in the “Already paid?” form inside the manual payment section.
4. See an **Awaiting merchant approval** screen with:
   - the submitted confirmation code,
   - the amount and merchant name,
   - a typical review time of about 15 minutes,
   - automatic status polling,
   - a manual “Check approval status” button.

The customer remains on the hosted checkout page. When the merchant approves, the normal receipt appears and the customer is redirected to the merchant success URL. If the merchant rejects, the customer is returned to the payment form with the rejection reason.

### 1.3 Merchant approval dashboard

New merchant screens and APIs:

- `/dashboard/approvals` — pending manual M-Pesa approvals.
- Search by customer, phone, email, session, or confirmation code.
- Filter by application.
- Approve a payment.
- Reject a payment with an optional customer-facing reason.
- Auto-refresh every 30 seconds.

Approving a payment:

- marks the session `COMPLETED`,
- records `manual_review_status = 'APPROVED'`,
- sends the customer receipt,
- sends the merchant payment alert,
- dispatches the signed `checkout.session.completed` webhook.

Rejecting a payment:

- marks the session `FAILED`,
- records `manual_review_status = 'REJECTED'`,
- stores the rejection note,
- dispatches the `checkout.session.failed` webhook.

### 1.4 Status API hardening

Checkout sessions now use a **capability token**.

- New sessions receive a random `checkout_token`.
- The hosted URL includes it as `/c/sess_...?t=<token>`.
- The client sends it as `x-checkout-token` on status and payment requests.
- Payment mutations require a valid token:
  - STK Push,
  - PayPal order creation,
  - PayPal capture,
  - manual M-Pesa confirmation.
- Without a valid token, the status endpoint returns only the safe public checkout fields:
  - amount, currency, description, status,
  - merchant name/logo/brand colour,
  - M-Pesa enabled state, Till/Paybill number,
  - manual review state.
- The following are hidden without a valid token:
  - customer name, email, and phone,
  - PayPal client ID/order ID/errors,
  - M-Pesa receipt number and errors,
  - internal metadata,
  - success/cancel URLs,
  - fully populated success redirect URLs containing PII.
- Status responses use `Cache-Control: no-store` and `Pragma: no-cache`.
- STK Push is rate-limited per session:
  - maximum 5 prompts,
  - minimum 30 seconds between prompts.

**Legacy compatibility:** sessions created before this change have no `checkout_token`. They continue to work as before because they were already protected by an unguessable session ID. All newly created sessions receive a token.

### 1.5 Responsive and compact payment selector

- Replaced the two large text cards with compact **logo-only** tabs:
  - Safaricom M-Pesa logo.
  - PayPal logo.
- Added a sliding white indicator with a smooth easing curve.
- Inactive logos are softened with reduced opacity, grayscale, and a slight scale-down.
- Selector height is now `44px` on mobile and `48px` on larger screens.
- Added keyboard focus rings and ARIA tab roles.
- Improved mobile spacing across the checkout page.

### 1.6 Modern 404 page

Added `app/not-found.tsx`.

The new 404 page:

- uses the existing `Navbar` and `Footer`,
- links to real routes only:
  - `/`
  - `/docs`
  - `/dashboard`
  - `/contact`
  - `/login`
  - `/signup`
  - `/legal/security`
- includes a modern 404 hero, quick destination cards, support links, and a payment-security trust strip,
- is fully responsive on phones, tablets, and desktop.

---

## 2. Database changes

`lib/db.ts` runs these migrations automatically through `ensureMigrations()`.

New `checkout_sessions` columns:

| Column | Purpose |
| --- | --- |
| `checkout_token` | Capability token embedded in the hosted checkout URL |
| `mpesa_error` | Last M-Pesa error/status description |
| `mpesa_last_request_at` | Last STK prompt timestamp |
| `mpesa_request_count` | Number of STK prompts sent |
| `mpesa_last_query_at` | Last Daraja status-query timestamp |
| `manual_review_status` | `PENDING`, `APPROVED`, or `REJECTED` |
| `manual_submitted_at` | Time the customer submitted a confirmation code |
| `manual_reviewed_at` | Time the merchant approved/rejected |
| `manual_review_note` | Merchant rejection reason shown to the customer |

New index:

```sql
CREATE INDEX IF NOT EXISTS idx_checkout_sessions_review
ON checkout_sessions(status, manual_review_status);
```

No manual SQL is required; the application applies these changes on startup.

---

## 3. Environment variables

No new environment variables are required.

Existing values used by the new flows:

```env
NEXT_PUBLIC_APP_URL=https://checkout.whizpoint.app
NEXT_PUBLIC_API_URL=https://checkout.whizpoint.app
MASTER_ENCRYPTION_KEY=...
JWT_SECRET=...
TURSO_DATABASE_URL=...
TURSO_AUTH_TOKEN=...
BREVO_API_KEY=...
```

Keep `TURSO_AUTH_TOKEN`, `MASTER_ENCRYPTION_KEY`, and `JWT_SECRET` server-side only.

The checkout token is a bearer capability. Anyone with the complete `/c/...?t=...` URL can view that session’s checkout, so links should be treated like private payment links.

---

## 4. API reference

### Customer APIs

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/v1/checkout/sessions/[id]/status` | Optional token; required for sensitive fields | Read checkout state (legacy; may be edge-cached) |
| `POST` | `/api/v1/checkout/sessions/[id]/status` | Optional token or app Bearer key | Live checkout state; never edge-cached |
| `POST` | `/api/v1/checkout/sessions/[id]/mpesa` | Checkout token | Send STK Push |
| `POST` | `/api/v1/checkout/sessions/[id]/paypal/order` | Checkout token | Create/reuse PayPal order |
| `POST` | `/api/v1/checkout/sessions/[id]/capture` | Checkout token | Capture PayPal order |
| `POST` | `/api/v1/checkout/sessions/[id]/manual-confirm` | Checkout token | Submit M-Pesa confirmation code |

`manual-confirm` request:

```json
{
  "code": "SFJ8K2LM9Q",
  "phone": "254740841168"
}
```

`manual-confirm` response:

```json
{
  "success": true,
  "status": "AWAITING_APPROVAL",
  "message": "Payment submitted for verification. The merchant will confirm it against their M-Pesa statement.",
  "reviewEtaMinutes": 15
}
```

Validation rules:

- Code is normalised to uppercase with spaces and dashes removed.
- Must contain 8–15 alphanumeric characters.
- The same code cannot be used on two different sessions that are awaiting approval or completed.
- Submitting while already pending is idempotent.
- Submitting after approval returns an already-complete response.

### Merchant APIs

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/approvals` | Merchant session | List pending manual approvals |
| `POST` | `/api/approvals/[id]` | Merchant session | Approve or reject a pending payment |

Approve request:

```json
{
  "action": "approve",
  "note": "Verified against M-Pesa statement."
}
```

Reject request:

```json
{
  "action": "reject",
  "note": "The confirmation code was not found on our M-Pesa statement."
}
```

Both actions are scoped to the authenticated merchant’s own applications.

---

## 5. Customer flow diagrams

### 5.1 STK Push flow

```text
Customer enters phone
        ↓
POST /sessions/[id]/mpesa (checkout token required)
        ↓
Daraja STK Push sent
        ↓
Checkout polls status every 1.5s
        ↓
Safaricom callback → /api/v1/sync/cb/[token]
        ↓
completeMpesaSession()
        ↓
Status becomes COMPLETED
        ↓
Receipt + email + webhook
```

If the callback is delayed:

```text
Status endpoint queries Daraja (max once every 4s)
        ↓
ResultCode 0 → complete session
ResultCode 1032 → wait at least 90s before failing
No terminal result → keep PENDING
```

### 5.2 Manual Till/Paybill flow

```text
Customer pays manually with Till/Paybill + exact amount
        ↓
Customer submits full M-Pesa confirmation code
        ↓
Session becomes AWAITING_APPROVAL
        ↓
Merchant sees it in /dashboard/approvals
        ↓
Approve → COMPLETED → receipt + webhook
Reject  → FAILED     → customer can resubmit
```

---

## 6. Files changed

### Modified

- `app/api/checkout/test-session/route.ts`
- `app/api/payment-links/[id]/checkout/route.ts`
- `app/api/v1/checkout/sessions/route.ts`
- `app/api/v1/checkout/sessions/[id]/status/route.ts`
- `app/api/v1/checkout/sessions/[id]/mpesa/route.ts`
- `app/api/v1/checkout/sessions/[id]/paypal/order/route.ts`
- `app/api/v1/checkout/sessions/[id]/capture/route.ts`
- `app/c/[sessionId]/page.tsx`
- `components/DashboardShell.tsx`
- `components/DashboardSidebar.tsx`
- `lib/db.ts`
- `lib/mpesaCompletion.ts`

### Merchant website (`Whiz-ID/website`)

- `lib/checkout.ts` — status reconciliation now uses `POST`, and the default gateway URL is `https://checkout.whizpoint.app`.
- `.env.example` — corrected `WHIZPOINT_CHECKOUT_BASE_URL`.

### SDK

- `sdk/src/index.ts` — `sessions.retrieve()` now uses `POST`, and the built `sdk/dist` files were regenerated.
- `public/downloads/whizpoint-checkout-1.0.0.tgz` — repackaged with the same `POST` fix and the correct default base URL.
- Developer docs, homepage samples, footer, and contact page now show `checkout.whizpoint.app` instead of the non-serving `api.whizpoint.app` host.

### Added

- `lib/sessionAccess.ts`
- `app/api/v1/checkout/sessions/[id]/manual-confirm/route.ts`
- `app/api/approvals/route.ts`
- `app/api/approvals/[id]/route.ts`
- `app/dashboard/approvals/page.tsx`
- `app/not-found.tsx`

---

## 7. Verification checklist

### Type check and build

```powershell
cd C:\Users\whizpoint\Documents\codes\checkout
npx tsc --noEmit
npm run build
```

### Manual test — stale-cache regression

1. Create a checkout session and complete it with a real STK Push (or mark it `COMPLETED` in the database during a controlled test).
2. Call `POST /api/v1/checkout/sessions/[id]/status` and confirm it returns `COMPLETED` with the receipt number.
3. Repeat the `POST` several times and confirm the status never reverts to `PENDING`.
4. Confirm the hosted checkout switches to the receipt and redirects to the merchant success URL.
5. Confirm the merchant success page fulfils the order instead of staying pending.

### Manual test — STK Push

1. Create a checkout session and open the returned `checkout_url`.
2. Confirm the URL includes `?t=`.
3. Start an STK Push.
4. Enter the PIN on the phone.
5. Confirm the page shows the receipt within a few seconds of the callback.
6. Confirm the customer email and merchant webhook are dispatched once.

### Manual test — manual Till payment

1. Open a checkout session with M-Pesa configured as a Till.
2. Expand “Can’t receive prompt? Pay manually…”.
3. Complete a real Till payment.
4. Submit the M-Pesa confirmation code.
5. Confirm the customer sees “Awaiting merchant approval”.
6. Open `/dashboard/approvals` as the merchant.
7. Approve the payment and confirm the customer page updates to the receipt.
8. Repeat with rejection and confirm the customer can resubmit.

### Security checks

1. Open a new checkout URL **without** `?t=`.
2. Confirm the status response contains `"access": "limited"`.
3. Confirm customer PII, receipt numbers, PayPal credentials, metadata, and redirect URLs are `null`.
4. Confirm STK Push, PayPal order/capture, and manual confirmation return `403`.
5. Confirm status responses return `Cache-Control: no-store`.

### UI checks

1. Test checkout at 360px, 768px, and 1440px widths.
2. Confirm the logo-only selector slides smoothly.
3. Confirm the pending-approval screen is readable on mobile.
4. Visit a random URL such as `/this-page-does-not-exist` and confirm the new 404 page renders with Navbar and Footer.

---

## 8. Operational notes

### Merchant responsibility

Manual Till/Paybill verification is intentionally merchant-controlled. The merchant must check the submitted confirmation code against their actual M-Pesa statement or SMS before approving. The dashboard includes this warning.

### Review time

The customer UI communicates an expected review time of about 15 minutes. This is a UX expectation, not an automatic timeout. Pending approvals remain in the dashboard until the merchant acts.

### Emails and webhooks

- Manual submission sends a merchant alert email with the confirmation code and a link to `/dashboard/approvals`.
- Approval sends the normal customer receipt and merchant payment alert.
- Approval dispatches `checkout.session.completed`.
- Rejection dispatches `checkout.session.failed`.

Email or webhook failures do not block the checkout state transition.

### Direct C2B callbacks

The existing Daraja C2B confirmation endpoint remains in place. When a direct payment can be matched automatically, it still completes the session. Manual approval remains available when automatic matching is not possible.

---

## 9. Known limitations and follow-ups

- A checkout token is carried in the URL. Cross-origin navigations normally omit the query string through the browser’s default referrer policy, but operators should still avoid logging full checkout URLs in third-party analytics.
- Manual M-Pesa approval depends on the merchant reconciling their M-Pesa statement. There is no Safaricom API that exposes a customer’s confirmation code for arbitrary Till payments.
- The 404 page uses existing public routes only. It does not query session data or expose payment information.
- If the application is deployed behind a proxy that strips custom headers, the token can still be sent as the `t` query parameter on API calls.
- `GET /status` remains for backwards compatibility, but a CDN edge may still serve it stale. All first-party clients (checkout page and merchant website) use `POST /status` for live data.

---

## 10. Deployment order

1. Deploy the application code.
2. Let the first request run `ensureMigrations()` so the new columns and index are created.
3. Open an existing checkout link and a newly created checkout link to confirm backward compatibility.
4. Sign in as a merchant and open `/dashboard/approvals`.
5. Run the STK and manual Till tests above.
6. Check Brevo email logs and webhook logs for successful dispatch.
