/**
 * Safaricom Daraja Multi-Tenant Driver (M-Pesa Express / STK Push)
 * Supports dynamic tenant credentials (Shortcode, Passkey, Consumer Key, Consumer Secret).
 *
 * NOTE ON CALLBACK URL:
 * Safaricom's firewall filters out and rejects CallBackURLs containing sensitive keywords
 * like "mpesa", "stk", "money", "push", "checkout", "payment".
 * Hence, our callback endpoint uses neutral routing: `/api/v1/sync/cb/{token}`.
 */

export interface DarajaAuthResponse {
  access_token: string;
  expires_in: string;
}

export interface StkPushParams {
  consumerKey: string;
  consumerSecret: string;
  passkey: string;
  shortcode: string;
  partyB?: string; // Till Number or Paybill Number
  mpesaType?: "paybill" | "till";
  phone: string; // Accepts 07..., 01..., or 254...
  amount: number;
  callbackUrl: string;
  accountReference?: string;
  transactionDesc?: string;
  mode?: "live" | "sandbox";
}

export interface StkPushResponse {
  MerchantRequestID: string;
  CheckoutRequestID: string;
  ResponseCode: string;
  ResponseDescription: string;
  CustomerMessage: string;
}

function getDarajaBaseUrl(mode: "live" | "sandbox" = "live"): string {
  return mode === "live"
    ? "https://api.safaricom.co.ke"
    : "https://sandbox.safaricom.co.ke";
}

/**
 * Format any Kenyan phone number to 254XXXXXXXXX standard format.
 */
export function formatMpesaPhone(phone: string): string {
  let cleaned = phone.replace(/\D/g, "");
  if (cleaned.startsWith("0")) {
    cleaned = "254" + cleaned.substring(1);
  } else if (cleaned.startsWith("+254")) {
    cleaned = cleaned.substring(1);
  } else if (cleaned.length === 9) {
    cleaned = "254" + cleaned;
  }
  return cleaned;
}

/**
 * Get Daraja OAuth Access Token for tenant credentials.
 */
export async function getDarajaAccessToken(
  consumerKey: string,
  consumerSecret: string,
  mode: "live" | "sandbox" = "live"
): Promise<string> {
  const baseUrl = getDarajaBaseUrl(mode);
  const auth = Buffer.from(`${consumerKey.trim()}:${consumerSecret.trim()}`).toString("base64");

  const response = await fetch(
    `${baseUrl}/oauth/v1/generate?grant_type=client_credentials`,
    {
      method: "GET",
      headers: {
        Authorization: `Basic ${auth}`,
      },
    }
  );

  if (!response.ok) {
    const errText = await response.text();
    console.error("Daraja OAuth error:", errText);
    throw new Error(`Daraja Authentication failed: ${response.statusText}`);
  }

  const data = (await response.json()) as DarajaAuthResponse;
  return data.access_token;
}

function buildDarajaTimestampAndPassword(shortcode: string, passkey: string) {
  const now = new Date();
  const pad = (n: number) => n.toString().padStart(2, "0");
  const timestamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}${pad(
    now.getHours()
  )}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  const password = Buffer.from(`${shortcode.trim()}${passkey.trim()}${timestamp}`).toString(
    "base64"
  );
  return { timestamp, password };
}

/**
 * Trigger an M-Pesa Express STK Push to the buyer's phone.
 */
