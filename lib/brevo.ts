import nodemailer from "nodemailer";
import { getDb, ensureMigrations } from "./db";
import crypto from "crypto";

const EMAIL_LOGO_URL = "https://whizpoint.app/_next/image?url=%2Ficon.png&w=1920&q=75";

function getAppBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL || "https://checkout.whizpoint.app").replace(/\/+$/, "");
}

interface EmailPayload {
  to: string;
  subject: string;
  html: string;
  text?: string;
  templateType: "customer_receipt" | "merchant_alert" | "welcome" | "security_alert";
}

let transporterInstance: nodemailer.Transporter | null = null;

function getTransporter(): nodemailer.Transporter | null {
  const host = process.env.BREVO_SMTP_SERVER || "smtp-relay.brevo.com";
  const port = Number(process.env.BREVO_SMTP_PORT) || 587;
  const user = process.env.BREVO_SMTP_LOGIN;
  const pass = process.env.BREVO_SMTP_KEY;

  if (!user || !pass) {
    return null;
  }

  if (!transporterInstance) {
    transporterInstance = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      connectionTimeout: 5000,
      greetingTimeout: 5000,
      socketTimeout: 8000,
      auth: { user, pass },
    });
  }

  return transporterInstance;
}

async function sendViaBrevoApi(
  apiKey: string,
  fromName: string,
  fromEmail: string,
  payload: EmailPayload
): Promise<{ messageId: string }> {
  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      accept: "application/json",
      "content-type": "application/json",
      "api-key": apiKey,
    },
    body: JSON.stringify({
      sender: { name: fromName, email: fromEmail },
      to: [{ email: payload.to }],
      subject: payload.subject,
      htmlContent: payload.html,
      textContent: payload.text || payload.subject,
    }),
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => response.statusText);
    throw new Error(`Brevo API ${response.status}: ${errText}`);
  }

  const data = (await response.json().catch(() => ({}))) as { messageId?: string };
  return { messageId: data.messageId || `brevo_api_${Date.now()}` };
}

export async function sendEmail(
  payload: EmailPayload
): Promise<{ success: boolean; messageId?: string; error?: string }> {
  await ensureMigrations();
  const db = getDb();
  const logId = "eml_" + crypto.randomBytes(12).toString("hex");

  const apiKey = process.env.BREVO_API_KEY?.trim();
  const transporter = apiKey ? null : getTransporter();
  const fromName = process.env.BREVO_FROM_NAME || "Whizpoint Checkout";
  const fromEmail = process.env.BREVO_FROM_EMAIL || "billing@whizpoint.app";
  const fromAddress = `"${fromName}" <${fromEmail}>`;

  if (!apiKey && !transporter) {
    console.warn(
      `[Brevo Mail] Skipped sending to ${payload.to} - BREVO_API_KEY or BREVO_SMTP_LOGIN/KEY not configured.`
    );
    await db.execute({
      sql: `INSERT INTO email_logs (id, recipient, subject, template_type, status, error_message) VALUES (?, ?, ?, ?, ?, ?)`,
      args: [
        logId,
        payload.to,
        payload.subject,
        payload.templateType,
        "SKIPPED",
        "Brevo API key or SMTP credentials not configured",
      ],
    });
    return { success: false, error: "Brevo credentials missing" };
  }

  try {
    let messageId: string;
    if (apiKey) {
      // Use HTTPS REST API on port 443 (avoids Render outbound SMTP port blocking)
      const res = await sendViaBrevoApi(apiKey, fromName, fromEmail, payload);
      messageId = res.messageId;
    } else {
      const info = await transporter!.sendMail({
        from: fromAddress,
        to: payload.to,
        subject: payload.subject,
        html: payload.html,
        text: payload.text || payload.subject,
      });
      messageId = info.messageId;
    }

    await db.execute({
      sql: `INSERT INTO email_logs (id, recipient, subject, template_type, message_id, status) VALUES (?, ?, ?, ?, ?, ?)`,
      args: [logId, payload.to, payload.subject, payload.templateType, messageId, "SENT"],
    });

    return { success: true, messageId };
  } catch (error: any) {
    console.error("[Brevo Mail Error]:", error);
    await db.execute({
      sql: `INSERT INTO email_logs (id, recipient, subject, template_type, status, error_message) VALUES (?, ?, ?, ?, ?, ?)`,
      args: [
        logId,
        payload.to,
        payload.subject,
        payload.templateType,
        "FAILED",
        error?.message || "Unknown error",
      ],
    });
    return { success: false, error: error?.message };
  }
}

