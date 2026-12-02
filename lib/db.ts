import { createClient, type Client } from "@libsql/client";

let dbInstance: Client | null = null;
let isMigrated = false;

export function getDb(): Client {
  if (dbInstance) {
    return dbInstance;
  }

  const url = process.env.TURSO_DATABASE_URL || "file:checkout.db";
  const authToken = process.env.TURSO_AUTH_TOKEN || undefined;

  dbInstance = createClient({
    url,
    authToken,
  });

  return dbInstance;
}

/**
 * Run initial schema migrations on startup if tables do not exist.
 */
export async function ensureMigrations(): Promise<void> {
  if (isMigrated) return;
  const db = getDb();

  await db.execute(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      company_name TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS apps (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id),
      name TEXT NOT NULL,
      brand_logo_url TEXT,
      api_key_hash TEXT NOT NULL UNIQUE,
      api_key_prefix TEXT NOT NULL,
      -- PayPal Tenant Credentials (AES-256-GCM Encrypted)
      paypal_client_id TEXT,
      paypal_secret_encrypted TEXT,
      paypal_iv TEXT,
      paypal_auth_tag TEXT,
      paypal_mode TEXT DEFAULT 'live',
      -- M-Pesa Daraja Tenant Credentials (AES-256-GCM Encrypted)
      mpesa_enabled INTEGER DEFAULT 1,
      mpesa_shortcode TEXT,
      mpesa_passkey_encrypted TEXT,
      mpesa_consumer_key TEXT,
      mpesa_consumer_secret_encrypted TEXT,
      mpesa_iv TEXT,
      mpesa_auth_tag TEXT,
      mpesa_mode TEXT DEFAULT 'live',
      mpesa_type TEXT DEFAULT 'paybill',
      mpesa_party_b TEXT,
      -- Webhook Settings
      webhook_url TEXT,
      webhook_secret TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS checkout_sessions (
      id TEXT PRIMARY KEY,
      app_id TEXT NOT NULL REFERENCES apps(id),
      payment_method TEXT,
      paypal_order_id TEXT,
      mpesa_checkout_request_id TEXT,
      mpesa_receipt_number TEXT,
      mpesa_callback_token TEXT,
      amount REAL NOT NULL,
      currency TEXT NOT NULL DEFAULT 'USD',
      description TEXT,
      customer_name TEXT,
      customer_email TEXT,
      customer_phone TEXT,
      status TEXT NOT NULL DEFAULT 'PENDING',
      success_url TEXT NOT NULL,
      cancel_url TEXT NOT NULL,
      metadata_json TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Ensure newly added columns exist in existing deployments
  try {
    await db.execute(`ALTER TABLE checkout_sessions ADD COLUMN customer_name TEXT;`);
  } catch {}
  try {
    await db.execute(`ALTER TABLE checkout_sessions ADD COLUMN paypal_error TEXT;`);
  } catch {}
  try {
    await db.execute(`ALTER TABLE apps ADD COLUMN mpesa_type TEXT DEFAULT 'paybill';`);
  } catch {}
  try {
    await db.execute(`ALTER TABLE apps ADD COLUMN mpesa_party_b TEXT;`);
  } catch {}
  try {
    await db.execute(`ALTER TABLE apps ADD COLUMN brand_color TEXT DEFAULT '#0f172a';`);
  } catch {}

  // Checkout hardening & manual M-Pesa verification columns
  try {
    await db.execute(`ALTER TABLE checkout_sessions ADD COLUMN checkout_token TEXT;`);
  } catch {}
  try {
    await db.execute(`ALTER TABLE checkout_sessions ADD COLUMN mpesa_error TEXT;`);
  } catch {}
  try {
    await db.execute(`ALTER TABLE checkout_sessions ADD COLUMN mpesa_last_request_at DATETIME;`);
  } catch {}
  try {
    await db.execute(`ALTER TABLE checkout_sessions ADD COLUMN mpesa_request_count INTEGER DEFAULT 0;`);
  } catch {}
  try {
    await db.execute(`ALTER TABLE checkout_sessions ADD COLUMN mpesa_last_query_at DATETIME;`);
  } catch {}
  try {
    await db.execute(`ALTER TABLE checkout_sessions ADD COLUMN manual_review_status TEXT;`);
  } catch {}
  try {
    await db.execute(`ALTER TABLE checkout_sessions ADD COLUMN manual_submitted_at DATETIME;`);
  } catch {}
  try {
    await db.execute(`ALTER TABLE checkout_sessions ADD COLUMN manual_reviewed_at DATETIME;`);
  } catch {}
  try {
    await db.execute(`ALTER TABLE checkout_sessions ADD COLUMN manual_review_note TEXT;`);
  } catch {}

  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_checkout_sessions_review
    ON checkout_sessions(status, manual_review_status);
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS payment_links (
      id TEXT PRIMARY KEY,
      app_id TEXT NOT NULL REFERENCES apps(id),
      title TEXT NOT NULL,
      description TEXT,
      amount REAL NOT NULL,
      currency TEXT NOT NULL DEFAULT 'KES',
      is_active INTEGER DEFAULT 1,
      redirect_url TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS webhook_logs (
      id TEXT PRIMARY KEY,
      session_id TEXT REFERENCES checkout_sessions(id),
      app_id TEXT REFERENCES apps(id),
      target_url TEXT NOT NULL,
      status_code INTEGER,
      response_body TEXT,
      attempt_count INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS email_logs (
      id TEXT PRIMARY KEY,
      recipient TEXT NOT NULL,
      subject TEXT NOT NULL,
      template_type TEXT NOT NULL,
      message_id TEXT,
      status TEXT NOT NULL,
      error_message TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  isMigrated = true;
}
