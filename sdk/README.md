# @whizpoint/checkout

The lightweight, zero-dependency official Node.js / TypeScript SDK for **Whizpoint Checkout** (by Whizpoint Solutions).

Integrate multi-tenant **PayPal** and Safaricom **M-Pesa Express (STK Push)** into any application with zero PCI burden and sub-second redirect flows.

## Installation

```bash
npm install @whizpoint/checkout
# or
pnpm add @whizpoint/checkout
# or
yarn add @whizpoint/checkout
```

## Quickstart

```typescript
import { WhizpointCheckout } from "@whizpoint/checkout";

const checkout = new WhizpointCheckout({
  apiKey: process.env.WHIZPOINT_API_KEY!, // e.g. whiz_live_...
  baseUrl: "https://checkout.whizpoint.app", // optional, defaults to https://checkout.whizpoint.app
});

// 1. Create a hosted checkout session
const session = await checkout.sessions.create({
  amount: 49.99,
  currency: "USD", // or "KES"
  description: "Annual Pro Subscription",
  customerEmail: "buyer@example.com",
  customerPhone: "0740841168", // optional, pre-fills M-Pesa STK prompt
  successUrl: "https://your-store.com/order/success",
  cancelUrl: "https://your-store.com/order/cancel",
  metadata: {
    userId: "usr_12345",
    plan: "pro_annual",
  },
});

console.log("Redirect customer to:", session.checkoutUrl);
```

## Verifying Webhooks

Whizpoint Checkout signs all outgoing webhook HTTP POST requests with an `HMAC-SHA256` signature in the `X-Whizpoint-Signature` header.

```typescript
import { WhizpointCheckout } from "@whizpoint/checkout";

const isValid = checkout.webhooks.verifySignature(
  rawRequestBody,
  req.headers["x-whizpoint-signature"],
  process.env.WHIZPOINT_WEBHOOK_SECRET!
);

if (!isValid) {
  return res.status(401).send("Invalid signature");
}
```

## Support & Contact

- **WhatsApp & Phone:** +254 740 841 168
- **Platform Web:** https://checkout.whizpoint.app
- **API Endpoint:** https://checkout.whizpoint.app
