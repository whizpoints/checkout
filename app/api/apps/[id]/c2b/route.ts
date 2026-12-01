import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb, ensureMigrations } from "@/lib/db";
import { decryptSecret } from "@/lib/crypto";
import { registerC2bUrls } from "@/lib/mpesa";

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

    const res = await db.execute({
      sql: `SELECT id, mpesa_shortcode, mpesa_consumer_key, mpesa_consumer_secret_encrypted,
                   mpesa_iv, mpesa_auth_tag, mpesa_mode
            FROM apps WHERE id = ? AND user_id = ?`,
      args: [params.id, user.userId],
    });

    if (res.rows.length === 0) {
      return NextResponse.json({ error: "App not found" }, { status: 404 });
    }

    const app = res.rows[0] as Record<string, any>;
    if (!app.mpesa_shortcode || !app.mpesa_consumer_key || !app.mpesa_consumer_secret_encrypted) {
      return NextResponse.json(
        { error: "Configure your M-Pesa Shortcode, Consumer Key, and Consumer Secret first." },
        { status: 400 }
      );
    }

    const consumerSecret = decryptSecret(
      app.mpesa_consumer_secret_encrypted,
      app.mpesa_iv,
      app.mpesa_auth_tag
    );

    const forwardedProto = req.headers.get("x-forwarded-proto") || "https";
    const forwardedHost = req.headers.get("x-forwarded-host") || req.headers.get("host");
    const dynamicOrigin = forwardedHost ? `${forwardedProto}://${forwardedHost}` : null;
    const apiHost = (
      process.env.NEXT_PUBLIC_API_URL ||
      process.env.NEXT_PUBLIC_APP_URL ||
      dynamicOrigin ||
      "https://checkout.whizpoint.app"
    ).replace(/\/+$/, "");

    const confirmationUrl = `${apiHost}/api/v1/sync/c2b/confirm/${app.id}`;
    const validationUrl = `${apiHost}/api/v1/sync/c2b/validate/${app.id}`;

    const result = await registerC2bUrls({
      consumerKey: app.mpesa_consumer_key,
      consumerSecret,
      shortcode: app.mpesa_shortcode,
      confirmationUrl,
      validationUrl,
      mode: (app.mpesa_mode as "live" | "sandbox") || "live",
    });

    return NextResponse.json({
      success: true,
      message:
        result.ResponseDescription ||
        "Direct Till/Paybill (C2B) callback URLs registered with Safaricom Daraja.",
      confirmationUrl,
      validationUrl,
    });
  } catch (error: any) {
    console.error("C2B registration error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to register C2B URLs with Safaricom." },
      { status: 500 }
    );
  }
}
