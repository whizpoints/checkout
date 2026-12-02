import { NextResponse } from "next/server";
import { getDb, ensureMigrations } from "@/lib/db";
import { decryptSecret } from "@/lib/crypto";
import { getPayPalAccessToken, capturePayPalOrder } from "@/lib/paypal";
import { dispatchMerchantWebhook } from "@/lib/webhook";
import { sendEmail, renderCustomerReceiptHtml, renderMerchantPaymentAlertHtml } from "@/lib/brevo";
import { buildTrackingRedirectUrl } from "@/lib/redirect";
import {
  canAccessSensitiveSessionData,
  getCheckoutToken,
} from "@/lib/sessionAccess";

export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    await ensureMigrations();
    const db = getDb();
    const sessionId = params.id;
    const body = await req.json();
    const { orderId } = body;
    const bodyToken = typeof body.token === "string" ? body.token : null;

    // Load session, merchant app, and merchant user
    const res = await db.execute({
      sql: `SELECT s.*, 
                   a.name as app_name, a.paypal_client_id, a.paypal_secret_encrypted, 
                   a.paypal_iv, a.paypal_auth_tag, a.paypal_mode, 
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

    const session = res.rows[0];

    if (
      !canAccessSensitiveSessionData(
        session as Record<string, any>,
        getCheckoutToken(req) || bodyToken
      )
    ) {
      return NextResponse.json(
        { error: "Invalid or missing checkout access token." },
        { status: 403 }
      );
    }

    if (session.status === "COMPLETED") {
      const redirectUrl = buildTrackingRedirectUrl(session.success_url as string, {
        sessionId,
        status: "completed",
        amount: Number(session.amount),
        currency: session.currency as string,
        customerName: session.customer_name as string | null,
        customerEmail: session.customer_email as string | null,
        customerPhone: session.customer_phone as string | null,
        paymentMethod: (session.payment_method as string) || "paypal",
        referenceNumber: (session.paypal_order_id || session.mpesa_receipt_number || "") as string,
        date: session.updated_at as string | null,
      });
      return NextResponse.json({ success: true, redirect_url: redirectUrl });
    }

    const targetOrderId = orderId || session.paypal_order_id;
    if (!targetOrderId) {
      return NextResponse.json({ error: "Missing PayPal Order ID" }, { status: 400 });
    }

    // Decrypt merchant PayPal credentials
    const clientSecret = decryptSecret(
      session.paypal_secret_encrypted as string,
      session.paypal_iv as string,
      session.paypal_auth_tag as string
    );

    const mode = (session.paypal_mode as "live" | "sandbox") || "live";
    const accessToken = await getPayPalAccessToken(
      session.paypal_client_id as string,
      clientSecret,
      mode
    );

    // Capture PayPal order
    const captureResult = await capturePayPalOrder(accessToken, targetOrderId, mode);

    let captureId = "";
    if (captureResult.purchase_units?.[0]?.payments?.captures?.[0]?.id) {
      captureId = captureResult.purchase_units[0].payments.captures[0].id;
    }

    const customerEmail =
      (session.customer_email as string) || captureResult.payer?.email_address;
    const payerName =
      (session.customer_name as string) ||
      (captureResult.payer?.name
        ? `${captureResult.payer.name.given_name || ""} ${captureResult.payer.name.surname || ""}`.trim()
        : null);

    // Update database status
    await db.execute({
      sql: `UPDATE checkout_sessions SET
        status = 'COMPLETED',
        payment_method = 'paypal',
        paypal_order_id = ?,
        customer_name = COALESCE(customer_name, ?),
        customer_email = COALESCE(customer_email, ?),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?`,
      args: [targetOrderId, payerName, customerEmail || null, sessionId],
    });

    // Prepare rich tracking redirect URL
    const redirectUrl = buildTrackingRedirectUrl(session.success_url as string, {
      sessionId,
      status: "completed",
      amount: Number(session.amount),
      currency: session.currency as string,
      customerName: payerName,
      customerEmail: customerEmail || null,
      customerPhone: session.customer_phone as string | null,
      paymentMethod: "paypal",
      referenceNumber: captureId || targetOrderId,
      date: new Date().toISOString(),
    });

    // Send Brevo customer email receipt if email available
    if (customerEmail) {
      sendEmail({
        to: customerEmail,
        subject: `Payment Receipt: ${session.app_name}`,
        html: renderCustomerReceiptHtml({
          merchantName: session.app_name as string,
          sessionId,
          amount: Number(session.amount),
          currency: session.currency as string,
          description: (session.description as string) || "Order Checkout",
          paymentMethod: "paypal",
          receiptNumber: captureId || targetOrderId,
          date: new Date().toLocaleString(),
        }),
        templateType: "customer_receipt",
      }).catch((err) => console.error("Receipt email error:", err));
    }

    // Send Brevo merchant payment received alert
    if (session.merchant_email) {
      sendEmail({
        to: session.merchant_email as string,
        subject: `Payment Received: ${session.currency} ${Number(session.amount).toFixed(2)} (${session.app_name})`,
        html: renderMerchantPaymentAlertHtml({
          merchantName: session.app_name as string,
          sessionId,
          amount: Number(session.amount),
          currency: session.currency as string,
          paymentMethod: "paypal",
          customerEmail: customerEmail || undefined,
          referenceNumber: captureId || targetOrderId,
          date: new Date().toLocaleString(),
        }),
        templateType: "merchant_alert",
      }).catch((err) => console.error("Merchant alert email error:", err));
    }

    // Fire asynchronous signed webhook to merchant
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
          paymentMethod: "paypal",
          referenceNumber: captureId || targetOrderId,
          customer: {
            name: payerName || undefined,
            email: customerEmail || undefined,
            phone: (session.customer_phone as string) || undefined,
          },
          customerEmail: customerEmail || undefined,
          customerPhone: (session.customer_phone as string) || undefined,
          customerName: payerName || undefined,
          description: (session.description as string) || undefined,
          metadata: session.metadata_json ? JSON.parse(session.metadata_json as string) : undefined,
          date: new Date().toISOString(),
        },
      }
    ).catch((err) => console.error("Webhook dispatch error:", err));

    return NextResponse.json({
      success: true,
      status: "COMPLETED",
      redirect_url: redirectUrl.toString(),
    });
  } catch (error: any) {
    console.error("PayPal Capture error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to capture payment" },
      { status: 500 }
    );
  }
}
