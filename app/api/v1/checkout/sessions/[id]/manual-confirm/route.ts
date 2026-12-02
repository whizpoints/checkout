import { NextResponse } from "next/server";
import { getDb, ensureMigrations } from "@/lib/db";
import { sendEmail } from "@/lib/brevo";
import {
  canAccessSensitiveSessionData,
  getCheckoutToken,
} from "@/lib/sessionAccess";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
};

function normalizeReceiptCode(value: unknown): string {
  return String(value || "")
    .trim()
    .toUpperCase()
    .replace(/[\s-]/g, "");
}

export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    await ensureMigrations();
    const db = getDb();
    const sessionId = params.id;
    const body = await req.json().catch(() => ({}));
    const receiptCode = normalizeReceiptCode(body.code || body.receiptNumber || body.receipt);
    const phone = typeof body.phone === "string" ? body.phone.trim() : null;

    if (!receiptCode) {
      return NextResponse.json(
        { error: "Enter the full M-Pesa confirmation code from your SMS." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    // Safaricom confirmation codes are 10 characters, but legacy/alternative
    // formats exist. Accept 8-15 alphanumeric characters and ask for the full
    // code rather than silently truncating it.
    if (!/^[A-Z0-9]{8,15}$/.test(receiptCode)) {
      return NextResponse.json(
        {
          error:
            "That confirmation code does not look valid. Copy the complete code from the M-Pesa SMS (letters and numbers, no spaces).",
        },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const res = await db.execute({
      sql: `SELECT s.*, a.name as app_name, a.webhook_url, a.webhook_secret,
                   u.email as merchant_email
            FROM checkout_sessions s
            JOIN apps a ON s.app_id = a.id
            JOIN users u ON a.user_id = u.id
            WHERE s.id = ?`,
      args: [sessionId],
    });

    if (res.rows.length === 0) {
      return NextResponse.json(
        { error: "Checkout session not found." },
        { status: 404, headers: NO_STORE_HEADERS }
      );
    }

    const session = res.rows[0] as Record<string, any>;
    const token = getCheckoutToken(req) || (typeof body.token === "string" ? body.token : null);

    if (!canAccessSensitiveSessionData(session, token)) {
      return NextResponse.json(
        { error: "This checkout link is missing a valid access token. Please reopen the checkout link." },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    if (session.status === "COMPLETED") {
      return NextResponse.json(
        { success: true, status: "COMPLETED", message: "This payment is already complete." },
        { headers: NO_STORE_HEADERS }
      );
    }

    if (session.status === "AWAITING_APPROVAL" && session.manual_review_status === "PENDING") {
      return NextResponse.json({
        success: true,
        status: "AWAITING_APPROVAL",
        message: "This confirmation code is already awaiting merchant verification.",
        reviewEtaMinutes: 15,
      });
    }

    // Prevent the same M-Pesa confirmation code from being claimed on multiple
    // checkout sessions (accidental or fraudulent reuse).
    const duplicate = await db.execute({
      sql: `SELECT id FROM checkout_sessions
            WHERE id != ? AND mpesa_receipt_number = ?
              AND status IN ('AWAITING_APPROVAL', 'COMPLETED')
            LIMIT 1`,
      args: [sessionId, receiptCode],
    });

    if (duplicate.rows.length > 0) {
      return NextResponse.json(
        {
          error:
            "This M-Pesa confirmation code has already been submitted for another payment. Please check the code and try again.",
        },
        { status: 409, headers: NO_STORE_HEADERS }
      );
    }

    await db.execute({
      sql: `UPDATE checkout_sessions SET
        status = 'AWAITING_APPROVAL',
        payment_method = 'mpesa',
        mpesa_receipt_number = ?,
        mpesa_error = NULL,
        customer_phone = COALESCE(?, customer_phone),
        manual_review_status = 'PENDING',
        manual_submitted_at = CURRENT_TIMESTAMP,
        manual_reviewed_at = NULL,
        manual_review_note = NULL,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?`,
      args: [receiptCode, phone || null, sessionId],
    });

    // Notify the merchant so they can verify the claim against their M-Pesa
    // statement. Email failures must never block the customer checkout.
    if (session.merchant_email) {
      const merchantBase = (
        process.env.NEXT_PUBLIC_APP_URL || "https://checkout.whizpoint.app"
      ).replace(/\/+$/, "");
      sendEmail({
        to: session.merchant_email as string,
        subject: `Manual M-Pesa verification required: ${session.currency} ${Number(
          session.amount
        ).toFixed(2)} (${session.app_name})`,
        html: `
          <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#0f172a">
            <div style="border:1px solid #e2e8f0;border-radius:16px;overflow:hidden">
              <div style="background:#0f172a;color:#fff;padding:20px 24px">
                <div style="font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#94a3b8">Manual verification</div>
                <div style="font-size:22px;font-weight:900;margin-top:4px">${session.currency} ${Number(session.amount).toFixed(2)}</div>
                <div style="font-size:13px;color:#cbd5e1;margin-top:2px">${session.app_name}</div>
              </div>
              <div style="padding:22px 24px">
                <p style="font-size:13px;line-height:1.6;color:#334155;margin:0 0 14px">
                  A customer submitted an M-Pesa confirmation code for a Till/Paybill payment that cannot be automatically verified.
                </p>
                <table style="width:100%;border-collapse:collapse;font-size:13px">
                  <tr><td style="padding:8px 0;color:#64748b">Confirmation code</td><td style="padding:8px 0;text-align:right;font-family:monospace;font-weight:800">${receiptCode}</td></tr>
                  <tr><td style="padding:8px 0;color:#64748b">Customer</td><td style="padding:8px 0;text-align:right;font-weight:600">${session.customer_name || "Guest"}</td></tr>
                  <tr><td style="padding:8px 0;color:#64748b">Phone</td><td style="padding:8px 0;text-align:right;font-weight:600">${phone || session.customer_phone || "Not supplied"}</td></tr>
                  <tr><td style="padding:8px 0;color:#64748b">Checkout reference</td><td style="padding:8px 0;text-align:right;font-family:monospace;font-size:11px">${sessionId}</td></tr>
                </table>
                <p style="font-size:12px;line-height:1.6;color:#64748b;margin:18px 0 0">
                  Verify the code against your M-Pesa statement, then approve or reject it from the merchant dashboard.
                </p>
                <a href="${merchantBase}/dashboard/approvals" style="display:inline-block;margin-top:18px;background:#0f172a;color:#fff;text-decoration:none;padding:11px 18px;border-radius:10px;font-size:13px;font-weight:700">Open pending approvals</a>
              </div>
            </div>
          </div>
        `,
        templateType: "merchant_alert",
      }).catch((err) => console.error("Manual review email error:", err));
    }

    return NextResponse.json(
      {
        success: true,
        status: "AWAITING_APPROVAL",
        message:
          "Payment submitted for verification. The merchant will confirm it against their M-Pesa statement.",
        reviewEtaMinutes: 15,
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error: any) {
    console.error("Manual M-Pesa confirmation error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to submit M-Pesa confirmation code." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
