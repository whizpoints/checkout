import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb, ensureMigrations } from "@/lib/db";
import { generateRandomToken } from "@/lib/crypto";
import crypto from "crypto";

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { appId, amount = 10, currency = "USD", description = "Test Checkout Item" } = body;

    await ensureMigrations();
    const db = getDb();

    // Verify app ownership
    const appCheck = await db.execute({
      sql: "SELECT * FROM apps WHERE id = ? AND user_id = ?",
      args: [appId, user.userId],
    });

    if (appCheck.rows.length === 0) {
      return NextResponse.json({ error: "App not found" }, { status: 404 });
    }

    const app = appCheck.rows[0];
    const sessionId = "sess_" + crypto.randomBytes(14).toString("hex");
    const mpesaCallbackToken = generateRandomToken(16);
    const checkoutToken = generateRandomToken(24);

    const forwardedProto = req.headers.get("x-forwarded-proto") || "https";
    const forwardedHost = req.headers.get("x-forwarded-host") || req.headers.get("host");
    const dynamicOrigin = forwardedHost ? `${forwardedProto}://${forwardedHost}` : null;
    const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || dynamicOrigin || "https://checkout.whizpoint.app").replace(/\/+$/, "");
    const successUrl = `${baseUrl}/dashboard/transactions?test_success=${sessionId}`;
    const cancelUrl = `${baseUrl}/dashboard/transactions?test_cancelled=${sessionId}`;

    await db.execute({
      sql: `INSERT INTO checkout_sessions (
        id, app_id, mpesa_callback_token, checkout_token, amount, currency, description,
        customer_name, customer_email, customer_phone, status, success_url, cancel_url, metadata_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?, ?, ?)`,
      args: [
        sessionId,
        app.id,
        mpesaCallbackToken,
        checkoutToken,
        Number(amount),
        currency.toUpperCase(),
        description,
        user.fullName || "Test Merchant",
        user.email,
        "0740841168",
        successUrl,
        cancelUrl,
        JSON.stringify({ testMode: true, createdFromDashboard: true }),
      ],
    });

    return NextResponse.json({
      success: true,
      sessionId,
      checkoutUrl: `${baseUrl}/c/${sessionId}?t=${checkoutToken}`,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
