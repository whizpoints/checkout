import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb, ensureMigrations } from "@/lib/db";

export async function GET(req: Request, { params }: { params: { id: string } }) {
  try {
    await ensureMigrations();
    const db = getDb();

    const result = await db.execute({
      sql: `SELECT pl.id, pl.app_id, pl.title, pl.description, pl.amount, pl.currency, 
                   pl.is_active, pl.redirect_url, pl.created_at,
                   a.name as app_name, a.brand_logo_url, a.brand_color
            FROM payment_links pl
            JOIN apps a ON pl.app_id = a.id
            WHERE pl.id = ?`,
      args: [params.id],
    });

    if (result.rows.length === 0) {
      return NextResponse.json({ error: "Payment link not found" }, { status: 404 });
    }

    return NextResponse.json({ paymentLink: result.rows[0] });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await ensureMigrations();
    const db = getDb();

    // Verify ownership through apps table
    const check = await db.execute({
      sql: `SELECT pl.id FROM payment_links pl
            JOIN apps a ON pl.app_id = a.id
            WHERE pl.id = ? AND a.user_id = ?`,
      args: [params.id, user.userId],
    });

    if (check.rows.length === 0) {
      return NextResponse.json({ error: "Payment link not found" }, { status: 404 });
    }

    await db.execute({
      sql: "DELETE FROM payment_links WHERE id = ?",
      args: [params.id],
    });

    return NextResponse.json({ success: true, message: "Payment link deleted" });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
