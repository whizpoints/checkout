import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb, ensureMigrations } from "@/lib/db";
import crypto from "crypto";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await ensureMigrations();
    const db = getDb();

    const result = await db.execute({
      sql: `SELECT pl.id, pl.app_id, pl.title, pl.description, pl.amount, pl.currency, 
                   pl.is_active, pl.redirect_url, pl.created_at,
                   a.name as app_name, a.brand_logo_url, a.brand_color
            FROM payment_links pl
            JOIN apps a ON pl.app_id = a.id
            WHERE a.user_id = ?
            ORDER BY pl.created_at DESC`,
      args: [user.userId],
    });

    return NextResponse.json({ paymentLinks: result.rows });
  } catch (error: any) {
    console.error("List payment links error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { appId, title, description, amount, currency = "KES", redirectUrl } = body;

    if (!appId || !title || !amount || Number(amount) <= 0) {
      return NextResponse.json(
        { error: "App, title, and a valid amount greater than 0 are required" },
        { status: 400 }
      );
    }

    await ensureMigrations();
    const db = getDb();

    // Verify app ownership
    const appCheck = await db.execute({
      sql: "SELECT id, name FROM apps WHERE id = ? AND user_id = ?",
      args: [appId, user.userId],
    });

    if (appCheck.rows.length === 0) {
      return NextResponse.json({ error: "Application not found" }, { status: 404 });
    }

    const linkId = "plink_" + crypto.randomBytes(8).toString("hex");

    await db.execute({
      sql: `INSERT INTO payment_links (
        id, app_id, title, description, amount, currency, is_active, redirect_url
      ) VALUES (?, ?, ?, ?, ?, ?, 1, ?)`,
      args: [
        linkId,
        appId,
        title.trim(),
        description ? description.trim() : null,
        Number(amount),
        currency.toUpperCase(),
        redirectUrl ? redirectUrl.trim() : null,
      ],
    });

    return NextResponse.json({
      success: true,
      paymentLink: {
        id: linkId,
        appId,
        title: title.trim(),
        description,
        amount: Number(amount),
        currency: currency.toUpperCase(),
        redirectUrl,
      },
    });
  } catch (error: any) {
    console.error("Create payment link error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
