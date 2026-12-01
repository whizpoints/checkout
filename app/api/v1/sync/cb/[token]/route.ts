import { NextResponse } from "next/server";
import { getDb, ensureMigrations } from "@/lib/db";
import { dispatchMerchantWebhook } from "@/lib/webhook";
import { sendEmail, renderCustomerReceiptHtml, renderMerchantPaymentAlertHtml } from "@/lib/brevo";

export async function POST(
  req: Request,
  { params }: { params: { token: string } }
) {
  try {
    await ensureMigrations();
    const db = getDb();
    const token = params.token;

    const body = await req.json();
    const callbackData = body?.Body?.stkCallback;

    if (!callbackData) {
      return NextResponse.json({ ResultCode: 0, ResultDesc: "Accepted" });
    }

    const { ResultCode, ResultDesc, CheckoutRequestID, CallbackMetadata } = callbackData;

    // Lookup session by callback token or checkout request id
    const res = await db.execute({
      sql: `SELECT s.*, 
                   a.name as app_name, a.webhook_url, a.webhook_secret,
                   u.email as merchant_email
            FROM checkout_sessions s
            JOIN apps a ON s.app_id = a.id
            JOIN users u ON a.user_id = u.id
            WHERE s.mpesa_callback_token = ? OR s.mpesa_checkout_request_id = ?`,
      args: [token, CheckoutRequestID || ""],
    });

    if (res.rows.length === 0) {
      console.warn("Daraja callback received for unknown token:", token);
      return NextResponse.json({ ResultCode: 0, ResultDesc: "Accepted" });
    }

    const session = res.rows[0];
    const sessionId = session.id as string;

    if (ResultCode === 0) {
      // Payment Successful!
      let receiptNumber = "MPESA" + Date.now();
      let paidPhone = session.customer_phone as string;

      if (CallbackMetadata?.Item && Array.isArray(CallbackMetadata.Item)) {
        for (const item of CallbackMetadata.Item) {
          if (item.Name === "MpesaReceiptNumber") {
            receiptNumber = item.Value;
          }
          if (item.Name === "PhoneNumber") {
            paidPhone = String(item.Value);
          }
        }
      }

      await db.execute({
        sql: `UPDATE checkout_sessions SET
          status = 'COMPLETED',
          payment_method = 'mpesa',
          mpesa_receipt_number = ?,
          customer_phone = ?,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ?`,
        args: [receiptNumber, paidPhone, sessionId],
      });

      // Send Brevo customer email if available
      if (session.customer_email) {
        sendEmail({
          to: session.customer_email as string,
          subject: `Payment Receipt: ${session.app_name}`,
          html: renderCustomerReceiptHtml({
            merchantName: session.app_name as string,
            sessionId,
            amount: Number(session.amount),
            currency: session.currency as string,
            description: (session.description as string) || "Order Checkout",
            paymentMethod: "mpesa",
            receiptNumber,
            date: new Date().toLocaleString(),
          }),
          templateType: "customer_receipt",
        }).catch((err) => console.error("Brevo email receipt error:", err));
      }

      // Send Brevo merchant alert email if merchant email available
      if (session.merchant_email) {
        sendEmail({
          to: session.merchant_email as string,
          subject: `Payment Received: ${session.currency} ${Number(session.amount).toLocaleString()} (${session.app_name})`,
          html: renderMerchantPaymentAlertHtml({
            merchantName: session.app_name as string,
            sessionId,
            amount: Number(session.amount),
            currency: session.currency as string,
            customerEmail: (session.customer_email as string) || paidPhone || "M-Pesa Customer",
            paymentMethod: "mpesa",
            referenceNumber: receiptNumber,
            date: new Date().toLocaleString(),
          }),
          templateType: "merchant_alert",
        }).catch((err) => console.error("Brevo merchant payment alert error:", err));
      }

      // Fire merchant signed webhook
      dispatchMerchantWebhook(
        session.webhook_url as string | null,
        session.webhook_secret as string,
        session.app_id as string,
        sessionId,
        {
          event: "checkout.session.completed",
          timestamp: new Date().toISOString(),
          data: {
            sessionId,
            amount: Number(session.amount),
            currency: session.currency as string,
            status: "COMPLETED",
            paymentMethod: "mpesa",
            referenceNumber: receiptNumber,
            customer: {
              name: (session.customer_name as string) || undefined,
              email: (session.customer_email as string) || undefined,
              phone: paidPhone || (session.customer_phone as string) || undefined,
            },
            customerName: (session.customer_name as string) || undefined,
            customerPhone: paidPhone || (session.customer_phone as string) || undefined,
            customerEmail: (session.customer_email as string) || undefined,
            description: (session.description as string) || undefined,
            metadata: session.metadata_json ? JSON.parse(session.metadata_json as string) : undefined,
            date: new Date().toISOString(),
          },
        }
      ).catch((err) => console.error("Webhook dispatch error:", err));
    } else {
      // Payment Failed / Cancelled
      await db.execute({
        sql: `UPDATE checkout_sessions SET
          status = 'FAILED',
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ?`,
        args: [sessionId],
      });

      dispatchMerchantWebhook(
        session.webhook_url as string | null,
        session.webhook_secret as string,
        session.app_id as string,
        sessionId,
        {
          event: "checkout.session.failed",
          timestamp: new Date().toISOString(),
          data: {
            sessionId,
            amount: Number(session.amount),
            currency: session.currency as string,
            status: "FAILED",
            paymentMethod: "mpesa",
            metadata: session.metadata_json ? JSON.parse(session.metadata_json as string) : undefined,
          },
        }
      ).catch((err) => console.error("Webhook dispatch error:", err));
    }

    return NextResponse.json({ ResultCode: 0, ResultDesc: "Accepted" });
  } catch (error: any) {
    console.error("Daraja callback handler error:", error);
    return NextResponse.json({ ResultCode: 0, ResultDesc: "Accepted" });
  }
}
