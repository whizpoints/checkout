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
    items?: Array<{
        name: string;
        quantity: number;
        unitPrice: number;
    }>;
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
export declare class WhizpointCheckout {
    private readonly apiKey;
    private readonly baseUrl;
    constructor(options: WhizpointOptions);
    readonly sessions: {
        create: (params: CreateSessionParams) => Promise<CheckoutSession>;
        retrieve: (sessionId: string) => Promise<any>;
    };
    readonly webhooks: {
        /**
         * Verify the HMAC-SHA256 signature sent in the X-Whizpoint-Signature header.
         * Supports both Node.js crypto and Web Crypto.
         */
        verifySignature: (payload: string | Buffer, signatureHeader: string, webhookSecret: string) => boolean;
    };
}
export default WhizpointCheckout;
//# sourceMappingURL=index.d.ts.map