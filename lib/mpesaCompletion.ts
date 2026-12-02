import { getDb } from "@/lib/db";
import { dispatchMerchantWebhook } from "@/lib/webhook";
import {
  sendEmail,
  renderCustomerReceiptHtml,
  renderMerchantPaymentAlertHtml,
} from "@/lib/brevo";

export interface MpesaSessionRow {
  id: string;
  app_id: string;
  amount: number | string;
  currency: string;
  description?: string | null;
  status: string;
  customer_name?: string | null;
  customer_email?: string | null;
  customer_phone?: string | null;
  metadata_json?: string | null;
  app_name: string;
  webhook_url?: string | null;
  webhook_secret: string;
  merchant_email?: string | null;
}

/**
 * Idempotently mark an M-Pesa checkout session as COMPLETED and dispatch
 * receipts and the merchant webhook only on the first transition.
 */
export async function completeMpesaSession(
  session: MpesaSessionRow,
  receiptNumber: string,
  paidPhone?: string | null
): Promise<{ transitioned: boolean }> {
  const db = getDb();
  const phoneToSave = paidPhone || session.customer_phone || null;

  const updateRes = await db.execute({
    sql: `UPDATE checkout_sessions SET
      status = 'COMPLETED',
      payment_method = 'mpesa',
      mpesa_receipt_number = ?,
      mpesa_error = NULL,
      customer_phone = COALESCE(?, customer_phone),
      manual_review_status = CASE
        WHEN manual_review_status = 'PENDING' THEN 'APPROVED'
        ELSE manual_review_status
      END,
      manual_reviewed_at = CASE
        WHEN manual_review_status = 'PENDING' THEN CURRENT_TIMESTAMP
        ELSE manual_reviewed_at
      END,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ? AND status != 'COMPLETED'`,
    args: [receiptNumber, phoneToSave, session.id],
  });

  if (!updateRes.rowsAffected || updateRes.rowsAffected === 0) {
    // If a callback arrives later with a real Safaricom receipt number, upgrade a fallback receipt.
    if (receiptNumber && !receiptNumber.startsWith("MPESA-")) {
      await db.execute({
        sql: `UPDATE checkout_sessions SET
          mpesa_receipt_number = ?,
          customer_phone = COALESCE(?, customer_phone),
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ? AND (mpesa_receipt_number IS NULL OR mpesa_receipt_number LIKE 'MPESA-%')`,
        args: [receiptNumber, phoneToSave, session.id],
      });
    }
    return { transitioned: false };
  }

  const sessionId = session.id;
  const amount = Number(session.amount);

  if (session.customer_email) {
    sendEmail({
      to: session.customer_email,
      subject: `Payment Receipt: ${session.app_name}`,
      html: renderCustomerReceiptHtml({
        merchantName: session.app_name,
        sessionId,
        amount,
        currency: session.currency,
        description: session.description || "Order Checkout",
        paymentMethod: "mpesa",
        receiptNumber,
        date: new Date().toLocaleString(),
      }),
      templateType: "customer_receipt",
    }).catch((err) => console.error("Brevo email receipt error:", err));
  }

  if (session.merchant_email) {
    sendEmail({
      to: session.merchant_email,
      subject: `Payment Received: ${session.currency} ${amount.toLocaleString()} (${session.app_name})`,
      html: renderMerchantPaymentAlertHtml({
        merchantName: session.app_name,
        sessionId,
        amount,
        currency: session.currency,
        customerEmail: session.customer_email || phoneToSave || "M-Pesa Customer",
        paymentMethod: "mpesa",
        referenceNumber: receiptNumber,
        date: new Date().toLocaleString(),
      }),
      templateType: "merchant_alert",
    }).catch((err) => console.error("Brevo merchant payment alert error:", err));
  }

  dispatchMerchantWebhook(
    session.webhook_url || null,
    session.webhook_secret,
    session.app_id,
    sessionId,
    {
      event: "checkout.session.completed",
      timestamp: new Date().toISOString(),
      data: {
        sessionId,
        amount,
        currency: session.currency,
        status: "COMPLETED",
        paymentMethod: "mpesa",
        referenceNumber: receiptNumber,
        customer: {
          name: session.customer_name || undefined,
          email: session.customer_email || undefined,
          phone: phoneToSave || undefined,
        },
        customerName: session.customer_name || undefined,
        customerPhone: phoneToSave || undefined,
        customerEmail: session.customer_email || undefined,
        description: session.description || undefined,
        metadata: session.metadata_json ? JSON.parse(session.metadata_json) : undefined,
        date: new Date().toISOString(),
      },
    }
  ).catch((err) => console.error("Webhook dispatch error:", err));

  return { transitioned: true };
}

/**
 * Idempotently mark a PENDING M-Pesa checkout session as FAILED and notify
 * the merchant webhook once.
 */
export async function failMpesaSession(
  session: MpesaSessionRow,
  reason?: string
): Promise<{ transitioned: boolean }> {
  const db = getDb();
  const updateRes = await db.execute({
    sql: `UPDATE checkout_sessions SET
      status = 'FAILED',
      mpesa_error = COALESCE(?, mpesa_error),
      manual_review_status = CASE
        WHEN manual_review_status = 'PENDING' THEN 'REJECTED'
        ELSE manual_review_status
      END,
      manual_reviewed_at = CASE
        WHEN manual_review_status = 'PENDING' THEN CURRENT_TIMESTAMP
        ELSE manual_reviewed_at
      END,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ? AND status IN ('PENDING', 'AWAITING_APPROVAL')`,
    args: [reason || null, session.id],
  });

  if (!updateRes.rowsAffected || updateRes.rowsAffected === 0) {
    return { transitioned: false };
  }

  dispatchMerchantWebhook(
    session.webhook_url || null,
    session.webhook_secret,
    session.app_id,
    session.id,
    {
      event: "checkout.session.failed",
      timestamp: new Date().toISOString(),
      data: {
        sessionId: session.id,
        amount: Number(session.amount),
        currency: session.currency,
        status: "FAILED",
        paymentMethod: "mpesa",
        metadata: reason ? { reason } : undefined,
      },
    }
  ).catch((err) => console.error("Webhook dispatch error:", err));

  return { transitioned: true };
}
