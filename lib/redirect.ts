/**
 * Builds a rich, trackable redirect URL for merchant success or cancel pages.
 * Attaches query parameters (name, tell/phone, email, amount, currency, reference, date, session_id)
 * so merchants can easily track and identify users on their frontend/backend.
 */
export function buildTrackingRedirectUrl(
  baseUrl: string,
  params: {
    sessionId: string;
    status: "completed" | "cancelled" | "failed";
    amount?: number | string;
    currency?: string;
    customerName?: string | null;
    customerEmail?: string | null;
    customerPhone?: string | null;
    paymentMethod?: string | null;
    referenceNumber?: string | null;
    date?: string | null;
    orderId?: string | null;
  }
): string {
  try {
    const url = new URL(baseUrl);
    url.searchParams.set("session_id", params.sessionId);
    url.searchParams.set("status", params.status);

    if (params.amount !== undefined && params.amount !== null) {
      url.searchParams.set("amount", String(params.amount));
    }
    if (params.currency) {
      url.searchParams.set("currency", params.currency.toUpperCase());
    }
    if (params.customerName) {
      url.searchParams.set("customer_name", params.customerName);
    }
    if (params.customerEmail) {
      url.searchParams.set("customer_email", params.customerEmail);
    }
    if (params.customerPhone) {
      url.searchParams.set("customer_phone", params.customerPhone);
      url.searchParams.set("tell", params.customerPhone); // alias for convenience
    }
    if (params.paymentMethod) {
      url.searchParams.set("payment_method", params.paymentMethod);
    }
    if (params.referenceNumber) {
      url.searchParams.set("reference", params.referenceNumber);
      url.searchParams.set("txn_id", params.referenceNumber); // alias for legacy systems
    }
    if (params.orderId) {
      url.searchParams.set("order_id", params.orderId);
    }

    url.searchParams.set("date", params.date || new Date().toISOString());

    return url.toString();
  } catch {
    // If baseUrl is relative or malformed, return with query appended safely
    const separator = baseUrl.includes("?") ? "&" : "?";
    const qs = new URLSearchParams({
      session_id: params.sessionId,
      status: params.status,
      ...(params.amount ? { amount: String(params.amount) } : {}),
      ...(params.currency ? { currency: params.currency } : {}),
      ...(params.customerName ? { customer_name: params.customerName } : {}),
      ...(params.customerPhone ? { customer_phone: params.customerPhone, tell: params.customerPhone } : {}),
      ...(params.customerEmail ? { customer_email: params.customerEmail } : {}),
      ...(params.referenceNumber ? { reference: params.referenceNumber } : {}),
      date: params.date || new Date().toISOString(),
    });
    return `${baseUrl}${separator}${qs.toString()}`;
  }
}
