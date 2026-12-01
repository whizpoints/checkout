import { NextResponse } from "next/server";
import { getDb, ensureMigrations } from "@/lib/db";
import { decryptSecret } from "@/lib/crypto";
import { queryStkPushStatus } from "@/lib/mpesa";
import {
  completeMpesaSession,
  failMpesaSession,
  type MpesaSessionRow,
} from "@/lib/mpesaCompletion";
import { buildTrackingRedirectUrl } from "@/lib/redirect";

export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    await ensureMigrations();
    const db = getDb();
    const sessionId = params.id;

    const res = await db.execute({
      sql: `SELECT s.id, s.app_id, s.amount, s.currency, s.description, s.status, 
                   s.payment_method, s.paypal_order_id, s.paypal_error, s.mpesa_receipt_number,
                   s.mpesa_checkout_request_id,
                   s.customer_name, s.customer_email, s.customer_phone, 
                   s.success_url, s.cancel_url, s.metadata_json, s.created_at,
                   a.name as app_name, a.brand_logo_url, a.brand_color, a.paypal_client_id, a.paypal_mode,
                   a.mpesa_enabled, a.mpesa_shortcode, a.mpesa_type, a.mpesa_party_b,
                   a.mpesa_consumer_key, a.mpesa_consumer_secret_encrypted, a.mpesa_passkey_encrypted,
                   a.mpesa_iv, a.mpesa_auth_tag, a.mpesa_mode,
                   a.webhook_url, a.webhook_secret,
                   u.email as merchant_email
            FROM checkout_sessions s
            JOIN apps a ON s.app_id = a.id
            JOIN users u ON a.user_id = u.id
            WHERE s.id = ?`,
      args: [sessionId],
    });

    if (res.rows.length === 0) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    const session = res.rows[0] as Record<string, any>;
    let mpesaError: string | null = null;

    // Fallback: if still PENDING with an active M-Pesa STK CheckoutRequestID,
    // query Daraja directly in case the async callback is delayed or unreachable.
    if (
      session.status === "PENDING" &&
      session.mpesa_checkout_request_id &&
      session.mpesa_consumer_key &&
      session.mpesa_consumer_secret_encrypted &&
      session.mpesa_passkey_encrypted &&
      session.mpesa_shortcode
    ) {
      try {
        const passkey = decryptSecret(
          session.mpesa_passkey_encrypted,
          session.mpesa_iv,
          session.mpesa_auth_tag
        );
        const consumerSecret = decryptSecret(
          session.mpesa_consumer_secret_encrypted,
          session.mpesa_iv,
          session.mpesa_auth_tag
        );
        const stkStatus = await queryStkPushStatus({
          consumerKey: session.mpesa_consumer_key,
          consumerSecret,
          passkey,
          shortcode: session.mpesa_shortcode,
          checkoutRequestId: session.mpesa_checkout_request_id,
          mode: (session.mpesa_mode as "live" | "sandbox") || "live",
        });

        if (stkStatus && stkStatus.ResultCode !== undefined && !stkStatus.errorCode) {
          const code = String(stkStatus.ResultCode);
          if (code === "0") {
            const fallbackReceipt = `MPESA-${String(session.mpesa_checkout_request_id).slice(-8)}`;
            await completeMpesaSession(
              session as unknown as MpesaSessionRow,
              fallbackReceipt,
              session.customer_phone
            );
            session.status = "COMPLETED";
            session.payment_method = "mpesa";
            session.mpesa_receipt_number = fallbackReceipt;
          } else {
            mpesaError = stkStatus.ResultDesc || "M-Pesa transaction was cancelled or failed.";
            await failMpesaSession(session as unknown as MpesaSessionRow, mpesaError);
            session.status = "FAILED";
          }
        }
      } catch (stkErr) {
        console.warn("Daraja STK query fallback notice:", stkErr);
      }
    }
    const metadata = session.metadata_json ? JSON.parse(session.metadata_json as string) : null;
    const refNum = (session.mpesa_receipt_number || session.paypal_order_id || null) as string | null;

    const successRedirectUrl = buildTrackingRedirectUrl(session.success_url as string, {
      sessionId: session.id as string,
      status: "completed",
      amount: Number(session.amount),
      currency: session.currency as string,
      customerName: session.customer_name as string | null,
      customerEmail: session.customer_email as string | null,
      customerPhone: session.customer_phone as string | null,
      paymentMethod: session.payment_method as string | null,
      referenceNumber: refNum,
      orderId: metadata?.order_id || null,
      date: session.created_at as string | null,
    });

    const cancelRedirectUrl = buildTrackingRedirectUrl(session.cancel_url as string, {
      sessionId: session.id as string,
      status: "cancelled",
      customerName: session.customer_name as string | null,
      customerEmail: session.customer_email as string | null,
      customerPhone: session.customer_phone as string | null,
    });

    return NextResponse.json({
      session: {
        id: session.id,
        amount: Number(session.amount),
        currency: session.currency,
        description: session.description,
        status: session.status,
        paymentMethod: session.payment_method,
        paypalOrderId: session.paypal_order_id,
        paypalError: session.paypal_error,
        paypalClientId: session.paypal_client_id,
        paypalMode: session.paypal_mode || "live",
        mpesaEnabled: Boolean(session.mpesa_enabled),
        mpesaShortcode: session.mpesa_shortcode,
        mpesaType: session.mpesa_type || "paybill",
        mpesaPartyB: session.mpesa_party_b || session.mpesa_shortcode,
        mpesaReceiptNumber: session.mpesa_receipt_number,
        mpesaError,
        customerName: session.customer_name,
        customerEmail: session.customer_email,
        customerPhone: session.customer_phone,
        appName: session.app_name,
        brandLogoUrl: session.brand_logo_url,
        brandColor: (session.brand_color as string) || "#0f172a",
        successUrl: session.success_url,
        cancelUrl: session.cancel_url,
        successRedirectUrl,
        cancelRedirectUrl,
        metadata,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
