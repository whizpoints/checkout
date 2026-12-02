import { NextResponse } from "next/server";
import { getAppFromApiKey } from "@/lib/auth";
import { getDb, ensureMigrations } from "@/lib/db";
import { decryptSecret, generateRandomToken } from "@/lib/crypto";
import { getPayPalAccessToken, createPayPalOrder } from "@/lib/paypal";
import crypto from "crypto";

export async function POST(req: Request) {
  try {
    await ensureMigrations();
    const db = getDb();

    // Authenticate merchant via API Key
    const authHeader = req.headers.get("authorization");
    const app = await getAppFromApiKey(authHeader);

    if (!app) {
      return NextResponse.json(
        {
          error: "Unauthorized",
          message: "Valid Bearer API Key is required. Example: Authorization: Bearer whiz_live_...",
        },
        { status: 401 }
      );
    }

    const body = await req.json();
    const amount = Number(body.amount);
    const currency = (body.currency || "USD").toUpperCase();
    const description = body.description || null;
    const customer_name = body.customer_name || body.customerName || body.name || null;
    const customer_email = body.customer_email || body.customerEmail || body.email || null;
    const customer_phone = body.customer_phone || body.customerPhone || body.tell || body.phone || null;
    const success_url = body.success_url || body.successUrl;
    const cancel_url = body.cancel_url || body.cancelUrl;

    // Combine top-level metadata and items into rich metadata payload
    const metadata = {
      ...(body.metadata && typeof body.metadata === "object" ? body.metadata : {}),
      ...(body.order_id || body.orderId ? { order_id: body.order_id || body.orderId } : {}),
      ...(body.items && Array.isArray(body.items) ? { items: body.items } : {}),
    };

    // Validation
    if (!amount || typeof amount !== "number" || amount <= 0) {
      return NextResponse.json(
        { error: "Invalid amount. Must be a positive number." },
        { status: 400 }
      );
    }

    if (!success_url || !cancel_url) {
      return NextResponse.json(
        { error: "Both success_url and cancel_url are required." },
        { status: 400 }
      );
    }

    const sessionId = "sess_" + crypto.randomBytes(14).toString("hex");
    const mpesaCallbackToken = generateRandomToken(16); // Neutral token for Safaricom callback
    const checkoutToken = generateRandomToken(24); // Capability token for the hosted checkout UI
    let paypalOrderId: string | null = null;
    let paypalError: string | null = null;

    // If merchant has configured PayPal credentials, pre-create PayPal Order
    if (app.paypal_client_id && app.paypal_secret_encrypted) {
      try {
        const clientSecret = decryptSecret(
          app.paypal_secret_encrypted as string,
          app.paypal_iv as string,
          app.paypal_auth_tag as string
        );

        const mode = (app.paypal_mode as "live" | "sandbox") || "live";
        const accessToken = await getPayPalAccessToken(
          app.paypal_client_id as string,
          clientSecret,
          mode
        );

        const order = await createPayPalOrder(
          accessToken,
          {
            amount,
            currency,
            description: description || `Payment to ${app.name}`,
            customId: sessionId,
          },
          mode
        );

        paypalOrderId = order.id;
      } catch (ppErr: any) {
        paypalError = ppErr?.message || "PayPal pre-creation notice";
        console.warn("PayPal pre-creation notice (can still be initialized at checkout):", paypalError);
      }
    }

    const nowIso = new Date().toISOString();

    await db.execute({
      sql: `INSERT INTO checkout_sessions (
        id, app_id, paypal_order_id, paypal_error, mpesa_callback_token, checkout_token, amount, currency,
        description, customer_name, customer_email, customer_phone, status, success_url, cancel_url, metadata_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?, ?, ?)`,
      args: [
        sessionId,
        app.id,
        paypalOrderId,
        paypalError,
        mpesaCallbackToken,
        checkoutToken,
        amount,
        currency,
        description,
        customer_name,
        customer_email,
        customer_phone,
        success_url,
        cancel_url,
        Object.keys(metadata).length > 0 ? JSON.stringify(metadata) : null,
      ],
    });

    const forwardedProto = req.headers.get("x-forwarded-proto") || "https";
    const forwardedHost = req.headers.get("x-forwarded-host") || req.headers.get("host");
    const dynamicOrigin = forwardedHost ? `${forwardedProto}://${forwardedHost}` : null;
    const host = (process.env.NEXT_PUBLIC_APP_URL || dynamicOrigin || "https://checkout.whizpoint.app").replace(/\/+$/, "");
    const checkoutUrl = `${host}/c/${sessionId}?t=${checkoutToken}`;
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString(); // 1 hour expiry

    return NextResponse.json(
      {
        session_id: sessionId,
        checkout_url: checkoutUrl,
        amount,
        currency,
        status: "PENDING",
        customer: {
          name: customer_name,
          email: customer_email,
          phone: customer_phone,
        },
        description: description || `Payment to ${app.name}`,
        metadata: Object.keys(metadata).length > 0 ? metadata : undefined,
        created_at: nowIso,
        expires_at: expiresAt,
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Create checkout session error:", error);
    return NextResponse.json(
      { error: error?.message || "Internal server error" },
      { status: 500 }
    );
  }
}
