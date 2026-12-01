import { NextResponse } from "next/server";
import { getDb, ensureMigrations } from "@/lib/db";
import { hashPassword, createSessionToken, COOKIE_NAME } from "@/lib/auth";
import { generateApiKey } from "@/lib/crypto";
import { sendEmail, renderMerchantWelcomeHtml } from "@/lib/brevo";
import crypto from "crypto";

export async function POST(req: Request) {
  try {
    await ensureMigrations();
    const db = getDb();
    const body = await req.json();
    const { fullName, email, password, companyName } = body;

    if (!fullName || !email || !password) {
      return NextResponse.json(
        { error: "Full name, email, and password are required" },
        { status: 400 }
      );
    }

    const normalizedEmail = email.toLowerCase().trim();

    // Check if user already exists
    const existing = await db.execute({
      sql: "SELECT id FROM users WHERE email = ?",
      args: [normalizedEmail],
    });

    if (existing.rows.length > 0) {
      return NextResponse.json(
        { error: "An account with this email address already exists" },
        { status: 409 }
      );
    }

    const userId = "usr_" + crypto.randomBytes(12).toString("hex");
    const passwordHash = await hashPassword(password);

    await db.execute({
      sql: `INSERT INTO users (id, full_name, email, password_hash, company_name) VALUES (?, ?, ?, ?, ?)`,
      args: [userId, fullName.trim(), normalizedEmail, passwordHash, companyName?.trim() || null],
    });

    // Automatically provision their first default app with a real Gateway API Key
    const appId = "app_" + crypto.randomBytes(10).toString("hex");
    const { rawKey, keyHash, keyPrefix } = generateApiKey("live");
    const webhookSecret = "whsec_" + crypto.randomBytes(24).toString("hex");

    await db.execute({
      sql: `INSERT INTO apps (id, user_id, name, api_key_hash, api_key_prefix, webhook_secret, paypal_mode, mpesa_enabled, mpesa_mode)
            VALUES (?, ?, ?, ?, ?, ?, 'live', 1, 'live')`,
      args: [appId, userId, companyName ? `${companyName} Main App` : "Production Store", keyHash, keyPrefix, webhookSecret],
    });

    // Create session token
    const token = await createSessionToken({
      userId,
      email: normalizedEmail,
      fullName: fullName.trim(),
      companyName: companyName?.trim(),
    });

    // Send Brevo welcome email in background
    sendEmail({
      to: normalizedEmail,
      subject: "Welcome to Whizpoint Checkout!",
      html: renderMerchantWelcomeHtml({ fullName: fullName.trim(), companyName: companyName?.trim() }),
      templateType: "welcome",
    }).catch((err) => console.error("Error sending welcome email:", err));

    const response = NextResponse.json({
      success: true,
      user: { id: userId, email: normalizedEmail, fullName: fullName.trim(), companyName },
      initialApp: { id: appId, rawApiKey: rawKey, keyPrefix, webhookSecret },
    });

    response.cookies.set({
      name: COOKIE_NAME,
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    return response;
  } catch (error: any) {
    console.error("Signup error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to create account" },
      { status: 500 }
    );
  }
}
