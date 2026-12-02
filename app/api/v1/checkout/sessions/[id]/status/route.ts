import { NextResponse } from "next/server";
import { getAppFromApiKey } from "@/lib/auth";
import { getDb, ensureMigrations } from "@/lib/db";
import { decryptSecret } from "@/lib/crypto";
import { queryStkPushStatus } from "@/lib/mpesa";
import {
  completeMpesaSession,
  failMpesaSession,
  type MpesaSessionRow,
} from "@/lib/mpesaCompletion";
import { buildTrackingRedirectUrl } from "@/lib/redirect";
import {
  canAccessSensitiveSessionData,
  getCheckoutToken,
} from "@/lib/sessionAccess";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const fetchCache = "force-no-store";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0",
  Pragma: "no-cache",
};

function toMillis(value: unknown): number {
  if (!value) return 0;
  const raw = String(value);
  // libSQL CURRENT_TIMESTAMP values are UTC without a timezone suffix.
  const normalized = raw.includes("T")
    ? raw
    : `${raw.replace(" ", "T")}Z`;
  const parsed = Date.parse(normalized);
  return Number.isNaN(parsed) ? 0 : parsed;
}

async function loadSessionStatus(req: Request, sessionId: string) {
  try {
    await ensureMigrations();
    const db = getDb();

    const res = await db.execute({
      sql: `SELECT s.id, s.app_id, s.amount, s.currency, s.description, s.status,
                   s.payment_method, s.paypal_order_id, s.paypal_error, s.mpesa_receipt_number,
                   s.mpesa_checkout_request_id, s.mpesa_error, s.checkout_token,
                   s.mpesa_last_request_at, s.mpesa_last_query_at, s.mpesa_request_count,
                   s.manual_review_status, s.manual_submitted_at, s.manual_reviewed_at,
                   s.manual_review_note,
                   s.customer_name, s.customer_email, s.customer_phone,
                   s.success_url, s.cancel_url, s.metadata_json, s.created_at, s.updated_at,
                   a.name as app_name, a.brand_logo_url, a.brand_color, a.paypal_client_id, a.paypal_mode,
                   a.mpesa_enabled, a.mpesa_shortcode, a.mpesa_type, a.mpesa_party_b,
                   a.mpesa_consumer_key, a.mpesa_consumer_secret_encrypted, a.mpesa_passkey_encrypted,
                   a.mpesa_iv, a.mpesa_auth_tag, a.mpesa_mode,
                   a.webhook_url, a.webhook_secret,
                   u.email as merchant_email
            FROM checkout_sessions s
            JOIN apps a ON s.app_id = a.id
            JOIN users u ON a.user_id = u.id
            WHERE s.id = ?`,
      args: [sessionId],
    });

    if (res.rows.length === 0) {
      return NextResponse.json(
        { error: "Session not found" },
        { status: 404, headers: NO_STORE_HEADERS }
      );
    }

    const session = res.rows[0] as Record<string, any>;
    const checkoutToken = getCheckoutToken(req);
    let canViewSensitive = canAccessSensitiveSessionData(session, checkoutToken);

    // Server-to-server callers (e.g. the merchant backend reconciling an order)
    // authenticate with their app API key. That key is scoped to the app that
    // owns this session, so it may read the same sensitive fields as the
    // customer's checkout capability token.
    if (!canViewSensitive) {
      try {
        const apiApp = await getAppFromApiKey(req.headers.get("authorization"));
        if (apiApp && String(apiApp.id) === String(session.app_id)) {
          canViewSensitive = true;
        }
      } catch {
        // Fall through to limited access.
      }
    }

    let mpesaError: string | null = (session.mpesa_error as string) || null;

    // Fallback: query Daraja directly if the async callback is delayed.
    // IMPORTANT: never fail a session early while the customer may still be
    // entering their PIN. Previously this fallback marked sessions FAILED
    // after ~18 seconds, which stopped the hosted page from polling and made
    // successful payments appear to vanish.
    const lastRequestMs = toMillis(
      session.mpesa_last_request_at || session.updated_at || session.created_at
    );
    const lastQueryMs = toMillis(session.mpesa_last_query_at);
    const requestAgeSeconds = lastRequestMs
      ? Math.max(0, Math.floor((Date.now() - lastRequestMs) / 1000))
      : Number.POSITIVE_INFINITY;
    const queryIsThrottled = lastQueryMs > 0 && Date.now() - lastQueryMs < 4000;
    const canRecoverFailedStk =
      session.status === "FAILED" &&
      !session.mpesa_receipt_number &&
      requestAgeSeconds < 900;

    if (
      canViewSensitive &&
      (session.status === "PENDING" || canRecoverFailedStk) &&
      session.mpesa_checkout_request_id &&
      session.mpesa_consumer_key &&
      session.mpesa_consumer_secret_encrypted &&
      session.mpesa_passkey_encrypted &&
      session.mpesa_shortcode &&
      requestAgeSeconds >= 5 &&
      !queryIsThrottled
    ) {
      try {
        // Throttle Daraja queries so fast UI polling cannot exhaust rate limits.
        await db.execute({
          sql: "UPDATE checkout_sessions SET mpesa_last_query_at = CURRENT_TIMESTAMP WHERE id = ?",
          args: [sessionId],
        });

        const passkey = decryptSecret(
          session.mpesa_passkey_encrypted,
          session.mpesa_iv,
          session.mpesa_auth_tag
        );
        const consumerSecret = decryptSecret(
          session.mpesa_consumer_secret_encrypted,
          session.mpesa_iv,
          session.mpesa_auth_tag
        );
        const stkStatus = await queryStkPushStatus({
          consumerKey: session.mpesa_consumer_key,
          consumerSecret,
          passkey,
          shortcode: session.mpesa_shortcode,
          checkoutRequestId: session.mpesa_checkout_request_id,
          mode: (session.mpesa_mode as "live" | "sandbox") || "live",
        });

        if (stkStatus && stkStatus.ResultCode !== undefined && !stkStatus.errorCode) {
          const code = String(stkStatus.ResultCode);
          if (code === "0") {
            const fallbackReceipt = `MPESA-${String(session.mpesa_checkout_request_id).slice(-8)}`;
            await completeMpesaSession(
              session as unknown as MpesaSessionRow,
              fallbackReceipt,
              session.customer_phone
            );
            session.status = "COMPLETED";
            session.payment_method = "mpesa";
            session.mpesa_receipt_number = fallbackReceipt;
            mpesaError = null;
          } else {
            const description =
              stkStatus.ResultDesc || "M-Pesa transaction was cancelled or failed.";

            // 1032 = cancelled by user. 1037/other timeout codes are often
            // transient, so give the customer the full callback window before
            // declaring the payment failed.
            const isDefinitiveCancel = code === "1032" && requestAgeSeconds >= 90;
            const hasExpired = requestAgeSeconds >= 600;

            if (isDefinitiveCancel || hasExpired) {
              await failMpesaSession(session as unknown as MpesaSessionRow, description);
              session.status = "FAILED";
              mpesaError = description;
            } else {
              // Keep the session PENDING; the Daraja callback may still arrive.
              mpesaError = description;
            }
          }
        }
      } catch (stkErr) {
        // Never break the checkout because a status probe failed.
        console.warn("Daraja STK query fallback notice:", stkErr);
      }
    }

    const metadata = canViewSensitive && session.metadata_json
      ? JSON.parse(session.metadata_json as string)
      : null;
    const refNum = (session.mpesa_receipt_number || session.paypal_order_id || null) as string | null;

    // Only build tracking URLs that contain customer PII after the payment is
    // actually complete and the checkout capability token was supplied.
    const successRedirectUrl =
      canViewSensitive && session.status === "COMPLETED"
        ? buildTrackingRedirectUrl(session.success_url as string, {
            sessionId: session.id as string,
            status: "completed",
            amount: Number(session.amount),
            currency: session.currency as string,
            customerName: session.customer_name as string | null,
            customerEmail: session.customer_email as string | null,
            customerPhone: session.customer_phone as string | null,
            paymentMethod: session.payment_method as string | null,
            referenceNumber: refNum,
            orderId: metadata?.order_id || null,
            date: session.updated_at as string | null,
          })
        : null;

    const cancelRedirectUrl = canViewSensitive
      ? buildTrackingRedirectUrl(session.cancel_url as string, {
          sessionId: session.id as string,
          status: "cancelled",
          customerName: session.customer_name as string | null,
          customerEmail: session.customer_email as string | null,
          customerPhone: session.customer_phone as string | null,
        })
      : null;

    const manualStatus = (session.manual_review_status as string) || null;
    const isUnderReview =
      session.status === "AWAITING_APPROVAL" || manualStatus === "PENDING";

    return NextResponse.json(
      {
        session: {
          id: session.id,
          amount: Number(session.amount),
          currency: session.currency,
          description: session.description,
          status: session.status,
          paymentMethod: session.payment_method,

          // Public merchant / rail information (needed to render checkout)
          appName: session.app_name,
          brandLogoUrl: session.brand_logo_url,
          brandColor: (session.brand_color as string) || "#0f172a",
          mpesaEnabled: Boolean(session.mpesa_enabled),
          mpesaShortcode: session.mpesa_shortcode,
          mpesaType: session.mpesa_type || "paybill",
          mpesaPartyB: session.mpesa_party_b || session.mpesa_shortcode,
          paypalEnabled: Boolean(session.paypal_client_id),

          // Manual Till / Paybill review state (safe to show the customer)
          manualReviewStatus: manualStatus,
          manualSubmittedAt: session.manual_submitted_at || null,
          reviewEtaMinutes: 15,
          isUnderReview,

          // Only exposed with a valid checkout capability token
          paypalClientId: canViewSensitive ? session.paypal_client_id : null,
          paypalMode: canViewSensitive ? session.paypal_mode || "live" : null,
          paypalOrderId: canViewSensitive ? session.paypal_order_id : null,
          paypalError: canViewSensitive ? session.paypal_error : null,
          mpesaReceiptNumber: canViewSensitive ? session.mpesa_receipt_number : null,
          mpesaError:
            canViewSensitive &&
            (session.status === "FAILED" || manualStatus === "REJECTED")
              ? mpesaError
              : null,
          manualReviewNote: canViewSensitive ? session.manual_review_note : null,
          customerName: canViewSensitive ? session.customer_name : null,
          customerEmail: canViewSensitive ? session.customer_email : null,
          customerPhone: canViewSensitive ? session.customer_phone : null,
          successUrl: canViewSensitive ? session.success_url : null,
          cancelUrl: canViewSensitive ? session.cancel_url : null,
          successRedirectUrl,
          cancelRedirectUrl,
          metadata,
        },
        access: canViewSensitive ? "full" : "limited",
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  return loadSessionStatus(req, params.id);
}

/**
 * Live status endpoint.
 *
 * CDN layers in front of production (Cloudflare/Render) have been observed
 * caching GET responses to this URL for hours, ignoring both `Cache-Control:
 * no-store` and cache-busting query strings. That made successful M-Pesa
 * payments invisible to the checkout page and to merchant reconciliation.
 *
 * POST responses are never cached by those edges, so clients should use POST
 * for live payment status. GET remains for backwards compatibility.
 */
export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  return loadSessionStatus(req, params.id);
}
