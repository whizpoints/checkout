import { NextResponse } from "next/server";
import { getDb, ensureMigrations } from "@/lib/db";
import { verifyPassword, createSessionToken, COOKIE_NAME } from "@/lib/auth";
import { sendEmail, renderSecurityAlertHtml } from "@/lib/brevo";

export async function POST(req: Request) {
  try {
    await ensureMigrations();
    const db = getDb();
    const body = await req.json();
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 }
      );
    }

    const normalizedEmail = email.toLowerCase().trim();

    const result = await db.execute({
      sql: "SELECT * FROM users WHERE email = ?",
      args: [normalizedEmail],
    });

    if (result.rows.length === 0) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    const user = result.rows[0];
    const isPasswordValid = await verifyPassword(password, user.password_hash as string);

    if (!isPasswordValid) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    const token = await createSessionToken({
      userId: user.id as string,
      email: user.email as string,
      fullName: user.full_name as string,
      companyName: (user.company_name as string) || undefined,
    });

    // Fire modern security alert via Brevo
    sendEmail({
      to: normalizedEmail,
      subject: "Security Alert: Successful Sign In to Whizpoint Checkout",
      html: renderSecurityAlertHtml({
        fullName: user.full_name as string,
        date: new Date().toUTCString(),
      }),
      templateType: "security_alert",
    }).catch((err) => console.error("Error sending login alert:", err));

    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.full_name,
        companyName: user.company_name,
      },
    });

    response.cookies.set({
      name: COOKIE_NAME,
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (error: any) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to sign in" },
      { status: 500 }
    );
  }
}
