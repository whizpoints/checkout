export interface WhizpointOptions {
  apiKey: string;
  baseUrl?: string;
}

export interface CreateSessionParams {
  amount: number;
  currency?: "USD" | "KES" | "EUR" | "GBP" | string;
  description?: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  tell?: string;
  orderId?: string;
  items?: Array<{ name: string; quantity: number; unitPrice: number }>;
  successUrl: string;
  cancelUrl: string;
  metadata?: Record<string, any>;
}

export interface CheckoutSession {
  sessionId: string;
  checkoutUrl: string;
  amount: number;
  currency: string;
  status: "PENDING" | "COMPLETED" | "FAILED" | "CANCELLED";
  customer?: {
    name?: string | null;
    email?: string | null;
    phone?: string | null;
  };
  description?: string;
  metadata?: Record<string, any>;
  createdAt?: string;
  expiresAt: string;
}

export class WhizpointCheckout {
  private readonly apiKey: string;
  private readonly baseUrl: string;

  constructor(options: WhizpointOptions) {
    if (!options?.apiKey) {
      throw new Error("WhizpointCheckout requires an 'apiKey' (e.g., whiz_live_...)");
    }
    this.apiKey = options.apiKey.trim();
    this.baseUrl = (options.baseUrl || "https://checkout.whizpoint.app").replace(/\/+$/, "");
  }

  public readonly sessions = {
    create: async (params: CreateSessionParams): Promise<CheckoutSession> => {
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
        throw new Error(
          errorBody.error || `Failed to create checkout session: ${response.statusText}`
        );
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

    retrieve: async (sessionId: string) => {
      // POST is intentional: CDN edges cache GET status responses, which can
      // make a completed payment look PENDING for hours. POST is never cached.
      const response = await fetch(
        `${this.baseUrl}/api/v1/checkout/sessions/${sessionId}/status`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${this.apiKey}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to retrieve session: ${response.statusText}`);
      }

      return (await response.json()).session;
    },
  };

  public readonly webhooks = {
    /**
     * Verify the HMAC-SHA256 signature sent in the X-Whizpoint-Signature header.
     * Supports both Node.js crypto and Web Crypto.
     */
    verifySignature: (
      payload: string | Buffer,
      signatureHeader: string,
      webhookSecret: string
    ): boolean => {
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
          if (sigBuffer.length !== expBuffer.length) return false;
          return crypto.timingSafeEqual(sigBuffer, expBuffer);
        }
        return false;
      } catch (err) {
        return false;
      }
    },
  };
}

export default WhizpointCheckout;
