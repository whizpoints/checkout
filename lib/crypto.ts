import crypto from "crypto";

// Fallback key if environment variable is missing (32 bytes hex)
const DEFAULT_KEY_HEX = "9f8e7d6c5b4a3928170f1e2d3c4b5a69788796a5b4c3d2e1f0a9b8c7d6e5f4a3";

function getMasterKey(): Buffer {
  const hex = process.env.MASTER_ENCRYPTION_KEY || DEFAULT_KEY_HEX;
  // Ensure exactly 32 bytes
  if (hex.length === 64) {
    return Buffer.from(hex, "hex");
  }
  return crypto.createHash("sha256").update(hex).digest();
}

/**
 * Encrypt a secret (e.g. PayPal Client Secret, Daraja Consumer Secret or Passkey)
 * using AES-256-GCM. Returns self-contained packed format `${iv}:${authTag}:${encrypted}`
 * and also returns `{ encrypted, iv, authTag }` for full backward compatibility.
 */
export function encryptSecret(plainText: string): {
  encrypted: string;
  iv: string;
  authTag: string;
} {
  if (!plainText) {
    return { encrypted: "", iv: "", authTag: "" };
  }
  const key = getMasterKey();
  const iv = crypto.randomBytes(12); // 96-bit IV recommended for GCM
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);

  let enc = cipher.update(plainText, "utf8", "hex");
  enc += cipher.final("hex");
  const authTag = cipher.getAuthTag().toString("hex");
  const ivHex = iv.toString("hex");

  // Self-contained format: guarantees each encrypted field carries its own IV and auth tag
  const packedEncrypted = `${ivHex}:${authTag}:${enc}`;

  return {
    encrypted: packedEncrypted,
    iv: ivHex,
    authTag,
  };
}

/**
 * Decrypt an AES-256-GCM encrypted secret.
 * Supports both self-contained format `${iv}:${authTag}:${data}` and legacy separated IV/authTag.
 */
export function decryptSecret(
  encrypted: string,
  fallbackIvHex?: string | null,
  fallbackAuthTagHex?: string | null
): string {
  if (!encrypted) {
    return "";
  }

  let ivHex = fallbackIvHex || "";
  let authTagHex = fallbackAuthTagHex || "";
  let dataHex = encrypted;

  if (encrypted.includes(":")) {
    const parts = encrypted.split(":");
    if (parts.length === 3) {
      ivHex = parts[0];
      authTagHex = parts[1];
      dataHex = parts[2];
    }
  }

  if (!dataHex || !ivHex || !authTagHex) {
    return "";
  }

  try {
    const key = getMasterKey();
    const iv = Buffer.from(ivHex, "hex");
    const authTag = Buffer.from(authTagHex, "hex");

    const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(authTag);

    let decrypted = decipher.update(dataHex, "hex", "utf8");
    decrypted += decipher.final("utf8");
    return decrypted;
  } catch (error) {
    console.error("AES-256-GCM Decryption failed:", error);
    throw new Error("Failed to decrypt stored credentials");
  }
}

/**
 * Generate a cryptographically secure Whizpoint Gateway API Key.
 * Example format: whiz_live_7a8b9c...
 */
export function generateApiKey(mode: "live" | "test" = "live"): {
  rawKey: string;
  keyHash: string;
  keyPrefix: string;
} {
  const prefix = mode === "live" ? "whiz_live_" : "whiz_test_";
  const randomBytes = crypto.randomBytes(24).toString("hex");
  const rawKey = `${prefix}${randomBytes}`;
  const keyHash = hashApiKey(rawKey);
  const keyPrefix = rawKey.substring(0, 16) + "...";

  return { rawKey, keyHash, keyPrefix };
}

/**
 * SHA-256 hash an API key for safe database storage and instant indexing.
 */
export function hashApiKey(rawKey: string): string {
  return crypto.createHash("sha256").update(rawKey.trim()).digest("hex");
}

/**
 * Generate HMAC-SHA256 signature for outgoing merchant webhooks.
 */
export function generateWebhookSignature(payload: string, secret: string): string {
  return crypto.createHmac("sha256", secret).update(payload).digest("hex");
}

/**
 * Constant-time comparison for verifying webhook signatures.
 */
export function verifyWebhookSignature(payload: string, signature: string, secret: string): boolean {
  try {
    const expected = crypto.createHmac("sha256", secret).update(payload).digest("hex");
    const sigBuffer = Buffer.from(signature, "hex");
    const expBuffer = Buffer.from(expected, "hex");
    if (sigBuffer.length !== expBuffer.length) return false;
    return crypto.timingSafeEqual(sigBuffer, expBuffer);
  } catch {
    return false;
  }
}

/**
 * Generate a random URL-safe token (e.g. for M-Pesa neutral callback tokens).
 */
export function generateRandomToken(bytes: number = 16): string {
  return crypto.randomBytes(bytes).toString("hex");
}
