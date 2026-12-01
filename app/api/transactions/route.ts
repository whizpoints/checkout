import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb, ensureMigrations } from "@/lib/db";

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
    const status = searchParams.get("status");

    let query = `
      SELECT s.id, s.amount, s.currency, s.description, s.status, 
             s.payment_method, s.paypal_order_id, s.mpesa_receipt_number,
             s.customer_name, s.customer_email, s.customer_phone, s.created_at,
             a.id as app_id, a.name as app_name
      FROM checkout_sessions s
      JOIN apps a ON s.app_id = a.id
      WHERE a.user_id = ?
    `;

    const args: any[] = [user.userId];

    if (appId) {
      query += ` AND a.id = ?`;
      args.push(appId);
    }

    if (status) {
      query += ` AND s.status = ?`;
      args.push(status);
    }

    query += ` ORDER BY s.created_at DESC LIMIT 100`;

    const result = await db.execute({ sql: query, args });

    return NextResponse.json({ transactions: result.rows });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
