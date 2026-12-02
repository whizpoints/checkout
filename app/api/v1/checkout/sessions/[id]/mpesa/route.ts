import { NextResponse } from "next/server";
import { getDb, ensureMigrations } from "@/lib/db";
import { decryptSecret, generateRandomToken } from "@/lib/crypto";
import { initiateStkPush, formatMpesaPhone } from "@/lib/mpesa";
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
    const { phone } = body;

    if (!phone || typeof phone !== "string") {
      return NextResponse.json(
        { error: "Valid mobile phone number is required" },
        { status: 400 }
      );
    }

    const res = await db.execute({
      sql: `SELECT s.*, 
                   a.name as app_name, 
                   a.mpesa_enabled, a.mpesa_shortcode, a.mpesa_passkey_encrypted, 
                   a.mpesa_consumer_key, a.mpesa_consumer_secret_encrypted,
                   a.mpesa_iv, a.mpesa_auth_tag, a.mpesa_mode,
                   a.mpesa_type, a.mpesa_party_b
            FROM checkout_sessions s
            JOIN apps a ON s.app_id = a.id
            WHERE s.id = ?`,
      args: [sessionId],
    });

    if (res.rows.length === 0) {
      return NextResponse.json({ error: "Checkout session not found" }, { status: 404 });
    }

    const session = res.rows[0];

    // Hosted checkout sessions are bearer capabilities. New sessions require
    // the checkout token before any payment can be initiated.
    if (!canAccessSensitiveSessionData(session as Record<string, any>, getCheckoutToken(req))) {
      return NextResponse.json(
        { error: "This checkout link is missing a valid access token. Please reopen the checkout link." },
        { status: 403 }
      );
    }

    if (session.status === "COMPLETED") {
      // This is not an error: the payment already succeeded (often the Daraja
      // callback beat the customer's phone/UI). Return a success-shaped
      // response so the client refreshes and shows the receipt instead of an
      // alarming "Session is already completed" error.
      return NextResponse.json({
        success: true,
        alreadyCompleted: true,
        status: "COMPLETED",
        message: "This payment has already been completed.",
      });
    }

    if (session.status === "AWAITING_APPROVAL") {
      return NextResponse.json(
        { error: "This payment is already awaiting manual verification. Please wait for approval." },
        { status: 409 }
      );
    }

    // Basic per-session STK rate limiting (protects against prompt spamming).
    const requestCount = Number(session.mpesa_request_count || 0);
    const lastRequestMs = session.mpesa_last_request_at
      ? Date.parse(
          String(session.mpesa_last_request_at).includes("T")
            ? String(session.mpesa_last_request_at)
            : `${String(session.mpesa_last_request_at).replace(" ", "T")}Z`
        )
      : 0;
    if (requestCount >= 5) {
      return NextResponse.json(
        { error: "Too many payment prompts for this checkout. Please wait or pay manually using the Till/Paybill details." },
        { status: 429 }
      );
    }
    if (lastRequestMs && Date.now() - lastRequestMs < 30000) {
      return NextResponse.json(
        { error: "Please wait a few seconds before requesting another prompt." },
        { status: 429 }
      );
    }

    // Check if merchant has enabled M-Pesa
    if (!session.mpesa_enabled) {
      return NextResponse.json(
        { error: "M-Pesa is not enabled for this merchant app" },
        { status: 400 }
      );
    }

    // Tenant Daraja credentials
    const consumerKey = session.mpesa_consumer_key as string;
    const shortcode = session.mpesa_shortcode as string;
    const mode = (session.mpesa_mode as "live" | "sandbox") || "live";

    if (!consumerKey || !shortcode || !session.mpesa_passkey_encrypted || !session.mpesa_consumer_secret_encrypted) {
      return NextResponse.json(
        {
          error: "Merchant has not fully configured Safaricom Daraja M-Pesa credentials (Consumer Key, Consumer Secret, Passkey, and Paybill/Till) in Dashboard Settings.",
        },
        { status: 400 }
      );
    }

    let passkey = "";
    try {
      passkey = decryptSecret(
        session.mpesa_passkey_encrypted as string,
        session.mpesa_iv as string,
        session.mpesa_auth_tag as string
      );
    } catch {
      return NextResponse.json(
        {
          error: "Failed to decrypt your M-Pesa Passkey. Please open Merchant Dashboard -> Apps and re-save your Safaricom credentials.",
        },
        { status: 500 }
      );
    }

    let consumerSecret = "";
    if (session.mpesa_consumer_secret_encrypted) {
      try {
        consumerSecret = decryptSecret(
          session.mpesa_consumer_secret_encrypted as string,
          session.mpesa_iv as string,
          session.mpesa_auth_tag as string
        );
      } catch {
        return NextResponse.json(
          {
            error: "Failed to decrypt your M-Pesa Consumer Secret. Please open Merchant Dashboard -> Apps and re-save your Safaricom Consumer Secret.",
          },
          { status: 500 }
        );
      }
    }

    // Ensure neutral callback token exists
    let callbackToken = session.mpesa_callback_token as string;
    if (!callbackToken) {
      callbackToken = generateRandomToken(16);
      await db.execute({
        sql: "UPDATE checkout_sessions SET mpesa_callback_token = ? WHERE id = ?",
        args: [callbackToken, sessionId],
      });
    }

    // IMPORTANT: Neutral callback URL with ZERO money/mpesa/payment/stk keywords
    const forwardedProto = req.headers.get("x-forwarded-proto") || "https";
    const forwardedHost = req.headers.get("x-forwarded-host") || req.headers.get("host");
    const dynamicOrigin = forwardedHost ? `${forwardedProto}://${forwardedHost}` : null;
    const apiHost = (process.env.NEXT_PUBLIC_API_URL || process.env.NEXT_PUBLIC_APP_URL || dynamicOrigin || "https://checkout.whizpoint.app").replace(/\/+$/, "");
    const neutralCallbackUrl = `${apiHost}/api/v1/sync/cb/${callbackToken}`;

    // Convert amount if currency is USD (e.g. 1 USD ~ 130 KES) or use native amount if KES
    let finalKesAmount = Number(session.amount);
    if ((session.currency as string).toUpperCase() === "USD") {
      finalKesAmount = Math.round(finalKesAmount * 130); // 130 KES per USD
    }

    const stkResult = await initiateStkPush({
      consumerKey,
      consumerSecret,
      passkey,
      shortcode,
      partyB: (session.mpesa_party_b as string) || undefined,
      mpesaType: (session.mpesa_type as "paybill" | "till") || "paybill",
      phone,
      amount: finalKesAmount,
      callbackUrl: neutralCallbackUrl,
      accountReference: (session.app_name as string).substring(0, 12),
      transactionDesc: `Order ${sessionId.substring(5, 12)}`,
      mode,
    });

    const formattedPhone = formatMpesaPhone(phone);

    // Save CheckoutRequestID and phone to session
    await db.execute({
      sql: `UPDATE checkout_sessions SET
        payment_method = 'mpesa',
        customer_phone = ?,
        mpesa_checkout_request_id = ?,
        mpesa_error = NULL,
        status = CASE WHEN status = 'FAILED' THEN 'PENDING' ELSE status END,
        mpesa_last_request_at = CURRENT_TIMESTAMP,
        mpesa_request_count = COALESCE(mpesa_request_count, 0) + 1,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?`,
      args: [formattedPhone, stkResult.CheckoutRequestID, sessionId],
    });

    return NextResponse.json({
      success: true,
      checkoutRequestId: stkResult.CheckoutRequestID,
      message: "STK Push sent to your phone. Please enter your M-Pesa PIN to complete payment.",
      amountKes: finalKesAmount,
    });
  } catch (error: any) {
    console.error("M-Pesa STK Push error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to trigger M-Pesa STK push" },
      { status: 500 }
    );
  }
}
