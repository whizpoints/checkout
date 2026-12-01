import { NextResponse } from "next/server";
import { getDb, ensureMigrations } from "@/lib/db";
import {
  completeMpesaSession,
  failMpesaSession,
  type MpesaSessionRow,
} from "@/lib/mpesaCompletion";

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

    const session = res.rows[0] as unknown as MpesaSessionRow;

    if (ResultCode === 0) {
      let receiptNumber = "MPESA" + Date.now();
      let paidPhone = session.customer_phone || null;

      if (CallbackMetadata?.Item && Array.isArray(CallbackMetadata.Item)) {
        for (const item of CallbackMetadata.Item) {
          if (item.Name === "MpesaReceiptNumber") {
            receiptNumber = String(item.Value);
          }
          if (item.Name === "PhoneNumber") {
            paidPhone = String(item.Value);
          }
        }
      }

      await completeMpesaSession(session, receiptNumber, paidPhone);
    } else {
      await failMpesaSession(session, ResultDesc);
    }

    return NextResponse.json({ ResultCode: 0, ResultDesc: "Accepted" });
  } catch (error: any) {
    console.error("Daraja callback handler error:", error);
    return NextResponse.json({ ResultCode: 0, ResultDesc: "Accepted" });
  }
}
