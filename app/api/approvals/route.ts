import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb, ensureMigrations } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await ensureMigrations();
    const db = getDb();
    const { searchParams } = new URL(req.url);
    const appId = searchParams.get("appId");

    let sql = `
      SELECT s.id, s.amount, s.currency, s.description, s.status,
             s.payment_method, s.mpesa_receipt_number, s.mpesa_error,
             s.customer_name, s.customer_email, s.customer_phone,
             s.manual_review_status, s.manual_submitted_at, s.manual_reviewed_at,
             s.manual_review_note, s.created_at, s.updated_at,
             a.id as app_id, a.name as app_name, a.brand_logo_url, a.brand_color
      FROM checkout_sessions s
      JOIN apps a ON s.app_id = a.id
      WHERE a.user_id = ?
        AND s.status = 'AWAITING_APPROVAL'
        AND s.manual_review_status = 'PENDING'
    `;
    const args: any[] = [user.userId];

    if (appId) {
      sql += ` AND a.id = ?`;
      args.push(appId);
    }

    sql += ` ORDER BY s.manual_submitted_at ASC, s.created_at ASC LIMIT 200`;

    const result = await db.execute({ sql, args });

    return NextResponse.json({ approvals: result.rows });
  } catch (error: any) {
    console.error("List approvals error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to load pending approvals." },
      { status: 500 }
    );
  }
}
