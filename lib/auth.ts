import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { getDb, ensureMigrations } from "./db";

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || "super_secret_jwt_signing_key_whizpoint_checkout_2026"
);

export const COOKIE_NAME = "whiz_session";

export interface UserSession {
  userId: string;
  email: string;
  fullName: string;
  companyName?: string;
}

/**
 * Hash a plain password using bcryptjs.
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
}

/**
 * Compare plain password against stored hash.
 */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/**
 * Sign a JWT session token valid for 7 days.
 */
export async function createSessionToken(payload: UserSession): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(JWT_SECRET);
}

/**
 * Verify a JWT session token and return the payload.
 */
export async function verifySessionToken(token: string): Promise<UserSession | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    return {
      userId: payload.userId as string,
      email: payload.email as string,
      fullName: payload.fullName as string,
      companyName: payload.companyName as string | undefined,
    };
  } catch {
    return null;
  }
}

/**
 * Retrieve the current authenticated user from Next.js cookies.
 */
export async function getCurrentUser(): Promise<UserSession | null> {
  try {
    const cookieStore = cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    if (!token) return null;
    return verifySessionToken(token);
  } catch {
    return null;
  }
}

/**
 * Authenticate an incoming API request via Bearer API key (`Authorization: Bearer whiz_live_...`).
 * Returns the matching App record with decrypted credentials.
 */
export async function getAppFromApiKey(authHeader: string | null) {
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }

  const rawKey = authHeader.replace("Bearer ", "").trim();
  if (!rawKey) return null;

  await ensureMigrations();
  const db = getDb();

  // Hash key with sha256 to lookup
  const crypto = await import("crypto");
  const keyHash = crypto.createHash("sha256").update(rawKey).digest("hex");

  const result = await db.execute({
    sql: "SELECT * FROM apps WHERE api_key_hash = ?",
    args: [keyHash],
  });

  if (result.rows.length === 0) {
    return null;
  }

  return result.rows[0];
}
