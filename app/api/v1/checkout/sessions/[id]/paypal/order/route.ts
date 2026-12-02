import { NextResponse } from "next/server";
import { getDb, ensureMigrations } from "@/lib/db";
import { decryptSecret } from "@/lib/crypto";
import { getPayPalAccessToken, createPayPalOrder } from "@/lib/paypal";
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

    const res = await db.execute({
      sql: `SELECT s.*, 
                   a.name as app_name, a.paypal_client_id, a.paypal_secret_encrypted, 
                   a.paypal_iv, a.paypal_auth_tag, a.paypal_mode
            FROM checkout_sessions s
            JOIN apps a ON s.app_id = a.id
            WHERE s.id = ?`,
      args: [sessionId],
    });

    if (res.rows.length === 0) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    const session = res.rows[0];

    if (!canAccessSensitiveSessionData(session as Record<string, any>, getCheckoutToken(req))) {
      return NextResponse.json(
        { error: "FORBIDDEN", message: "Invalid or missing checkout access token." },
        { status: 403 }
      );
    }

    // If order already created and cached, return it
    if (session.paypal_order_id) {
      return NextResponse.json({
        success: true,
        orderId: session.paypal_order_id,
      });
    }

    if (!session.paypal_client_id || !session.paypal_secret_encrypted) {
      return NextResponse.json(
        {
          error: "PAYPAL_NOT_CONFIGURED",
          message: "Merchant has not configured their PayPal credentials.",
        },
        { status: 400 }
      );
    }

    // Decrypt credentials
    let clientSecret = "";
    try {
      clientSecret = decryptSecret(
        session.paypal_secret_encrypted as string,
        session.paypal_iv as string,
        session.paypal_auth_tag as string
      );
    } catch {
      return NextResponse.json(
        {
          error: "DECRYPTION_FAILED",
          message: "Failed to decrypt PayPal credentials. Merchant needs to re-save credentials in Dashboard.",
        },
        { status: 500 }
      );
    }

    const mode = (session.paypal_mode as "live" | "sandbox") || "live";

    // Obtain access token
    let accessToken = "";
    try {
      accessToken = await getPayPalAccessToken(
        session.paypal_client_id as string,
        clientSecret,
        mode
      );
    } catch (authErr: any) {
      const errMsg = authErr?.message || "PayPal authentication failed";
      await db.execute({
        sql: "UPDATE checkout_sessions SET paypal_error = ? WHERE id = ?",
        args: [errMsg, sessionId],
      });
      return NextResponse.json(
        {
          error: "AUTH_FAILED",
          message: `PayPal authentication failed. Please verify Client ID and Secret in Dashboard Settings (${mode} mode).`,
        },
        { status: 422 }
      );
    }

    // Create order
    try {
      const order = await createPayPalOrder(
        accessToken,
        {
          amount: Number(session.amount),
          currency: session.currency as string,
          description: (session.description as string) || `Payment to ${session.app_name}`,
          customId: sessionId,
        },
        mode
      );

      await db.execute({
        sql: "UPDATE checkout_sessions SET paypal_order_id = ?, paypal_error = NULL WHERE id = ?",
        args: [order.id, sessionId],
      });

      return NextResponse.json({
        success: true,
        orderId: order.id,
      });
    } catch (orderErr: any) {
      const errMsg = orderErr?.message || "Failed to create PayPal order";
      await db.execute({
        sql: "UPDATE checkout_sessions SET paypal_error = ? WHERE id = ?",
        args: [errMsg, sessionId],
      });

      const isRestricted = errMsg.includes("PAYEE_ACCOUNT_RESTRICTED");

      return NextResponse.json(
        {
          error: isRestricted ? "PAYEE_ACCOUNT_RESTRICTED" : "ORDER_CREATION_FAILED",
          message: isRestricted
            ? "The merchant's PayPal account has temporary restrictions and cannot accept payments. Please switch to M-Pesa above to complete checkout."
            : `PayPal order creation error: ${errMsg}. Please use M-Pesa to pay.`,
        },
        { status: 422 }
      );
    }
  } catch (err: any) {
    console.error("PayPal Order API error:", err);
    return NextResponse.json(
      { error: "SERVER_ERROR", message: err?.message || "Server error initializing PayPal" },
      { status: 500 }
    );
  }
}
