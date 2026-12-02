import crypto from "crypto";

/**
 * Checkout sessions are bearer capabilities. New sessions are created with a
 * dedicated `checkout_token` that is embedded in the hosted checkout URL
 * (`/c/sess_...?t=...`). The session id alone is still enough to render the
 * public payment page (amount, merchant branding, till number), but the token
 * is required before the API will release customer PII, redirect URLs,
 * PayPal credentials, receipt references, or allow payment mutations.
 *
 * Sessions created before this column existed do not have a token. They keep
 * full access because the caller already had the unguessable session id, and
 * breaking live payment links would be worse than the reduced protection.
 */
export function getCheckoutToken(req: Request): string | null {
  const header = req.headers.get("x-checkout-token");
  if (header && header.trim()) {
    return header.trim();
  }

  try {
    const url = new URL(req.url);
    return url.searchParams.get("t") || url.searchParams.get("token") || null;
  } catch {
    return null;
  }
}

export function isCheckoutTokenValid(
  session: Record<string, any> | null | undefined,
  token: string | null | undefined
): boolean {
  if (!session?.checkout_token) return false;
  if (!token) return false;

  const expected = String(session.checkout_token);
  const supplied = String(token);

  if (expected.length !== supplied.length) return false;

  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(supplied));
  } catch {
    return false;
  }
}

/**
 * A session can be read publicly, but sensitive fields and mutations are only
 * allowed when the session has no token (legacy) or the supplied token matches.
 */
export function canAccessSensitiveSessionData(
  session: Record<string, any> | null | undefined,
  token: string | null | undefined
): boolean {
  if (!session) return false;
  if (!session.checkout_token) return true;
  return isCheckoutTokenValid(session, token);
}