export async function initiateStkPush(params: StkPushParams): Promise<StkPushResponse> {
  const {
    consumerKey,
    consumerSecret,
    passkey,
    shortcode,
    partyB,
    mpesaType = "paybill",
    phone,
    amount,
    callbackUrl,
    accountReference = "Whizpoint",
    transactionDesc = "Order Payment",
    mode = "live",
  } = params;

  const accessToken = await getDarajaAccessToken(consumerKey, consumerSecret, mode);
  const baseUrl = getDarajaBaseUrl(mode);
  const { timestamp, password } = buildDarajaTimestampAndPassword(shortcode, passkey);

  const formattedPhone = formatMpesaPhone(phone);
  const roundedAmount = Math.max(1, Math.round(amount)); // Minimum 1 KES

  // Determine transaction type and target Party B (Paybill vs Buy Goods / Till Number)
  const isTill = mpesaType === "till";
  const transactionType = isTill ? "CustomerBuyGoodsOnline" : "CustomerPayBillOnline";
  const targetPartyB = partyB && partyB.trim() ? partyB.trim() : shortcode.trim();

  const payload = {
    BusinessShortCode: shortcode.trim(),
    Password: password,
    Timestamp: timestamp,
    TransactionType: transactionType,
    Amount: roundedAmount,
    PartyA: formattedPhone,
    PartyB: targetPartyB,
    PhoneNumber: formattedPhone,
    CallBackURL: callbackUrl, // Neutral URL with zero money/mpesa keywords
    AccountReference: isTill ? "Payment" : accountReference.substring(0, 12),
    TransactionDesc: transactionDesc.substring(0, 12),
  };

  const response = await fetch(`${baseUrl}/mpesa/stkpush/v1/processrequest`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error("Daraja STK Push error:", errorText);
    throw new Error(`Daraja STK Push request failed: ${response.statusText}`);
  }

  const result = (await response.json()) as StkPushResponse;
  return result;
}

export interface StkQueryResponse {
  ResponseCode?: string;
  ResponseDescription?: string;
  MerchantRequestID?: string;
  CheckoutRequestID?: string;
  ResultCode?: string | number;
  ResultDesc?: string;
  errorCode?: string;
  errorMessage?: string;
}

/**
 * Query Daraja for the status of an initiated STK Push request.
 * Used as a fallback when the asynchronous callback is delayed or unreachable.
 */
export async function queryStkPushStatus(params: {
  consumerKey: string;
  consumerSecret: string;
  passkey: string;
  shortcode: string;
  checkoutRequestId: string;
  mode?: "live" | "sandbox";
}): Promise<StkQueryResponse | null> {
  const {
    consumerKey,
    consumerSecret,
    passkey,
    shortcode,
    checkoutRequestId,
    mode = "live",
  } = params;

  const accessToken = await getDarajaAccessToken(consumerKey, consumerSecret, mode);
  const baseUrl = getDarajaBaseUrl(mode);
  const { timestamp, password } = buildDarajaTimestampAndPassword(shortcode, passkey);

  const response = await fetch(`${baseUrl}/mpesa/stkpushquery/v1/query`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      BusinessShortCode: shortcode.trim(),
      Password: password,
      Timestamp: timestamp,
      CheckoutRequestID: checkoutRequestId,
    }),
    cache: "no-store",
  });

  const text = await response.text();
  try {
    return text ? (JSON.parse(text) as StkQueryResponse) : null;
  } catch {
    return null;
  }
}

/**
 * Register C2B Validation & Confirmation URLs with Safaricom Daraja
 * so direct Till / Paybill payments notify the gateway automatically.
 */
export async function registerC2bUrls(params: {
  consumerKey: string;
  consumerSecret: string;
  shortcode: string;
  confirmationUrl: string;
  validationUrl: string;
  mode?: "live" | "sandbox";
}): Promise<{ ResponseCode?: string; ResponseDescription?: string }> {
  const {
    consumerKey,
    consumerSecret,
    shortcode,
    confirmationUrl,
    validationUrl,
    mode = "live",
  } = params;

  const accessToken = await getDarajaAccessToken(consumerKey, consumerSecret, mode);
  const baseUrl = getDarajaBaseUrl(mode);
  const version = mode === "live" ? "v2" : "v1";

  const response = await fetch(`${baseUrl}/mpesa/c2b/${version}/registerurl`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      ShortCode: shortcode.trim(),
      ResponseType: "Completed",
      ConfirmationURL: confirmationUrl,
      ValidationURL: validationUrl,
    }),
    cache: "no-store",
  });

  const text = await response.text();
  let data: Record<string, any> = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {}

  if (!response.ok) {
    throw new Error(
      data.errorMessage || data.ResponseDescription || `Daraja C2B registration failed (HTTP ${response.status})`
    );
  }

  return data;
}