/**
 * Modern HTML Customer Payment Receipt & Tax Invoice
 */
export function renderCustomerReceiptHtml(data: {
  customerName?: string;
  merchantName: string;
  sessionId: string;
  amount: number;
  currency: string;
  description: string;
  paymentMethod: "paypal" | "mpesa";
  receiptNumber?: string;
  date: string;
}): string {
  const isMpesa = data.paymentMethod === "mpesa";
  const methodLabel = isMpesa ? "M-Pesa Express" : "PayPal & Card";
  const badgeColor = isMpesa ? "#009639" : "#0070BA";
  const badgeBg = isMpesa ? "#E6F6ED" : "#E8F4FD";
  const formattedAmount = `${data.currency.toUpperCase()} ${data.amount.toFixed(2)}`;

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Payment Receipt - ${data.merchantName}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #F8FAFC; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; -webkit-font-smoothing: antialiased; color: #0F172A;">
  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #F8FAFC; width: 100%; table-layout: fixed;">
    <tr>
      <td align="center" style="padding: 40px 16px;">
        <!-- Card Container -->
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width: 580px; background-color: #FFFFFF; border-radius: 20px; border: 1px solid #E2E8F0; box-shadow: 0 4px 16px rgba(15, 23, 42, 0.04); overflow: hidden;">
          <!-- Header -->
          <tr>
            <td align="center" style="padding: 40px 36px 32px; background: linear-gradient(180deg, #FFFFFF 0%, #FAFCFF 100%); border-bottom: 1px solid #F1F5F9;">
              <img src="${EMAIL_LOGO_URL}" alt="Whizpoint" width="140" style="height: auto; max-height: 48px; display: block; margin: 0 auto 20px; object-fit: contain;" />
              <div style="display: inline-block; padding: 6px 16px; border-radius: 9999px; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.8px; background-color: ${badgeBg}; color: ${badgeColor};">
                ✓ Payment Successful
              </div>
              <div style="font-size: 13px; font-weight: 700; color: #64748B; text-transform: uppercase; letter-spacing: 0.6px; margin-top: 16px; margin-bottom: 4px;">
                ${data.merchantName}
              </div>
              <div style="font-size: 42px; font-weight: 900; color: #0F172A; margin: 4px 0 8px; letter-spacing: -0.5px; line-height: 1;">
                ${formattedAmount}
              </div>
              <p style="margin: 0; font-size: 13px; color: #64748B;">
                Thank you for your purchase. Your payment has been confirmed.
              </p>
            </td>
          </tr>

          <!-- Itemized Breakdown -->
          <tr>
            <td style="padding: 32px 36px 20px;">
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse: collapse;">
                <tr style="border-bottom: 1px solid #F1F5F9;">
                  <td style="padding: 13px 0; color: #64748B; font-size: 13px; font-weight: 500;">Item / Description</td>
                  <td align="right" style="padding: 13px 0; color: #0F172A; font-size: 13px; font-weight: 700;">${data.description || "Order Checkout"}</td>
                </tr>
                <tr style="border-bottom: 1px solid #F1F5F9;">
                  <td style="padding: 13px 0; color: #64748B; font-size: 13px; font-weight: 500;">Payment Method</td>
                  <td align="right" style="padding: 13px 0; color: ${badgeColor}; font-size: 13px; font-weight: 700;">${methodLabel}</td>
                </tr>
                ${data.receiptNumber ? `
                <tr style="border-bottom: 1px solid #F1F5F9;">
                  <td style="padding: 13px 0; color: #64748B; font-size: 13px; font-weight: 500;">Receipt / Ref #</td>
                  <td align="right" style="padding: 13px 0; color: #0F172A; font-size: 12px; font-weight: 700; font-family: 'SFMono-Regular', Menlo, Monaco, Consolas, monospace;">${data.receiptNumber}</td>
                </tr>` : ""}
                <tr style="border-bottom: 1px solid #F1F5F9;">
                  <td style="padding: 13px 0; color: #64748B; font-size: 13px; font-weight: 500;">Transaction ID</td>
                  <td align="right" style="padding: 13px 0; color: #475569; font-size: 12px; font-weight: 600; font-family: 'SFMono-Regular', Menlo, Monaco, Consolas, monospace;">${data.sessionId}</td>
                </tr>
                <tr>
                  <td style="padding: 13px 0; color: #64748B; font-size: 13px; font-weight: 500;">Timestamp</td>
                  <td align="right" style="padding: 13px 0; color: #475569; font-size: 12px; font-weight: 600;">${data.date}</td>
                </tr>
              </table>

              <!-- Callout Info Box -->
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top: 28px; background-color: #F8FAFC; border-radius: 14px; border: 1px solid #E2E8F0;">
                <tr>
                  <td style="padding: 18px 20px; font-size: 12px; line-height: 1.6; color: #475569;">
                    <strong style="color: #0F172A;">Need support with this order?</strong><br/>
                    Please reach out to ${data.merchantName} or contact Whizpoint Engineering via WhatsApp at <a href="https://wa.me/254740841168" style="color: #0070BA; font-weight: 700; text-decoration: none;">+254 740 841 168</a> or call <a href="tel:+254740841168" style="color: #0070BA; font-weight: 700; text-decoration: none;">0740841168</a>.
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="padding: 28px 36px; background-color: #F8FAFC; border-top: 1px solid #E2E8F0; font-size: 11px; color: #94A3B8; line-height: 1.6;">
              Secured by <strong>Whizpoint Checkout</strong> &bull; AES-256-GCM Cryptographic Vault<br/>
              A product of Whizpoint Solutions &bull; Nairobi, Kenya<br/>
              <a href="${getAppBaseUrl()}" style="color: #0070BA; text-decoration: none; font-weight: 600;">${getAppBaseUrl().replace(/^https?:\/\//, '')}</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;
}

/**
 * Modern HTML Merchant Payment Received Alert
 */
export function renderMerchantPaymentAlertHtml(data: {
  merchantName: string;
  sessionId: string;
  amount: number;
  currency: string;
  paymentMethod: "paypal" | "mpesa";
  customerEmail?: string;
  customerPhone?: string;
  referenceNumber?: string;
  date?: string;
}): string {
  const isMpesa = data.paymentMethod === "mpesa";
  const methodLabel = isMpesa ? "M-Pesa Express" : "PayPal";
  const badgeColor = isMpesa ? "#009639" : "#0070BA";
  const formattedAmount = `${data.currency.toUpperCase()} ${data.amount.toFixed(2)}`;

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Payment Received - ${data.merchantName}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #F8FAFC; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; -webkit-font-smoothing: antialiased; color: #0F172A;">
  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #F8FAFC; width: 100%; table-layout: fixed;">
    <tr>
      <td align="center" style="padding: 40px 16px;">
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width: 580px; background-color: #FFFFFF; border-radius: 20px; border: 1px solid #E2E8F0; box-shadow: 0 4px 16px rgba(15, 23, 42, 0.04); overflow: hidden;">
          <!-- Header -->
          <tr>
            <td align="center" style="padding: 36px 36px 28px; background: linear-gradient(180deg, #FFFFFF 0%, #FAFCFF 100%); border-bottom: 1px solid #F1F5F9;">
              <img src="${EMAIL_LOGO_URL}" alt="Whizpoint" width="140" style="height: auto; max-height: 48px; display: block; margin: 0 auto 18px; object-fit: contain;" />
              <div style="display: inline-block; padding: 5px 14px; border-radius: 9999px; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.8px; background-color: #ECFDF5; color: #059669;">
                💰 Incoming Payment Received
              </div>
              <div style="font-size: 40px; font-weight: 900; color: #0F172A; margin: 12px 0 4px; letter-spacing: -0.5px;">
                ${formattedAmount}
              </div>
              <p style="margin: 0; font-size: 13px; font-weight: 600; color: ${badgeColor};">
                Settled via ${methodLabel}
              </p>
            </td>
          </tr>

          <!-- Content -->
          <tr>
            <td style="padding: 32px 36px 24px;">
              <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6; color: #334155;">
                Hello <strong>${data.merchantName}</strong>,<br/>
                A buyer has completed checkout on your store. The funds have routed directly to your linked account.
              </p>

              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 20px 0; border: 1px solid #E2E8F0; border-radius: 12px; overflow: hidden; font-size: 13px;">
                <tr style="background-color: #F8FAFC; border-bottom: 1px solid #E2E8F0;">
                  <td style="padding: 10px 16px; color: #64748B; font-weight: 600;">Field</td>
                  <td style="padding: 10px 16px; color: #64748B; font-weight: 600; text-align: right;">Details</td>
                </tr>
                <tr style="border-bottom: 1px solid #F1F5F9;">
                  <td style="padding: 11px 16px; color: #64748B;">Amount</td>
                  <td style="padding: 11px 16px; font-weight: 700; color: #0F172A; text-align: right;">${formattedAmount}</td>
                </tr>
                <tr style="border-bottom: 1px solid #F1F5F9;">
                  <td style="padding: 11px 16px; color: #64748B;">Payment Rail</td>
                  <td style="padding: 11px 16px; font-weight: 700; color: ${badgeColor}; text-align: right;">${methodLabel}</td>
                </tr>
                ${data.customerEmail ? `
                <tr style="border-bottom: 1px solid #F1F5F9;">
                  <td style="padding: 11px 16px; color: #64748B;">Buyer Email</td>
                  <td style="padding: 11px 16px; font-weight: 600; color: #0F172A; text-align: right;">${data.customerEmail}</td>
                </tr>` : ""}
                ${data.customerPhone ? `
                <tr style="border-bottom: 1px solid #F1F5F9;">
                  <td style="padding: 11px 16px; color: #64748B;">Buyer Phone</td>
                  <td style="padding: 11px 16px; font-weight: 600; color: #0F172A; text-align: right; font-family: monospace;">${data.customerPhone}</td>
                </tr>` : ""}
                ${data.referenceNumber ? `
                <tr style="border-bottom: 1px solid #F1F5F9;">
                  <td style="padding: 11px 16px; color: #64748B;">Reference / Receipt</td>
                  <td style="padding: 11px 16px; font-weight: 600; color: #0F172A; text-align: right; font-family: monospace;">${data.referenceNumber}</td>
                </tr>` : ""}
                ${data.date ? `
                <tr style="border-bottom: 1px solid #F1F5F9;">
                  <td style="padding: 11px 16px; color: #64748B;">Timestamp</td>
                  <td style="padding: 11px 16px; font-weight: 600; color: #0F172A; text-align: right;">${data.date}</td>
                </tr>` : ""}
                <tr>
                  <td style="padding: 11px 16px; color: #64748B;">Session ID</td>
                  <td style="padding: 11px 16px; font-weight: 500; color: #64748B; text-align: right; font-family: monospace; font-size: 11px;">${data.sessionId}</td>
                </tr>
              </table>

              <div style="text-align: center; margin-top: 28px;">
                <a href="${getAppBaseUrl()}/dashboard/transactions" style="display: inline-block; background-color: #0F172A; color: #FFFFFF !important; text-decoration: none; padding: 13px 26px; border-radius: 12px; font-weight: 700; font-size: 13px; box-shadow: 0 2px 4px rgba(15, 23, 42, 0.1);">
                  Open Merchant Dashboard &rarr;
                </a>
              </div>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="padding: 24px 36px; background-color: #F8FAFC; border-top: 1px solid #E2E8F0; font-size: 11px; color: #94A3B8;">
              Whizpoint Checkout &bull; Multi-Tenant Payment Gateway Platform<br/>
              <a href="${getAppBaseUrl()}" style="color: #0070BA; text-decoration: none; font-weight: 600;">${getAppBaseUrl().replace(/^https?:\/\//, '')}</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;
}

/**
 * Modern HTML Merchant Welcome & Setup Email
 */
export function renderMerchantWelcomeHtml(data: { fullName: string; companyName?: string }): string {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Welcome to Whizpoint Checkout</title>
</head>
<body style="margin: 0; padding: 0; background-color: #F8FAFC; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; -webkit-font-smoothing: antialiased; color: #0F172A;">
  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #F8FAFC; width: 100%; table-layout: fixed;">
    <tr>
      <td align="center" style="padding: 40px 16px;">
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width: 580px; background-color: #FFFFFF; border-radius: 20px; border: 1px solid #E2E8F0; box-shadow: 0 4px 16px rgba(15, 23, 42, 0.04); overflow: hidden;">
          <!-- Header -->
          <tr>
            <td align="center" style="padding: 38px 36px 28px; background: linear-gradient(180deg, #FFFFFF 0%, #FAFCFF 100%); border-bottom: 1px solid #F1F5F9;">
              <img src="${EMAIL_LOGO_URL}" alt="Whizpoint" width="140" style="height: auto; max-height: 48px; display: block; margin: 0 auto 18px; object-fit: contain;" />
              <div style="display: inline-block; padding: 5px 14px; border-radius: 9999px; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.8px; background-color: #EFF6FF; color: #1D4ED8;">
                🚀 Merchant Account Ready
              </div>
              <h1 style="font-size: 24px; font-weight: 800; color: #0F172A; margin: 14px 0 6px; letter-spacing: -0.3px;">
                Welcome, ${data.fullName}!
              </h1>
              <p style="margin: 0; font-size: 13px; color: #64748B;">
                Your gateway for PayPal and M-Pesa is officially live.
              </p>
            </td>
          </tr>

          <!-- Content -->
          <tr>
            <td style="padding: 32px 36px 28px; font-size: 14px; line-height: 1.6; color: #334155;">
              <p style="margin: 0 0 16px;">
                Your merchant console has been provisioned${data.companyName ? ` for <strong>${data.companyName}</strong>` : ""}. Connect your PayPal and M-Pesa credentials to start accepting payments with zero PCI burden.
              </p>

              <!-- Step 1 -->
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 14px 0; background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 12px;">
                <tr>
                  <td style="padding: 16px;">
                    <div style="font-weight: 800; color: #0F172A; font-size: 13px; margin-bottom: 3px;">
                      1. Connect Your Credentials
                    </div>
                    <div style="font-size: 12px; color: #64748B;">
                      Enter your PayPal Client ID/Secret and Safaricom Till/Paybill in Settings. Every secret is encrypted at rest using AES-256-GCM.
                    </div>
                  </td>
                </tr>
              </table>

              <!-- Step 2 -->
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 14px 0; background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 12px;">
                <tr>
                  <td style="padding: 16px;">
                    <div style="font-weight: 800; color: #0F172A; font-size: 13px; margin-bottom: 3px;">
                      2. Install the Official SDK
                    </div>
                    <div style="font-size: 12px; color: #0070BA; font-family: 'SFMono-Regular', Menlo, Monaco, Consolas, monospace; font-weight: 600;">
                      npm install @whizpoint/checkout
                    </div>
                  </td>
                </tr>
              </table>

              <!-- Step 3 -->
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 14px 0; background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 12px;">
                <tr>
                  <td style="padding: 16px;">
                    <div style="font-weight: 800; color: #0F172A; font-size: 13px; margin-bottom: 3px;">
                      3. Create Sessions with 1 API Call
                    </div>
                    <div style="font-size: 12px; color: #64748B;">
                      Call <code>checkout.sessions.create()</code> to give your customers instant hosted checkout redirects.
                    </div>
                  </td>
                </tr>
              </table>

              <div style="text-align: center; margin-top: 28px;">
                <a href="${getAppBaseUrl()}/dashboard" style="display: inline-block; background-color: #0070BA; color: #FFFFFF !important; text-decoration: none; padding: 13px 28px; border-radius: 12px; font-weight: 700; font-size: 13px; box-shadow: 0 2px 4px rgba(0, 112, 186, 0.2);">
                  Open Merchant Console &rarr;
                </a>
              </div>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="padding: 24px 36px; background-color: #F8FAFC; border-top: 1px solid #E2E8F0; font-size: 11px; color: #94A3B8;">
              Whizpoint Solutions &bull; Nairobi, Kenya<br/>
              Developer WhatsApp: <a href="https://wa.me/254740841168" style="color: #0070BA; text-decoration: none; font-weight: 600;">+254 740 841 168</a> &bull; Phone: <a href="tel:+254740841168" style="color: #0070BA; text-decoration: none; font-weight: 600;">0740841168</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;
}

/**
 * Modern HTML Security Sign In Alert
 */
export function renderSecurityAlertHtml(data: { fullName: string; date: string }): string {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Security Alert - Sign In Detected</title>
</head>
<body style="margin: 0; padding: 0; background-color: #F8FAFC; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; -webkit-font-smoothing: antialiased; color: #0F172A;">
  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #F8FAFC; width: 100%; table-layout: fixed;">
    <tr>
      <td align="center" style="padding: 40px 16px;">
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width: 580px; background-color: #FFFFFF; border-radius: 20px; border: 1px solid #E2E8F0; box-shadow: 0 4px 16px rgba(15, 23, 42, 0.04); overflow: hidden;">
          <!-- Header -->
          <tr>
            <td align="center" style="padding: 36px 36px 24px; background: linear-gradient(180deg, #FFFFFF 0%, #FAFCFF 100%); border-bottom: 1px solid #F1F5F9;">
              <img src="${EMAIL_LOGO_URL}" alt="Whizpoint" width="140" style="height: auto; max-height: 48px; display: block; margin: 0 auto 18px; object-fit: contain;" />
              <div style="display: inline-block; padding: 5px 14px; border-radius: 9999px; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.8px; background-color: #FEF3C7; color: #B45309;">
                🔒 Security Notice
              </div>
              <h2 style="font-size: 20px; font-weight: 800; color: #0F172A; margin: 14px 0 4px;">
                Successful Sign In Detected
              </h2>
              <p style="margin: 0; font-size: 13px; color: #64748B;">
                Whizpoint Checkout Merchant Console
              </p>
            </td>
          </tr>

          <!-- Content -->
          <tr>
            <td style="padding: 30px 36px 24px; font-size: 13px; line-height: 1.6; color: #334155;">
              <p style="margin: 0 0 14px;">Hello <strong>${data.fullName}</strong>,</p>
              <p style="margin: 0 0 16px;">
                A new sign-in to your merchant account was detected on <strong>${data.date}</strong>.
              </p>

              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 12px; margin: 18px 0;">
                <tr>
                  <td style="padding: 16px; font-size: 12px; color: #475569; line-height: 1.6;">
                    If this was you, you can safely disregard this notification. If you did not authorize this login, please immediately rotate your password in <a href="${getAppBaseUrl()}/dashboard/settings" style="color: #0070BA; font-weight: 700; text-decoration: none;">Dashboard Settings</a> and regenerate your API Keys.
                  </td>
                </tr>
              </table>

              <div style="text-align: center; margin-top: 24px;">
                <a href="${getAppBaseUrl()}/dashboard" style="display: inline-block; background-color: #0F172A; color: #FFFFFF !important; text-decoration: none; padding: 12px 24px; border-radius: 12px; font-weight: 700; font-size: 13px;">
                  Open Merchant Dashboard &rarr;
                </a>
              </div>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="padding: 24px 36px; background-color: #F8FAFC; border-top: 1px solid #E2E8F0; font-size: 11px; color: #94A3B8;">
              Whizpoint Solutions Security Operations &bull; <a href="${getAppBaseUrl()}" style="color: #0070BA; text-decoration: none;">${getAppBaseUrl().replace(/^https?:\/\//, '')}</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;
}
