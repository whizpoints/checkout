import { NextResponse } from "next/server";
import { getDb, ensureMigrations } from "@/lib/db";
import { decryptSecret, generateRandomToken } from "@/lib/crypto";
import { getPayPalAccessToken, createPayPalOrder } from "@/lib/paypal";
import crypto from "crypto";

export async function POST(req: Request, { params }: { params: { id: string } }) {
  try {
    await ensureMigrations();
    const db = getDb();
    const linkId = params.id;

    // Fetch payment link and associated app
    const res = await db.execute({
      sql: `SELECT pl.id, pl.app_id, pl.title, pl.description, pl.amount, pl.currency, 
                   pl.is_active, pl.redirect_url,
                   a.id as app_id, a.name as app_name, a.brand_logo_url, a.paypal_client_id,
                   a.paypal_secret_encrypted, a.paypal_iv, a.paypal_auth_tag, a.paypal_mode
            FROM payment_links pl
            JOIN apps a ON pl.app_id = a.id
            WHERE pl.id = ?`,
      args: [linkId],
    });

    if (res.rows.length === 0) {
      return NextResponse.json({ error: "Payment link not found" }, { status: 404 });
    }

    const link = res.rows[0];
    if (!link.is_active) {
      return NextResponse.json({ error: "This payment link has been deactivated." }, { status: 400 });
    }

    const body = await req.json().catch(() => ({}));
    const customerName = body.customerName || body.name || null;
    const customerEmail = body.customerEmail || body.email || null;
    const customerPhone = body.customerPhone || body.phone || null;

    const sessionId = "sess_" + crypto.randomBytes(14).toString("hex");
    const mpesaCallbackToken = generateRandomToken(16);
    const checkoutToken = generateRandomToken(24);
    const checkoutUrl = `/c/${sessionId}?t=${checkoutToken}`;
    let paypalOrderId: string | null = null;
    let paypalError: string | null = null;

    // Check if PayPal is configured
    if (link.paypal_client_id && link.paypal_secret_encrypted) {
      try {
        const clientSecret = decryptSecret(
          link.paypal_secret_encrypted as string,
          link.paypal_iv as string,
          link.paypal_auth_tag as string
        );
        const ppToken = await getPayPalAccessToken(
          link.paypal_client_id as string,
          clientSecret,
          (link.paypal_mode as any) || "live"
        );
        const ppOrder = await createPayPalOrder(
          ppToken,
          {
            amount: Number(link.amount),
            currency: link.currency as string,
            description: link.title as string,
          },
          (link.paypal_mode as any) || "live"
        );
        paypalOrderId = ppOrder.id;
      } catch (err: any) {
        console.error("Payment Link PayPal init error:", err);
        paypalError = err.message || "PayPal initialization unavailable";
      }
    }

    // When there is no external redirect URL, the receipt should return to the
    // tokenised hosted checkout page so private receipt data remains available.
    const successUrl = link.redirect_url || checkoutUrl;
    const cancelUrl = link.redirect_url || `/l/${link.id}`;

    await db.execute({
      sql: `INSERT INTO checkout_sessions (
        id, app_id, amount, currency, description, 
        customer_name, customer_email, customer_phone,
        status, success_url, cancel_url, mpesa_callback_token, checkout_token,
        paypal_order_id, paypal_error, metadata_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        sessionId,
        link.app_id,
        Number(link.amount),
        link.currency,
        link.title + (link.description ? ` - ${link.description}` : ""),
        customerName,
        customerEmail,
        customerPhone,
        successUrl,
        cancelUrl,
        mpesaCallbackToken,
        checkoutToken,
        paypalOrderId,
        paypalError,
        JSON.stringify({ payment_link_id: link.id, source: "payment_link" }),
      ],
    });

    return NextResponse.json({
      success: true,
      sessionId,
      checkoutUrl,
    });
  } catch (error: any) {
    console.error("Payment link checkout error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
