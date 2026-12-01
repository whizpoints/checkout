import { NextResponse } from "next/server";
import { getDb, ensureMigrations } from "@/lib/db";
import { completeMpesaSession, type MpesaSessionRow } from "@/lib/mpesaCompletion";

export const dynamic = "force-dynamic";

export async function POST(
  req: Request,
  { params }: { params: { appId: string } }
) {
  try {
    await ensureMigrations();
    const db = getDb();
    const appId = params.appId;

    const body = await req.json().catch(() => ({}));
    const transId = body.TransID ? String(body.TransID).trim() : "";
    const transAmount = Number(body.TransAmount ?? 0);
    const billRef = body.BillRefNumber ? String(body.BillRefNumber).trim() : "";
    const msisdn = body.MSISDN ? String(body.MSISDN).trim() : null;

    if (!transId || !Number.isFinite(transAmount) || transAmount <= 0) {
      return NextResponse.json({ ResultCode: "0", ResultDesc: "Accepted" });
    }

    const appRes = await db.execute({
      sql: `SELECT a.id, a.name as app_name, a.webhook_url, a.webhook_secret, u.email as merchant_email
            FROM apps a
            JOIN users u ON a.user_id = u.id
            WHERE a.id = ?`,
      args: [appId],
    });

    if (appRes.rows.length === 0) {
      return NextResponse.json({ ResultCode: "0", ResultDesc: "Accepted" });
    }

    const app = appRes.rows[0] as Record<string, any>;
    let matchedSession: Record<string, any> | null = null;

    // 1. Try matching by BillRefNumber (Paybill Account Number = session ID or order_id)
    if (billRef) {
      const refRes = await db.execute({
        sql: `SELECT * FROM checkout_sessions
              WHERE app_id = ? AND status = 'PENDING' AND (id = ? OR metadata_json LIKE ?)
              ORDER BY created_at DESC LIMIT 1`,
        args: [appId, billRef, `%${billRef}%`],
      });
      if (refRes.rows.length > 0) {
        matchedSession = refRes.rows[0] as Record<string, any>;
      }
    }

    // 2. Fallback for Buy Goods / Till: match most recent PENDING session with exact KES amount
    if (!matchedSession) {
      const roundedAmount = Math.round(transAmount);
      const amtRes = await db.execute({
        sql: `SELECT * FROM checkout_sessions
              WHERE app_id = ? AND status = 'PENDING'
                AND ROUND(CASE WHEN UPPER(currency) = 'USD' THEN amount * 130 ELSE amount END) = ?
              ORDER BY created_at DESC LIMIT 1`,
        args: [appId, roundedAmount],
      });
      if (amtRes.rows.length > 0) {
        matchedSession = amtRes.rows[0] as Record<string, any>;
      }
    }

    if (matchedSession) {
      const sessionPayload: MpesaSessionRow = {
        id: String(matchedSession.id),
        app_id: appId,
        amount: matchedSession.amount,
        currency: String(matchedSession.currency),
        description: matchedSession.description as string | null,
        status: String(matchedSession.status),
        customer_name: matchedSession.customer_name as string | null,
        customer_email: matchedSession.customer_email as string | null,
        customer_phone: matchedSession.customer_phone as string | null,
        metadata_json: matchedSession.metadata_json as string | null,
        app_name: String(app.app_name),
        webhook_url: app.webhook_url as string | null,
        webhook_secret: String(app.webhook_secret),
        merchant_email: app.merchant_email as string | null,
      };
      await completeMpesaSession(sessionPayload, transId, msisdn);
    }

    return NextResponse.json({ ResultCode: "0", ResultDesc: "Accepted" });
  } catch (error) {
    console.error("Daraja C2B confirmation error:", error);
    return NextResponse.json({ ResultCode: "0", ResultDesc: "Accepted" });
  }
}
