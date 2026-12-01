import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb, ensureMigrations } from "@/lib/db";
import { generateApiKey, encryptSecret } from "@/lib/crypto";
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
      sql: `SELECT id, name, brand_logo_url, brand_color, api_key_prefix, 
                   paypal_client_id, paypal_mode, 
                   mpesa_enabled, mpesa_shortcode, mpesa_consumer_key, mpesa_mode,
                   mpesa_type, mpesa_party_b,
                   webhook_url, webhook_secret, created_at,
                   CASE WHEN paypal_secret_encrypted IS NOT NULL AND paypal_secret_encrypted != '' THEN 1 ELSE 0 END as has_paypal_secret,
                   CASE WHEN mpesa_passkey_encrypted IS NOT NULL AND mpesa_passkey_encrypted != '' THEN 1 ELSE 0 END as has_mpesa_passkey
            FROM apps WHERE user_id = ? ORDER BY created_at DESC`,
      args: [user.userId],
    });

    return NextResponse.json({ apps: result.rows });
  } catch (error: any) {
    console.error("List apps error:", error);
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
    const name = body.name;
    const brandLogoUrl = body.brandLogoUrl ?? body.brand_logo_url;
    const brandColor = body.brandColor ?? body.brand_color ?? "#0f172a";
    const paypalClientId = body.paypalClientId ?? body.paypal_client_id;
    const paypalClientSecret = body.paypalClientSecret ?? body.paypal_client_secret;
    const paypalMode = body.paypalMode ?? body.paypal_mode ?? "live";
    const mpesaEnabled = body.mpesaEnabled ?? body.mpesa_enabled ?? true;
    const mpesaShortcode = body.mpesaShortcode ?? body.mpesa_shortcode;
    const mpesaPasskey = body.mpesaPasskey ?? body.mpesa_passkey;
    const mpesaConsumerKey = body.mpesaConsumerKey ?? body.mpesa_consumer_key;
    const mpesaConsumerSecret = body.mpesaConsumerSecret ?? body.mpesa_consumer_secret;
    const mpesaMode = body.mpesaMode ?? body.mpesa_mode ?? "live";
    const mpesaType = body.mpesaType ?? body.mpesa_type ?? "paybill";
    const mpesaPartyB = body.mpesaPartyB ?? body.mpesa_party_b;
    const webhookUrl = body.webhookUrl ?? body.webhook_url;

    if (!name || !name.trim()) {
      return NextResponse.json({ error: "Application name is required" }, { status: 400 });
    }

    await ensureMigrations();
    const db = getDb();

    const appId = "app_" + crypto.randomBytes(10).toString("hex");
    const { rawKey, keyHash, keyPrefix } = generateApiKey(paypalMode === "sandbox" ? "test" : "live");
    const webhookSecret = "whsec_" + crypto.randomBytes(24).toString("hex");

    // Encrypt PayPal Client Secret if provided
    let ppEnc = { encrypted: "", iv: "", authTag: "" };
    if (paypalClientSecret && paypalClientSecret.trim()) {
      ppEnc = encryptSecret(paypalClientSecret.trim());
    }

    // Encrypt M-Pesa Passkey and Consumer Secret if provided
    let mpPassEnc = { encrypted: "", iv: "", authTag: "" };
    let mpSecEnc = { encrypted: "", iv: "", authTag: "" };
    if (mpesaPasskey && mpesaPasskey.trim()) {
      mpPassEnc = encryptSecret(mpesaPasskey.trim());
    }
    if (mpesaConsumerSecret && mpesaConsumerSecret.trim()) {
      mpSecEnc = encryptSecret(mpesaConsumerSecret.trim());
    }

    await db.execute({
      sql: `INSERT INTO apps (
        id, user_id, name, brand_logo_url, brand_color, api_key_hash, api_key_prefix,
        paypal_client_id, paypal_secret_encrypted, paypal_iv, paypal_auth_tag, paypal_mode,
        mpesa_enabled, mpesa_shortcode, mpesa_passkey_encrypted, mpesa_consumer_key, 
        mpesa_consumer_secret_encrypted, mpesa_iv, mpesa_auth_tag, mpesa_mode,
        mpesa_type, mpesa_party_b,
        webhook_url, webhook_secret
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        appId,
        user.userId,
        name.trim(),
        brandLogoUrl?.trim() || null,
        brandColor?.trim() || "#0f172a",
        keyHash,
        keyPrefix,
        paypalClientId?.trim() || null,
        ppEnc.encrypted || null,
        ppEnc.iv || null,
        ppEnc.authTag || null,
        paypalMode,
        mpesaEnabled ? 1 : 0,
        mpesaShortcode?.trim() || null,
        mpPassEnc.encrypted || null,
        mpesaConsumerKey?.trim() || null,
        mpSecEnc.encrypted || null,
        mpPassEnc.iv || null,
        mpPassEnc.authTag || null,
        mpesaMode,
        mpesaType || "paybill",
        mpesaPartyB?.trim() || null,
        webhookUrl?.trim() || null,
        webhookSecret,
      ],
    });

    return NextResponse.json({
      success: true,
      app: {
        id: appId,
        name: name.trim(),
        brandLogoUrl,
        api_key_prefix: keyPrefix,
        rawApiKey: rawKey, // Displayed once to user!
        webhook_secret: webhookSecret,
      },
    });
  } catch (error: any) {
    console.error("Create app error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
