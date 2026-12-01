import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb, ensureMigrations } from "@/lib/db";
import { generateApiKey, encryptSecret } from "@/lib/crypto";

export async function GET(req: Request, { params }: { params: { id: string } }) {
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
            FROM apps WHERE id = ? AND user_id = ?`,
      args: [params.id, user.userId],
    });

    if (result.rows.length === 0) {
      return NextResponse.json({ error: "App not found" }, { status: 404 });
    }

    return NextResponse.json({ app: result.rows[0] });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const name = body.name;
    const brandLogoUrl = body.brandLogoUrl ?? body.brand_logo_url;
    const brandColor = body.brandColor ?? body.brand_color;
    const paypalClientId = body.paypalClientId ?? body.paypal_client_id;
    const paypalClientSecret = body.paypalClientSecret ?? body.paypal_client_secret;
    const paypalMode = body.paypalMode ?? body.paypal_mode;
    const mpesaEnabled = body.mpesaEnabled ?? body.mpesa_enabled;
    const mpesaShortcode = body.mpesaShortcode ?? body.mpesa_shortcode;
    const mpesaPasskey = body.mpesaPasskey ?? body.mpesa_passkey;
    const mpesaConsumerKey = body.mpesaConsumerKey ?? body.mpesa_consumer_key;
    const mpesaConsumerSecret = body.mpesaConsumerSecret ?? body.mpesa_consumer_secret;
    const mpesaMode = body.mpesaMode ?? body.mpesa_mode;
    const mpesaType = body.mpesaType ?? body.mpesa_type;
    const mpesaPartyB = body.mpesaPartyB ?? body.mpesa_party_b;
    const webhookUrl = body.webhookUrl ?? body.webhook_url;

    await ensureMigrations();
    const db = getDb();

    // Verify ownership
    const check = await db.execute({
      sql: "SELECT * FROM apps WHERE id = ? AND user_id = ?",
      args: [params.id, user.userId],
    });

    if (check.rows.length === 0) {
      return NextResponse.json({ error: "App not found" }, { status: 404 });
    }

    const currentApp = check.rows[0];

    // Build update query dynamically
    let paypalSecretEnc = currentApp.paypal_secret_encrypted;
    let paypalIv = currentApp.paypal_iv;
    let paypalAuthTag = currentApp.paypal_auth_tag;

    if (paypalClientSecret && paypalClientSecret.trim()) {
      const enc = encryptSecret(paypalClientSecret.trim());
      paypalSecretEnc = enc.encrypted;
      paypalIv = enc.iv;
      paypalAuthTag = enc.authTag;
    }

    let mpesaPasskeyEnc = currentApp.mpesa_passkey_encrypted;
    let mpesaIv = currentApp.mpesa_iv;
    let mpesaAuthTag = currentApp.mpesa_auth_tag;

    if (mpesaPasskey && mpesaPasskey.trim()) {
      const enc = encryptSecret(mpesaPasskey.trim());
      mpesaPasskeyEnc = enc.encrypted;
      mpesaIv = enc.iv;
      mpesaAuthTag = enc.authTag;
    }

    let mpesaSecEnc = currentApp.mpesa_consumer_secret_encrypted;
    if (mpesaConsumerSecret && mpesaConsumerSecret.trim()) {
      const enc = encryptSecret(mpesaConsumerSecret.trim());
      mpesaSecEnc = enc.encrypted;
    }

    await db.execute({
      sql: `UPDATE apps SET
        name = ?,
        brand_logo_url = ?,
        brand_color = ?,
        paypal_client_id = ?,
        paypal_secret_encrypted = ?,
        paypal_iv = ?,
        paypal_auth_tag = ?,
        paypal_mode = ?,
        mpesa_enabled = ?,
        mpesa_shortcode = ?,
        mpesa_passkey_encrypted = ?,
        mpesa_consumer_key = ?,
        mpesa_consumer_secret_encrypted = ?,
        mpesa_iv = ?,
        mpesa_auth_tag = ?,
        mpesa_mode = ?,
        mpesa_type = ?,
        mpesa_party_b = ?,
        webhook_url = ?
      WHERE id = ? AND user_id = ?`,
      args: [
        name?.trim() || currentApp.name,
        brandLogoUrl !== undefined ? brandLogoUrl : currentApp.brand_logo_url,
        brandColor !== undefined ? (brandColor?.trim() || "#0f172a") : (currentApp.brand_color || "#0f172a"),
        paypalClientId !== undefined ? paypalClientId : currentApp.paypal_client_id,
        paypalSecretEnc,
        paypalIv,
        paypalAuthTag,
        paypalMode || currentApp.paypal_mode,
        mpesaEnabled !== undefined ? (mpesaEnabled ? 1 : 0) : currentApp.mpesa_enabled,
        mpesaShortcode !== undefined ? mpesaShortcode : currentApp.mpesa_shortcode,
        mpesaPasskeyEnc,
        mpesaConsumerKey !== undefined ? mpesaConsumerKey : currentApp.mpesa_consumer_key,
        mpesaSecEnc,
        mpesaIv,
        mpesaAuthTag,
        mpesaMode || currentApp.mpesa_mode,
        mpesaType !== undefined ? mpesaType : (currentApp.mpesa_type || "paybill"),
        mpesaPartyB !== undefined ? (mpesaPartyB?.trim() || null) : currentApp.mpesa_party_b,
        webhookUrl !== undefined ? webhookUrl : currentApp.webhook_url,
        params.id,
        user.userId,
      ],
    });

    return NextResponse.json({ success: true, message: "App updated successfully" });
  } catch (error: any) {
    console.error("Update app error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// Regenerate API Key endpoint
export async function POST(req: Request, { params }: { params: { id: string } }) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await ensureMigrations();
    const db = getDb();

    // Verify ownership
    const check = await db.execute({
      sql: "SELECT paypal_mode FROM apps WHERE id = ? AND user_id = ?",
      args: [params.id, user.userId],
    });

    if (check.rows.length === 0) {
      return NextResponse.json({ error: "App not found" }, { status: 404 });
    }

    const mode = check.rows[0].paypal_mode === "sandbox" ? "test" : "live";
    const { rawKey, keyHash, keyPrefix } = generateApiKey(mode);

    await db.execute({
      sql: "UPDATE apps SET api_key_hash = ?, api_key_prefix = ? WHERE id = ? AND user_id = ?",
      args: [keyHash, keyPrefix, params.id, user.userId],
    });

    return NextResponse.json({
      success: true,
      rawApiKey: rawKey,
      keyPrefix,
      message: "API key regenerated successfully. Store this key securely now.",
    });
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

    await db.execute({
      sql: "DELETE FROM apps WHERE id = ? AND user_id = ?",
      args: [params.id, user.userId],
    });

    return NextResponse.json({ success: true, message: "App deleted" });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
