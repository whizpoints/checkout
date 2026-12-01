/**
 * Multi-Tenant PayPal Orders v2 API Client
 * Supports dynamic merchant credentials per-app in either 'live' or 'sandbox' mode.
 */

export interface PayPalTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
}

export interface PayPalOrderResponse {
  id: string;
  status: string;
  links: Array<{ href: string; rel: string; method: string }>;
}

export interface PayPalCaptureResponse {
  id: string;
  status: string;
  payer?: {
    email_address?: string;
    name?: { given_name?: string; surname?: string };
  };
  purchase_units?: Array<{
    payments?: {
      captures?: Array<{
        id: string;
        status: string;
        amount: { currency_code: string; value: string };
      }>;
    };
  }>;
}

function getPayPalBaseUrl(mode: "live" | "sandbox" = "live"): string {
  return mode === "live"
    ? "https://api-m.paypal.com"
    : "https://api-m.sandbox.paypal.com";
}

/**
 * Fetch OAuth 2.0 Access Token from PayPal using the merchant app's Client ID & Client Secret.
 */
export async function getPayPalAccessToken(
  clientId: string,
  clientSecret: string,
  mode: "live" | "sandbox" = "live"
): Promise<string> {
  if (!clientId || !clientSecret) {
    throw new Error("Missing PayPal Client ID or Secret for this merchant app.");
  }

  const baseUrl = getPayPalBaseUrl(mode);
  const basicAuth = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");

  const response = await fetch(`${baseUrl}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${basicAuth}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error("PayPal OAuth failed:", errorText);
    throw new Error(`PayPal OAuth authentication failed: ${response.statusText}`);
  }

  const data = (await response.json()) as PayPalTokenResponse;
  return data.access_token;
}

export const PAYPAL_SUPPORTED_CURRENCIES = new Set([
  "USD", "EUR", "GBP", "CAD", "AUD", "JPY", "CHF", "NZD", "SGD", "HKD",
  "SEK", "DKK", "PLN", "NOK", "HUF", "CZK", "ILS", "MXN", "BRL", "MYR",
  "PHP", "TWD", "THB"
]);

/**
 * Create a PayPal Order with intent 'CAPTURE'.
 */
export async function createPayPalOrder(
  accessToken: string,
  orderData: {
    amount: number;
    currency: string;
    description?: string;
    customId?: string;
    returnUrl?: string;
    cancelUrl?: string;
  },
  mode: "live" | "sandbox" = "live"
): Promise<PayPalOrderResponse> {
  const baseUrl = getPayPalBaseUrl(mode);

  let targetCurrency = orderData.currency.toUpperCase();
  let targetAmount = orderData.amount;
  let currencyNotice = "";

  // PayPal does not accept KES natively. Convert to USD at 130 KES per USD.
  if (!PAYPAL_SUPPORTED_CURRENCIES.has(targetCurrency)) {
    targetCurrency = "USD";
    targetAmount = Math.max(0.01, Number((orderData.amount / 130).toFixed(2)));
    currencyNotice = ` (${orderData.currency} ${orderData.amount} ≈ $${targetAmount} USD)`;
  }

  const payload = {
    intent: "CAPTURE",
    purchase_units: [
      {
        custom_id: orderData.customId,
        description: (orderData.description || "Checkout Order") + currencyNotice,
        amount: {
          currency_code: targetCurrency,
          value: targetAmount.toFixed(2),
        },
      },
    ],
    application_context: {
      brand_name: "Whizpoint Checkout",
      landing_page: "NO_PREFERENCE",
      user_action: "PAY_NOW",
      return_url: orderData.returnUrl,
      cancel_url: orderData.cancelUrl,
    },
  };

  const response = await fetch(`${baseUrl}/v2/checkout/orders`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errText = await response.text();
    console.error("PayPal Create Order error:", errText);

    let parsedMsg = `PayPal Order creation failed (${response.status})`;
    try {
      const errJson = JSON.parse(errText);
      const detail = errJson.details?.[0];
      if (detail?.issue === "PAYEE_ACCOUNT_RESTRICTED") {
        parsedMsg = "PAYEE_ACCOUNT_RESTRICTED: The merchant's PayPal account is restricted. The merchant must resolve limitations in their PayPal console.";
      } else if (detail?.description) {
        parsedMsg = `${detail.issue || errJson.name}: ${detail.description}`;
      } else if (errJson.message) {
        parsedMsg = `${errJson.name}: ${errJson.message}`;
      }
    } catch {}

    throw new Error(parsedMsg);
  }

  return (await response.json()) as PayPalOrderResponse;
}

/**
 * Capture an authorized PayPal Order.
 */
export async function capturePayPalOrder(
  accessToken: string,
  orderId: string,
  mode: "live" | "sandbox" = "live"
): Promise<PayPalCaptureResponse> {
  const baseUrl = getPayPalBaseUrl(mode);

  const response = await fetch(`${baseUrl}/v2/checkout/orders/${orderId}/capture`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
  });

  if (!response.ok) {
    const err = await response.text();
    console.error("PayPal Capture error:", err);
    throw new Error(`Failed to capture PayPal order: ${response.statusText}`);
  }

  return (await response.json()) as PayPalCaptureResponse;
}
