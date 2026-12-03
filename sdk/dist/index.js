"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WhizpointCheckout = void 0;
class WhizpointCheckout {
    apiKey;
    baseUrl;
    constructor(options) {
        if (!options?.apiKey) {
            throw new Error("WhizpointCheckout requires an 'apiKey' (e.g., whiz_live_...)");
        }
        this.apiKey = options.apiKey.trim();
        this.baseUrl = (options.baseUrl || "https://checkout.whizpoint.app").replace(/\/+$/, "");
    }
    sessions = {
        create: async (params) => {
            const response = await fetch(`${this.baseUrl}/api/v1/checkout/sessions`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${this.apiKey}`,
                },
                body: JSON.stringify({
                    amount: params.amount,
                    currency: params.currency || "USD",
                    description: params.description,
                    customer_name: params.customerName,
                    customer_email: params.customerEmail,
                    customer_phone: params.customerPhone || params.tell,
                    success_url: params.successUrl,
                    cancel_url: params.cancelUrl,
                    order_id: params.orderId,
                    items: params.items,
                    metadata: params.metadata,
                }),
            });
            if (!response.ok) {
                const errorBody = await response.json().catch(() => ({}));
                throw new Error(errorBody.error || `Failed to create checkout session: ${response.statusText}`);
            }
            const data = await response.json();
            return {
                sessionId: data.session_id,
                checkoutUrl: data.checkout_url,
                amount: data.amount,
                currency: data.currency,
                status: data.status,
                customer: data.customer,
                description: data.description,
                metadata: data.metadata,
                createdAt: data.created_at,
                expiresAt: data.expires_at,
            };
        },
        retrieve: async (sessionId) => {
            // POST is intentional: CDN edges cache GET status responses, which can
            // make a completed payment look PENDING for hours. POST is never cached.
            const response = await fetch(`${this.baseUrl}/api/v1/checkout/sessions/${sessionId}/status`, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${this.apiKey}`,
                },
            });
            if (!response.ok) {
                throw new Error(`Failed to retrieve session: ${response.statusText}`);
            }
            return (await response.json()).session;
        },
    };
    webhooks = {
        /**
         * Verify the HMAC-SHA256 signature sent in the X-Whizpoint-Signature header.
         * Supports both Node.js crypto and Web Crypto.
         */
        verifySignature: (payload, signatureHeader, webhookSecret) => {
            try {
                const rawPayload = typeof payload === "string" ? payload : payload.toString("utf8");
                // Use Node.js crypto if present
                if (typeof require !== "undefined") {
                    const crypto = require("crypto");
                    const expected = crypto
                        .createHmac("sha256", webhookSecret)
                        .update(rawPayload)
                        .digest("hex");
                    const sigBuffer = Buffer.from(signatureHeader, "hex");
                    const expBuffer = Buffer.from(expected, "hex");
                    if (sigBuffer.length !== expBuffer.length)
                        return false;
                    return crypto.timingSafeEqual(sigBuffer, expBuffer);
                }
                return false;
            }
            catch (err) {
                return false;
            }
        },
    };
}
exports.WhizpointCheckout = WhizpointCheckout;
exports.default = WhizpointCheckout;
//# sourceMappingURL=index.js.map