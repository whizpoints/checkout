import { getDb, ensureMigrations } from "./db";
import { generateWebhookSignature } from "./crypto";
import crypto from "crypto";

export interface WebhookEventPayload {
  event: "checkout.session.completed" | "checkout.session.failed";
  timestamp: string;
  data: {
    sessionId: string;
    amount: number;
    currency: string;
    status: string;
    paymentMethod: "paypal" | "mpesa";
    referenceNumber?: string;
    customer?: {
      name?: string;
      email?: string;
      phone?: string;
    };
    customerName?: string;
    customerEmail?: string;
    customerPhone?: string;
    description?: string;
    metadata?: any;
    date?: string;
  };
}

/**
 * Dispatch an asynchronous signed HTTP POST webhook to the merchant's endpoint.
 * Signs the payload with HMAC-SHA256 in header `X-Whizpoint-Signature`.
 */
export async function dispatchMerchantWebhook(
  targetUrl: string | null,
  webhookSecret: string,
  appId: string,
  sessionId: string,
  payload: WebhookEventPayload
): Promise<void> {
  if (!targetUrl || !targetUrl.startsWith("http")) {
    return; // No valid webhook endpoint configured for this app
  }

  await ensureMigrations();
  const db = getDb();
  const logId = "log_" + crypto.randomBytes(12).toString("hex");

  const jsonString = JSON.stringify(payload);
  const signature = generateWebhookSignature(jsonString, webhookSecret);

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000); // 8s timeout

    const res = await fetch(targetUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Whizpoint-Signature": signature,
        "User-Agent": "Whizpoint-Checkout-Webhook/1.0",
      },
      body: jsonString,
      signal: controller.signal,
    });

    clearTimeout(timeout);
    const responseBody = await res.text();

    await db.execute({
      sql: `INSERT INTO webhook_logs (id, session_id, app_id, target_url, status_code, response_body)
            VALUES (?, ?, ?, ?, ?, ?)`,
      args: [logId, sessionId, appId, targetUrl, res.status, responseBody.substring(0, 500)],
    });
  } catch (err: any) {
    console.error(`Failed to dispatch webhook to ${targetUrl}:`, err?.message);
    await db.execute({
      sql: `INSERT INTO webhook_logs (id, session_id, app_id, target_url, status_code, response_body)
            VALUES (?, ?, ?, ?, ?, ?)`,
      args: [logId, sessionId, appId, targetUrl, 0, `Network/Timeout error: ${err?.message}`],
    });
  }
}
