import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb, ensureMigrations } from "@/lib/db";
import {
  completeMpesaSession,
  failMpesaSession,
  type MpesaSessionRow,
} from "@/lib/mpesaCompletion";

export const dynamic = "force-dynamic";

export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await ensureMigrations();
    const db = getDb();
    const body = await req.json().catch(() => ({}));
    const action = String(body.action || "").toLowerCase();
    const note = typeof body.note === "string" ? body.note.trim().slice(0, 500) : null;

    if (action !== "approve" && action !== "reject") {
      return NextResponse.json(
        { error: "action must be either 'approve' or 'reject'." },
        { status: 400 }
      );
    }

    const res = await db.execute({
      sql: `SELECT s.*, a.name as app_name, a.webhook_url, a.webhook_secret,
                   u.email as merchant_email
            FROM checkout_sessions s
            JOIN apps a ON s.app_id = a.id
            JOIN users u ON a.user_id = u.id
            WHERE s.id = ? AND a.user_id = ?`,
      args: [params.id, user.userId],
    });

    if (res.rows.length === 0) {
      return NextResponse.json({ error: "Pending payment not found." }, { status: 404 });
    }

    const session = res.rows[0] as Record<string, any>;

    if (session.status !== "AWAITING_APPROVAL" || session.manual_review_status !== "PENDING") {
      return NextResponse.json(
        { error: "This payment has already been reviewed or is no longer pending." },
        { status: 409 }
      );
    }

    if (action === "approve") {
      const receiptCode =
        String(session.mpesa_receipt_number || "").trim() ||
        `MANUAL-${String(session.id).slice(-8).toUpperCase()}`;

      await completeMpesaSession(
        session as unknown as MpesaSessionRow,
        receiptCode,
        session.customer_phone || null
      );

      await db.execute({
        sql: `UPDATE checkout_sessions SET
          manual_review_status = 'APPROVED',
          manual_reviewed_at = CURRENT_TIMESTAMP,
          manual_review_note = ?,
          mpesa_error = NULL,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ?`,
        args: [note, params.id],
      });

      return NextResponse.json({
        success: true,
        status: "COMPLETED",
        message: "Payment approved. The customer receipt and merchant webhook have been dispatched.",
      });
    }

    const rejectionReason =
      note || "The supplied M-Pesa confirmation code could not be verified. Please contact the merchant.";

    await db.execute({
      sql: `UPDATE checkout_sessions SET
        manual_review_status = 'REJECTED',
        manual_reviewed_at = CURRENT_TIMESTAMP,
        manual_review_note = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?`,
      args: [rejectionReason, params.id],
    });

    await failMpesaSession(session as unknown as MpesaSessionRow, rejectionReason);

    return NextResponse.json({
      success: true,
      status: "FAILED",
      message: "Payment rejected. The customer will be asked to check the confirmation code.",
    });
  } catch (error: any) {
    console.error("Review approval error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to review this payment." },
      { status: 500 }
    );
  }
}
