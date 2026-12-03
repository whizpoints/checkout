"use client";

import { useEffect, useState } from "react";
import DashboardShell from "@/components/DashboardShell";
import { WhizpointLogo, PayPalLogo, MpesaLogo } from "@/components/Logos";
import {
  Layers,
  Plus,
  Key,
  Copy,
  Check,
  RefreshCw,
  Shield,
  ExternalLink,
  Trash2,
  Edit,
  Loader2,
  AlertCircle,
  Eye,
  EyeOff,
  Sparkles,
  X,
  Globe,
} from "lucide-react";

export default function AppsPage() {
  const [user, setUser] = useState<any>(null);
  const [apps, setApps] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Create/Edit Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingApp, setEditingApp] = useState<any | null>(null);
  const [appName, setAppName] = useState("");
  const [brandLogoUrl, setBrandLogoUrl] = useState("");
  const [brandColor, setBrandColor] = useState("#0f172a");
  const [paypalClientId, setPaypalClientId] = useState("");
  const [paypalClientSecret, setPaypalClientSecret] = useState("");
  const [paypalMode, setPaypalMode] = useState<"live" | "sandbox">("live");
  const [mpesaEnabled, setMpesaEnabled] = useState(true);
  const [mpesaShortcode, setMpesaShortcode] = useState("");
  const [mpesaType, setMpesaType] = useState<"paybill" | "till">("paybill");
  const [mpesaPartyB, setMpesaPartyB] = useState("");
  const [mpesaConsumerKey, setMpesaConsumerKey] = useState("");
  const [mpesaConsumerSecret, setMpesaConsumerSecret] = useState("");
  const [mpesaPasskey, setMpesaPasskey] = useState("");
  const [mpesaMode, setMpesaMode] = useState<"live" | "sandbox">("live");
  const [webhookUrl, setWebhookUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  // New API Key Alert Modal
  const [rawKeyDisplay, setRawKeyDisplay] = useState<{ key: string; appName: string } | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedSecretId, setCopiedSecretId] = useState<string | null>(null);

  // Confirm & Error Modals (replacing native confirm/alert)
  const [confirmAction, setConfirmAction] = useState<{
    type: "regenerate" | "delete";
    app: any;
  } | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [errorModal, setErrorModal] = useState<{
    title: string;
    message: string;
  } | null>(null);
  const [noticeModal, setNoticeModal] = useState<{
    title: string;
    message: string;
    detail?: string;
  } | null>(null);
  const [c2bLoadingId, setC2bLoadingId] = useState<string | null>(null);

  // Developer & AI Hand-off Kit Modal
  const [devKitApp, setDevKitApp] = useState<any | null>(null);
  const [devKitLang, setDevKitLang] = useState<"ai" | "curl" | "node" | "python" | "php">("ai");
  const [copiedDevKit, setCopiedDevKit] = useState(false);

  const getDevKitSnippet = (app: any, lang: string) => {
    const key = app?.api_key_prefix ? `${app.api_key_prefix}your_key_secret` : "whiz_live_your_api_key_here";
    const secret = app?.webhook_secret || "whsec_your_webhook_secret";
    const appName = app?.name || "My Store";
    const host = (typeof window !== "undefined" && window.location.origin)
      ? window.location.origin
      : (process.env.NEXT_PUBLIC_APP_URL || "https://checkout.whizpoint.app");

    if (lang === "ai") {
      return `You are integrating Whizpoint Checkout into our application for merchant app "${appName}".

### 1. API Endpoint & Auth
- **URL**: POST ${host}/api/v1/checkout/sessions
- **Headers**:
  - Authorization: Bearer ${key}
  - Content-Type: application/json

### 2. Request Payload Schema
Provide rich customer details so payments can be tracked cleanly:
{
  "amount": 2500,
  "currency": "KES", // or "USD", "EUR", "GBP"
  "description": "Order #1092 - 2x Items",
  "customer_name": "Jane Doe",
  "customer_phone": "0740841168", // mobile / tell number
  "customer_email": "jane@example.com",
  "success_url": "https://your-domain.com/checkout/success",
  "cancel_url": "https://your-domain.com/checkout/cancel",
  "metadata": {
    "order_id": "ORD-1092",
    "user_id": "usr_789"
  }
}

### 3. Response & Browser Redirect
The API returns:
{
  "session_id": "sess_...",
  "checkout_url": "${host}/c/sess_...",
  "status": "PENDING"
}
Redirect the customer's browser to checkout_url.

### 4. Unique Tracking URL on Success Return
When the customer completes payment via M-Pesa or PayPal, they are redirected back to:
https://your-domain.com/checkout/success?session_id=sess_...&status=completed&amount=2500&currency=KES&customer_name=Jane+Doe&customer_phone=0740841168&tell=0740841168&customer_email=jane@example.com&payment_method=mpesa&reference=QHX91823&date=2026-11-22T08:00:00Z

Extract these URL parameters on your success page to instantly credit the user's account and render an order confirmation without delay!

### 5. Webhook Listener (HMAC-SHA256)
Our server will also send an asynchronous event "checkout.session.completed" to your webhook URL with the header X-Whizpoint-Signature. Verify it using HMAC-SHA256 with Webhook Secret: ${secret}.`;
    }

    if (lang === "curl") {
      return `curl -X POST ${host}/api/v1/checkout/sessions \\
  -H "Authorization: Bearer ${key}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "amount": 2500,
    "currency": "KES",
    "description": "Order #1092",
    "customer_name": "Jane Doe",
    "customer_phone": "0740841168",
    "customer_email": "jane@example.com",
    "success_url": "https://your-domain.com/checkout/success",
    "cancel_url": "https://your-domain.com/checkout/cancel"
  }'`;
    }

    if (lang === "node") {
      return `import { WhizpointCheckout } from "@whizpoint/checkout";

const checkout = new WhizpointCheckout({
  apiKey: "${key}",
  baseUrl: "${host}",
});

const session = await checkout.sessions.create({
  amount: 2500,
  currency: "KES",
  description: "Order #1092",
  customerName: "Jane Doe",
  customerPhone: "0740841168",
  customerEmail: "jane@example.com",
  successUrl: "https://your-domain.com/checkout/success",
  cancelUrl: "https://your-domain.com/checkout/cancel"
});

// Redirect user to the hosted checkout page:
console.log("Hosted checkout URL:", session.checkoutUrl);`;
    }

    if (lang === "python") {
      return `import requests

url = "${host}/api/v1/checkout/sessions"
headers = {
    "Authorization": "Bearer ${key}",
    "Content-Type": "application/json"
}
payload = {
    "amount": 2500,
    "currency": "KES",
    "description": "Order #1092",
    "customer_name": "Jane Doe",
    "customer_phone": "0740841168",
    "customer_email": "jane@example.com",
    "success_url": "https://your-domain.com/checkout/success",
    "cancel_url": "https://your-domain.com/checkout/cancel"
}

res = requests.post(url, json=payload, headers=headers)
data = res.json()
print("Checkout URL:", data["checkout_url"])`;
    }

    if (lang === "php") {
      return `<?php
$ch = curl_init("${host}/api/v1/checkout/sessions");
$payload = json_encode([
    "amount" => 2500,
    "currency" => "KES",
    "description" => "Order #1092",
    "customer_name" => "Jane Doe",
    "customer_phone" => "0740841168",
    "customer_email" => "jane@example.com",
    "success_url" => "https://your-domain.com/checkout/success",
    "cancel_url" => "https://your-domain.com/checkout/cancel"
]);

curl_setopt($ch, CURLOPT_POSTFIELDS, $payload);
curl_setopt($ch, CURLOPT_HTTPHEADER, [
    "Content-Type: application/json",
    "Authorization: Bearer ${key}"
]);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
$response = curl_exec($ch);
curl_close($ch);

$data = json_decode($response, true);
header("Location: " . $data["checkout_url"]);
exit;`;
    }

    return "";
  };

  const fetchApps = async () => {
    try {
      const [meRes, appsRes] = await Promise.all([
        fetch("/api/auth/me"),
        fetch("/api/apps"),
      ]);

      if (meRes.ok) {
        const meData = await meRes.json();
        setUser(meData.user);
      } else {
        window.location.href = "/login";
        return;
      }

      if (appsRes.ok) {
        const appsData = await appsRes.json();
        setApps(appsData.apps || []);
      }
    } catch (err) {
      console.error("Load apps error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApps();
  }, []);

  const openCreateModal = () => {
    setEditingApp(null);
    setAppName("");
    setBrandLogoUrl("");
    setBrandColor("#0f172a");
    setPaypalClientId("");
    setPaypalClientSecret("");
    setPaypalMode("live");
    setMpesaEnabled(true);
    setMpesaShortcode("");
    setMpesaType("paybill");
    setMpesaPartyB("");
    setMpesaConsumerKey("");
    setMpesaConsumerSecret("");
    setMpesaPasskey("");
    setMpesaMode("live");
    setWebhookUrl("");
    setModalError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (app: any) => {
    setEditingApp(app);
    setAppName(app.name || "");
    setBrandLogoUrl(app.brand_logo_url || "");
    setBrandColor(app.brand_color || "#0f172a");
    setPaypalClientId(app.paypal_client_id || "");
    setPaypalClientSecret(""); // keep blank unless changing
    setPaypalMode(app.paypal_mode || "live");
    setMpesaEnabled(app.mpesa_enabled !== 0);
    setMpesaShortcode(app.mpesa_shortcode || "");
    setMpesaType(app.mpesa_type || (app.mpesa_party_b ? "till" : "paybill"));
    setMpesaPartyB(app.mpesa_party_b || "");
    setMpesaConsumerKey(app.mpesa_consumer_key || "");
    setMpesaConsumerSecret("");
    setMpesaPasskey("");
    setMpesaMode(app.mpesa_mode || "live");
    setWebhookUrl(app.webhook_url || "");
    setModalError(null);
    setIsModalOpen(true);
  };

  const handleSaveApp = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setModalError(null);

    const payload: any = {
      name: appName,
      brand_logo_url: brandLogoUrl,
      brand_color: brandColor,
      brandColor: brandColor,
      paypal_client_id: paypalClientId,
      paypal_mode: paypalMode,
      mpesa_enabled: mpesaEnabled,
      mpesa_shortcode: mpesaShortcode,
      mpesa_type: mpesaType,
      mpesa_party_b: mpesaPartyB,
      mpesa_consumer_key: mpesaConsumerKey,
      mpesa_mode: mpesaMode,
      webhook_url: webhookUrl,
    };

    if (paypalClientSecret) {
      payload.paypal_client_secret = paypalClientSecret;
    }
    if (mpesaPasskey) {
      payload.mpesa_passkey = mpesaPasskey;
    }
    if (mpesaConsumerSecret) {
      payload.mpesa_consumer_secret = mpesaConsumerSecret;
    }

    try {
      let res;
      if (editingApp) {
        res = await fetch(`/api/apps/${editingApp.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      } else {
        res = await fetch("/api/apps", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }

      const text = await res.text();
      let data: any = {};
      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        throw new Error(`Server returned an unexpected response (HTTP ${res.status}).`);
      }
      if (!res.ok) {
        throw new Error(data.error || "Failed to save application");
      }

      setIsModalOpen(false);

      const createdKey = data.app?.rawApiKey || data.rawApiKey;
      if (!editingApp && createdKey) {
        setRawKeyDisplay({ key: createdKey, appName: data.app?.name || appName });
      }

      fetchApps();
    } catch (err: any) {
      setModalError(err.message || "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  };

  const executeConfirmedAction = async () => {
    if (!confirmAction) return;
    const { type, app } = confirmAction;
    setConfirmLoading(true);
    try {
      if (type === "regenerate") {
        const res = await fetch(`/api/apps/${app.id}/regenerate-key`, { method: "POST" });
        const text = await res.text();
        let data: any = {};
        try {
          data = text ? JSON.parse(text) : {};
        } catch {
          throw new Error(`Server returned an unexpected response (HTTP ${res.status}).`);
        }
        if (!res.ok) {
          throw new Error(data.error || "Failed to regenerate API key");
        }
        setConfirmAction(null);
        setRawKeyDisplay({ key: data.rawApiKey, appName: app.name });
        fetchApps();
      } else if (type === "delete") {
        const res = await fetch(`/api/apps/${app.id}`, { method: "DELETE" });
        const text = await res.text();
        let data: any = {};
        try {
          data = text ? JSON.parse(text) : {};
        } catch {
          throw new Error(`Server returned an unexpected response (HTTP ${res.status}).`);
        }
        if (!res.ok) {
          throw new Error(data.error || "Failed to delete application");
        }
        setConfirmAction(null);
        fetchApps();
      }
    } catch (err: any) {
      setConfirmAction(null);
      setErrorModal({
        title: type === "regenerate" ? "Key Rotation Failed" : "Delete Application Failed",
        message: err.message || "Something went wrong. Please try again.",
      });
    } finally {
      setConfirmLoading(false);
    }
  };

  const handleRegenerateKey = (app: any) => {
    setConfirmAction({ type: "regenerate", app });
  };

  const handleDeleteApp = (app: any) => {
    setConfirmAction({ type: "delete", app });
  };

  const handleRegisterC2b = async (app: any) => {
    setC2bLoadingId(app.id);
    try {
      const res = await fetch(`/api/apps/${app.id}/c2b`, { method: "POST" });
      const text = await res.text();
      let data: any = {};
      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        throw new Error(`Server returned an unexpected response (HTTP ${res.status}).`);
      }
      if (!res.ok) {
        throw new Error(data.error || "Failed to register C2B URLs");
      }
      setNoticeModal({
        title: "Direct Till / Paybill (C2B) Enabled",
        message: data.message || "C2B URLs registered with Safaricom Daraja.",
        detail: data.confirmationUrl ? `Confirmation URL: ${data.confirmationUrl}` : undefined,
      });
    } catch (err: any) {
      setErrorModal({
        title: "C2B Registration Failed",
        message: err.message || "Could not register C2B URLs with Safaricom.",
      });
    } finally {
      setC2bLoadingId(null);
    }
  };

  const copyToClipboard = (text: string, type: "key" | "secret", id?: string) => {
    navigator.clipboard.writeText(text);
    if (type === "key") {
      setCopiedKey(true);
      setTimeout(() => setCopiedKey(false), 2000);
    } else if (id) {
      setCopiedSecretId(id);
      setTimeout(() => setCopiedSecretId(null), 2000);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 text-paypal-blue animate-spin" />
          <p className="text-xs font-semibold text-slate-500">Loading merchant applications...</p>
        </div>
      </div>
    );
  }

  return (
    <DashboardShell
      user={user}
      title="Apps & API Credentials"
      subtitle="Manage your merchant applications, PayPal, M-Pesa, and Gateway API Keys"
      actions={
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-1.5 sm:gap-2 rounded-xl bg-paypal-blue px-3 sm:px-4 py-1.5 sm:py-2 text-xs font-bold text-white shadow-sm hover:bg-brand-600 transition active:scale-98"
        >
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">Register New App</span>
          <span className="sm:hidden">New App</span>
        </button>
      }
    >
      <div className="space-y-6">
        {apps.length === 0 ? (
          <div className="rounded-2xl border border-slate-200/90 bg-white p-8 sm:p-12 text-center shadow-card">
            <Layers className="h-12 w-12 text-slate-300 mx-auto" />
            <h3 className="mt-4 text-base font-extrabold text-navy-950">No applications registered</h3>
            <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
              Create your first merchant application to connect your PayPal Developer and Safaricom M-Pesa credentials.
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-paypal-blue px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-brand-600 transition"
            >
              <Plus className="h-4 w-4" />
              <span>Register Application</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:gap-6">
            {apps.map((app) => (
              <div
                key={app.id}
                className="rounded-2xl border border-slate-200/90 bg-white shadow-card overflow-hidden transition hover:shadow-card-hover"
              >
                {/* App Card Header */}
                <div className="p-4 sm:p-6 border-b border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    {app.brand_logo_url ? (
                      <img
                        src={app.brand_logo_url}
                        alt={app.name}
                        className="h-11 w-11 sm:h-12 sm:w-12 rounded-xl object-contain border border-slate-200 p-0.5 bg-white shrink-0"
                      />
                    ) : (
                      <div className="h-11 w-11 sm:h-12 sm:w-12 rounded-xl bg-gradient-to-tr from-brand-600 to-paypal-blue text-white flex items-center justify-center font-black text-base shadow-sm shrink-0">
                        {app.name.substring(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-extrabold text-navy-950">{app.name}</h2>
                        <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-bold">
                          {app.id}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Created {new Date(app.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>

                  {/* Actions Toolbar */}
                  <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-start sm:justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setDevKitApp(app);
                        setDevKitLang("ai");
                        setCopiedDevKit(false);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500/10 border border-amber-300 px-3 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-500/20 transition shadow-2xs"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                      <span>Dev & AI Prompt Kit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(app)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-navy-800 hover:bg-slate-50 transition shadow-2xs"
                    >
                      <Edit className="h-3.5 w-3.5 text-slate-500" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteApp(app)}
                      className="rounded-xl border border-slate-200 p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition shadow-2xs"
                      title="Delete App"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* App Credentials Grid */}
                <div className="p-4 sm:p-6 grid grid-cols-1 md:grid-cols-3 gap-4 bg-slate-50/50">
                  {/* Gateway API Key Cardlet */}
                  <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                        <Key className="h-3.5 w-3.5 text-paypal-blue" />
                        <span>Gateway API Key</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRegenerateKey(app)}
                        className="text-[11px] font-bold text-rose-600 hover:underline flex items-center gap-1"
                      >
                        <RefreshCw className="h-3 w-3" />
                        <span>Roll</span>
                      </button>
                    </div>
                    <div className="flex items-center justify-between bg-slate-50 rounded-lg p-2.5 border border-slate-200 font-mono text-xs text-navy-900 select-all font-semibold">
                      <span>{app.api_key_prefix}****************</span>
                      <span className="text-[10px] text-emerald-600 font-sans font-bold bg-emerald-50 px-1.5 py-0.5 rounded">Active</span>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Used to create sessions via REST API & SDK.
                    </p>
                  </div>

                  {/* PayPal Integration Status */}
                  <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                        <PayPalLogo className="h-3.5 w-auto" />
                        <span>PayPal Setup</span>
                      </span>
                      <span
                        className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded ${
                          app.paypal_client_id
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {app.paypal_mode || "live"}
                      </span>
                    </div>
                    <div className="text-xs text-slate-700 space-y-1">
                      <div className="flex justify-between items-center">
                        <span className="text-slate-500">Client ID:</span>
                        <span className="font-mono text-[11px] font-semibold truncate max-w-[140px]">
                          {app.paypal_client_id || "Not configured"}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-slate-500">Secret:</span>
                        <span className="text-emerald-600 font-bold text-[11px] flex items-center gap-1">
                          <Shield className="h-3 w-3" />
                          {app.has_paypal_secret ? "AES-256 Encrypted" : "Missing"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* M-Pesa Daraja Status */}
                  <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <MpesaLogo className="h-4.5 w-auto" />
                      </span>
                      <div className="flex items-center gap-1">
                        <span className="text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-slate-100 text-slate-800">
                          {app.mpesa_type === "till" ? "Buy Goods" : "Paybill"}
                        </span>
                        <span
                          className={`text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded ${
                            app.mpesa_enabled
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {app.mpesa_enabled ? "Active" : "Off"}
                        </span>
                      </div>
                    </div>
                    <div className="text-xs text-slate-700 space-y-1">
                      <div className="flex justify-between items-center">
                        <span className="text-slate-500">{app.mpesa_type === "till" ? "Shortcode:" : "Paybill:"}</span>
                        <span className="font-mono text-[11px] font-bold">
                          {app.mpesa_shortcode || "Not set"}
                        </span>
                      </div>
                      {app.mpesa_type === "till" && (
                        <div className="flex justify-between items-center">
                          <span className="text-slate-500">Till (Party B):</span>
                          <span className="font-mono text-[11px] font-bold text-mpesa-green">
                            {app.mpesa_party_b || "Not set"}
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between items-center">
                        <span className="text-slate-500">Passkey:</span>
                        <span className="text-mpesa-green font-bold text-[11px] flex items-center gap-1">
                          <Shield className="h-3 w-3" />
                          {app.has_mpesa_passkey ? "AES-256 Encrypted" : "Missing"}
                        </span>
                      </div>
                      {app.mpesa_enabled && app.mpesa_shortcode && (
                        <div className="pt-1.5">
                          <button
                            type="button"
                            disabled={c2bLoadingId === app.id}
                            onClick={() => handleRegisterC2b(app)}
                            className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50/70 px-2.5 py-1.5 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100 transition disabled:opacity-60"
                          >
                            {c2bLoadingId === app.id ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <Globe className="h-3 w-3" />
                            )}
                            <span>Register Direct Till / Paybill (C2B)</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Webhook Configuration Strip */}
                <div className="px-4 sm:px-6 py-3.5 bg-white border-t border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between text-xs text-slate-600 gap-2.5">
                  <div className="flex items-center gap-2 overflow-hidden max-w-full">
                    <span className="font-bold text-navy-950 shrink-0">Webhook URL:</span>
                    <span className="font-mono text-slate-700 truncate">
                      {app.webhook_url || "No webhook URL configured (optional)"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                    <span className="font-bold text-navy-950">Secret:</span>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(app.webhook_secret, "secret", app.id)}
                      className="inline-flex items-center gap-1 font-mono text-paypal-blue bg-slate-50 px-2 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 font-bold"
                    >
                      {copiedSecretId === app.id ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-600" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>Copy Secret</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Raw Key Display Modal (Displayed only once upon generation!) */}
      {rawKeyDisplay && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 backdrop-blur-xs p-3 sm:p-4">
          <div className="w-full max-w-md rounded-2xl sm:rounded-3xl bg-white border border-slate-200 shadow-modal p-5 sm:p-6 text-center max-h-[92vh] overflow-y-auto">
            <div className="h-12 w-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <Key className="h-6 w-6" />
            </div>
            <h3 className="text-base sm:text-lg font-extrabold text-navy-950">New Gateway API Key Generated</h3>
            <p className="text-xs text-slate-600 mt-1">
              For security, this key is only displayed once. Please copy and store it securely in your environment variables.
            </p>

            <div className="mt-4 p-3.5 bg-slate-900 text-emerald-400 font-mono text-xs rounded-xl break-all text-left flex items-center justify-between gap-2 select-all">
              <span>{rawKeyDisplay.key}</span>
              <button
                type="button"
                onClick={() => copyToClipboard(rawKeyDisplay.key, "key")}
                className="rounded-lg bg-slate-800 p-2 text-white hover:bg-slate-700 shrink-0"
              >
                {copiedKey ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>

            <button
              type="button"
              onClick={() => setRawKeyDisplay(null)}
              className="mt-6 w-full rounded-xl bg-navy-950 py-3 text-xs font-bold text-white hover:bg-navy-800 transition active:scale-98"
            >
              I Have Saved My API Key
            </button>
          </div>
        </div>
      )}

      {/* Create / Edit App Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 backdrop-blur-xs p-2 sm:p-4">
          <div className="w-full max-w-2xl rounded-2xl sm:rounded-3xl bg-white border border-slate-200 shadow-modal flex flex-col max-h-[92vh] overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-slate-100 shrink-0">
              <h3 className="text-sm sm:text-base font-extrabold text-navy-950">
                {editingApp ? `Edit ${editingApp.name}` : "Register New Merchant Application"}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-slate-400 hover:text-navy-900 rounded-lg hover:bg-slate-100 transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-6">
              {modalError && (
                <div className="flex items-center gap-2 rounded-xl bg-rose-50 p-3 text-xs text-rose-700 border border-rose-200">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{modalError}</span>
                </div>
              )}

              <form id="app-form" onSubmit={handleSaveApp} className="space-y-6">
                {/* Basic Details */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Application Information
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                    <div>
                      <label className="block text-xs font-bold text-navy-900 mb-1">
                        App / Brand Name *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. My Online Store"
                        value={appName}
                        onChange={(e) => setAppName(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs font-semibold text-navy-900 focus:border-paypal-blue focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-navy-900 mb-1">
                        Brand Logo URL (Optional)
                      </label>
                      <input
                        type="url"
                        placeholder="https://example.com/logo.png"
                        value={brandLogoUrl}
                        onChange={(e) => setBrandLogoUrl(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs font-semibold text-navy-900 focus:border-paypal-blue focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-navy-900 mb-1">
                        Checkout Brand Accent Color
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={brandColor}
                          onChange={(e) => setBrandColor(e.target.value)}
                          className="h-9 w-9 rounded-lg border border-slate-300 p-0.5 cursor-pointer bg-white shrink-0"
                        />
                        <input
                          type="text"
                          placeholder="#0f172a"
                          value={brandColor}
                          onChange={(e) => setBrandColor(e.target.value)}
                          className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs font-mono font-semibold text-navy-900 focus:border-paypal-blue focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* PayPal Credentials */}
                <div className="space-y-3 pt-4 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-paypal-blue flex items-center gap-1.5">
                      <PayPalLogo className="h-3.5 w-auto" />
                      <span>PayPal Developer API Credentials</span>
                    </h4>
                    <div className="flex items-center gap-1.5">
                      <label className="text-xs text-slate-600 font-semibold">Mode:</label>
                      <select
                        value={paypalMode}
                        onChange={(e) => setPaypalMode(e.target.value as any)}
                        className="rounded-lg border border-slate-300 px-2 py-1 text-xs font-bold text-navy-900"
                      >
                        <option value="live">Live (Production)</option>
                        <option value="sandbox">Sandbox (Testing)</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                    <div>
                      <label className="block text-xs font-bold text-navy-900 mb-1">
                        PayPal Client ID / API Key
                      </label>
                      <input
                        type="text"
                        placeholder="Client ID (API Key) from developer.paypal.com"
                        value={paypalClientId}
                        onChange={(e) => setPaypalClientId(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs font-mono text-navy-900 focus:border-paypal-blue focus:outline-none"
                      />
                      <p className="mt-1 text-[11px] text-slate-400">Public Client ID from PayPal Developer.</p>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-navy-900 mb-1">
                        PayPal Secret (AES-256 Encrypted)
                      </label>
                      <input
                        type="password"
                        placeholder={editingApp ? "Leave blank to keep current secret" : "Secret Key from developer.paypal.com"}
                        value={paypalClientSecret}
                        onChange={(e) => setPaypalClientSecret(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs font-mono text-navy-900 focus:border-paypal-blue focus:outline-none"
                      />
                      <p className="mt-1 text-[11px] text-slate-400">Secret Key from PayPal Developer.</p>
                    </div>
                  </div>
                </div>

                {/* M-Pesa Settings */}
                <div className="space-y-3 pt-4 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <MpesaLogo className="h-5 w-auto" />
                      <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">(Daraja Setup)</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <label className="text-xs text-slate-600 font-semibold">Mode:</label>
                      <select
                        value={mpesaMode}
                        onChange={(e) => setMpesaMode(e.target.value as any)}
                        className="rounded-lg border border-slate-300 px-2 py-1 text-xs font-bold text-navy-900"
                      >
                        <option value="live">Live</option>
                        <option value="sandbox">Sandbox</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {/* Shortcode Type: Paybill vs Buy Goods (Till) */}
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                      <label className="block text-xs font-bold text-navy-900 mb-2">
                        M-Pesa Account Type
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setMpesaType("paybill")}
                          className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-bold transition-all ${
                            mpesaType === "paybill"
                              ? "bg-white text-navy-950 border border-mpesa-green shadow-xs ring-1 ring-mpesa-green"
                              : "text-slate-600 border border-slate-200 hover:bg-slate-100"
                          }`}
                        >
                          <span>Paybill</span>
                          <span className="text-[10px] font-normal text-slate-500">(Online)</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setMpesaType("till")}
                          className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-bold transition-all ${
                            mpesaType === "till"
                              ? "bg-white text-navy-950 border border-mpesa-green shadow-xs ring-1 ring-mpesa-green"
                              : "text-slate-600 border border-slate-200 hover:bg-slate-100"
                          }`}
                        >
                          <span>Buy Goods</span>
                          <span className="text-[10px] font-normal text-slate-500">(Till)</span>
                        </button>
                      </div>
                      <p className="mt-2 text-[11px] text-slate-500">
                        {mpesaType === "till"
                          ? "For Buy Goods: enter both your Daraja Store Shortcode (BusinessShortCode) and your Till Number (Party B)."
                          : "For Paybill: enter your Paybill number (used for both BusinessShortCode and Party B)."}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                      {mpesaType === "till" ? (
                        <>
                          <div>
                            <label className="block text-xs font-bold text-navy-900 mb-1">
                              Daraja Store Shortcode *
                            </label>
                            <input
                              type="text"
                              required
                              placeholder="e.g. 7128505 (BusinessShortCode)"
                              value={mpesaShortcode}
                              onChange={(e) => setMpesaShortcode(e.target.value)}
                              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs font-mono text-navy-900 focus:border-mpesa-green focus:outline-none"
                            />
                            <p className="mt-1 text-[11px] text-slate-400">Shortcode on Daraja linked to Passkey.</p>
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-navy-900 mb-1">
                              Till Number (Party B) *
                            </label>
                            <input
                              type="text"
                              required
                              placeholder="e.g. 3098707 (Receiving Till)"
                              value={mpesaPartyB}
                              onChange={(e) => setMpesaPartyB(e.target.value)}
                              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs font-mono text-navy-900 focus:border-mpesa-green focus:outline-none"
                            />
                            <p className="mt-1 text-[11px] text-slate-400">The Lipa Na M-Pesa Till number receiving funds.</p>
                          </div>
                        </>
                      ) : (
                        <div className="sm:col-span-2">
                          <label className="block text-xs font-bold text-navy-900 mb-1">
                            Paybill Number *
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="e.g. 174379"
                            value={mpesaShortcode}
                            onChange={(e) => setMpesaShortcode(e.target.value)}
                            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs font-mono text-navy-900 focus:border-mpesa-green focus:outline-none"
                          />
                          <p className="mt-1 text-[11px] text-slate-400">Your Safaricom Paybill Business Shortcode.</p>
                        </div>
                      )}
                      <div>
                        <label className="block text-xs font-bold text-navy-900 mb-1">
                          Daraja Passkey (Encrypted)
                        </label>
                        <input
                          type="password"
                          placeholder={editingApp ? "Leave blank to keep existing" : "Online Passkey"}
                          value={mpesaPasskey}
                          onChange={(e) => setMpesaPasskey(e.target.value)}
                          className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs font-mono text-navy-900 focus:border-mpesa-green focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-navy-900 mb-1">
                          Consumer Key
                        </label>
                        <input
                          type="text"
                          placeholder="Daraja App Consumer Key"
                          value={mpesaConsumerKey}
                          onChange={(e) => setMpesaConsumerKey(e.target.value)}
                          className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs font-mono text-navy-900 focus:border-mpesa-green focus:outline-none"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-bold text-navy-900 mb-1">
                          Consumer Secret (Encrypted)
                        </label>
                        <input
                          type="password"
                          placeholder={editingApp ? "Leave blank to keep existing" : "Consumer Secret"}
                          value={mpesaConsumerSecret}
                          onChange={(e) => setMpesaConsumerSecret(e.target.value)}
                          className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs font-mono text-navy-900 focus:border-mpesa-green focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Webhook URL */}
                <div className="space-y-3 pt-4 border-t border-slate-100">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Signed Webhook Configuration
                  </h4>
                  <div>
                    <label className="block text-xs font-bold text-navy-900 mb-1">
                      Your Backend Webhook URL
                    </label>
                    <input
                      type="url"
                      placeholder="https://your-api.com/webhooks/whizpoint"
                      value={webhookUrl}
                      onChange={(e) => setWebhookUrl(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs font-mono text-navy-900 focus:border-paypal-blue focus:outline-none"
                    />
                    <p className="mt-1 text-[11px] text-slate-500">
                      We will send HMAC-SHA256 signed event payloads here on completed or failed transactions.
                    </p>
                  </div>
                </div>
              </form>
            </div>

            {/* Modal Footer */}
            <div className="px-5 sm:px-6 py-4 border-t border-slate-100 bg-slate-50/70 flex items-center justify-end gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-navy-700 hover:bg-slate-50 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="app-form"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-xl bg-paypal-blue px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-brand-600 transition disabled:opacity-60 active:scale-98"
              >
                {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>{editingApp ? "Save Changes" : "Register App"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Developer & AI Hand-off Kit Modal */}
      {devKitApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 backdrop-blur-xs p-2 sm:p-4">
          <div className="w-full max-w-3xl rounded-2xl sm:rounded-3xl bg-white border border-slate-200 shadow-modal flex flex-col max-h-[92vh] overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-slate-100 shrink-0">
              <div className="flex items-center gap-2.5 sm:gap-3">
                <div className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl bg-amber-500 text-white flex items-center justify-center font-bold text-base sm:text-lg shadow-sm shrink-0">
                  ⚡
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-extrabold text-navy-950">
                    Developer & AI Hand-off Kit &bull; {devKitApp.name}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Hand to your developer or paste into ChatGPT, Claude, or Cursor
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDevKitApp(null)}
                className="p-1 text-slate-400 hover:text-navy-900 rounded-lg hover:bg-slate-100 transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4">
              {/* Language Tabs (Horizontal Scrollable on Mobile) */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl text-xs font-bold overflow-x-auto scrollbar-none pb-1 sm:pb-1">
                  <button
                    type="button"
                    onClick={() => {
                      setDevKitLang("ai");
                      setCopiedDevKit(false);
                    }}
                    className={`px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
                      devKitLang === "ai"
                        ? "bg-amber-500 text-white shadow-2xs"
                        : "text-slate-600 hover:text-navy-950"
                    }`}
                  >
                    ⚡ AI Prompt
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDevKitLang("curl");
                      setCopiedDevKit(false);
                    }}
                    className={`px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
                      devKitLang === "curl"
                        ? "bg-white text-navy-950 shadow-2xs"
                        : "text-slate-600 hover:text-navy-950"
                    }`}
                  >
                    cURL
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDevKitLang("node");
                      setCopiedDevKit(false);
                    }}
                    className={`px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
                      devKitLang === "node"
                        ? "bg-white text-navy-950 shadow-2xs"
                        : "text-slate-600 hover:text-navy-950"
                    }`}
                  >
                    Node.js
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDevKitLang("python");
                      setCopiedDevKit(false);
                    }}
                    className={`px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
                      devKitLang === "python"
                        ? "bg-white text-navy-950 shadow-2xs"
                        : "text-slate-600 hover:text-navy-950"
                    }`}
                  >
                    Python
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDevKitLang("php");
                      setCopiedDevKit(false);
                    }}
                    className={`px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
                      devKitLang === "php"
                        ? "bg-white text-navy-950 shadow-2xs"
                        : "text-slate-600 hover:text-navy-950"
                    }`}
                  >
                    PHP
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const snippet = getDevKitSnippet(devKitApp, devKitLang);
                    navigator.clipboard.writeText(snippet);
                    setCopiedDevKit(true);
                    setTimeout(() => setCopiedDevKit(false), 2000);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-navy-950 px-4 py-2 text-xs font-bold text-white shadow-2xs hover:bg-navy-800 transition active:scale-98 shrink-0"
                >
                  {copiedDevKit ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedDevKit ? "Copied!" : "Copy Snippet"}</span>
                </button>
              </div>

              {/* Code Box */}
              <div className="relative">
                <pre className="rounded-2xl border border-slate-800 bg-slate-900 p-3.5 sm:p-4 font-mono text-xs text-slate-200 max-h-72 overflow-x-auto overflow-y-auto leading-relaxed select-all">
                  <code>{getDevKitSnippet(devKitApp, devKitLang)}</code>
                </pre>
              </div>

              {/* Tracking Spec Reminder */}
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 sm:p-4 text-xs text-emerald-950 space-y-1">
                <div className="font-extrabold flex items-center gap-1.5 text-emerald-900">
                  <span>🎯 Automatic Return URL Tracking</span>
                </div>
                <p className="text-[11px] text-emerald-800 leading-relaxed">
                  When a customer pays via M-Pesa or PayPal, they are redirected to your <code>success_url</code> with all parameters attached: <code>?session_id=...&amp;status=completed&amp;amount=...&amp;currency=...&amp;customer_name=...&amp;customer_phone=...&amp;tell=...&amp;payment_method=...&amp;reference=...&amp;date=...</code>.
                </p>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-5 sm:px-6 py-3.5 border-t border-slate-100 bg-slate-50/70 flex items-center justify-end shrink-0">
              <button
                type="button"
                onClick={() => setDevKitApp(null)}
                className="rounded-xl bg-navy-950 px-5 py-2 text-xs font-bold text-white hover:bg-navy-800 transition"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 backdrop-blur-xs p-3 sm:p-4">
          <div className="w-full max-w-md rounded-2xl sm:rounded-3xl bg-white border border-slate-200 shadow-modal p-5 sm:p-6">
            <div className="flex items-start gap-3.5">
              <div className="h-10 w-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                {confirmAction.type === "regenerate" ? (
                  <RefreshCw className="h-5 w-5" />
                ) : (
                  <Trash2 className="h-5 w-5" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-base font-extrabold text-navy-950">
                  {confirmAction.type === "regenerate"
                    ? "Rotate Gateway API Key?"
                    : "Delete Application?"}
                </h3>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                  {confirmAction.type === "regenerate"
                    ? `Are you sure you want to regenerate the API key for "${confirmAction.app.name}"? Your previous key will stop working immediately.`
                    : `Are you sure you want to delete "${confirmAction.app.name}"? This action cannot be undone and any integrations using this app will stop working.`}
                </p>
              </div>
            </div>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={confirmLoading}
                onClick={() => setConfirmAction(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-navy-700 hover:bg-slate-50 transition disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={confirmLoading}
                onClick={executeConfirmedAction}
                className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-rose-700 transition disabled:opacity-60"
              >
                {confirmLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>
                  {confirmAction.type === "regenerate" ? "Rotate Key" : "Delete App"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Error Modal */}
      {errorModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 backdrop-blur-xs p-3 sm:p-4">
          <div className="w-full max-w-md rounded-2xl sm:rounded-3xl bg-white border border-slate-200 shadow-modal p-5 sm:p-6">
            <div className="flex items-start gap-3.5">
              <div className="h-10 w-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <AlertCircle className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-base font-extrabold text-navy-950">{errorModal.title}</h3>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed break-words">
                  {errorModal.message}
                </p>
              </div>
            </div>
            <div className="mt-6 flex items-center justify-end">
              <button
                type="button"
                onClick={() => setErrorModal(null)}
                className="rounded-xl bg-navy-950 px-5 py-2 text-xs font-bold text-white hover:bg-navy-800 transition"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Success / Notice Modal */}
      {noticeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 backdrop-blur-xs p-3 sm:p-4">
          <div className="w-full max-w-md rounded-2xl sm:rounded-3xl bg-white border border-slate-200 shadow-modal p-5 sm:p-6">
            <div className="flex items-start gap-3.5">
              <div className="h-10 w-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                <Check className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-base font-extrabold text-navy-950">{noticeModal.title}</h3>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed break-words">
                  {noticeModal.message}
                </p>
                {noticeModal.detail && (
                  <p className="mt-2 rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-2 font-mono text-[11px] text-slate-700 break-all">
                    {noticeModal.detail}
                  </p>
                )}
              </div>
            </div>
            <div className="mt-6 flex items-center justify-end">
              <button
                type="button"
                onClick={() => setNoticeModal(null)}
                className="rounded-xl bg-navy-950 px-5 py-2 text-xs font-bold text-white hover:bg-navy-800 transition"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
