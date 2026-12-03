"use client";

import { useEffect, useState } from "react";
import DashboardShell from "@/components/DashboardShell";
import {
  Link2,
  Plus,
  Copy,
  Check,
  QrCode,
  ExternalLink,
  Trash2,
  Loader2,
  AlertCircle,
  Share2,
  CheckCircle2,
  Smartphone,
  CreditCard,
  DollarSign,
  Download,
  X,
} from "lucide-react";
import { MpesaLogo, PayPalLogo } from "@/components/Logos";

export default function PaymentLinksDashboardPage() {
  const [user, setUser] = useState<any>(null);
  const [apps, setApps] = useState<any[]>([]);
  const [links, setLinks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Create Modal
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Form inputs
  const [selectedAppId, setSelectedAppId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("KES");
  const [redirectUrl, setRedirectUrl] = useState("");

  // QR Modal
  const [qrModalLink, setQrModalLink] = useState<any | null>(null);

  // Delete Confirm & Error Modals
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Copied feedback
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
      try {
        const [meRes, appsRes, linksRes] = await Promise.all([
          fetch("/api/auth/me"),
          fetch("/api/apps"),
          fetch("/api/payment-links"),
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
          const appList = appsData.apps || [];
          setApps(appList);
          if (appList.length > 0) {
            setSelectedAppId(appList[0].id);
          }
        }

        if (linksRes.ok) {
          const linksData = await linksRes.json();
          setLinks(linksData.paymentLinks || []);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  const handleCreateLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAppId || !title.trim() || !amount || Number(amount) <= 0) {
      setCreateError("Please select an application and enter a title and positive amount.");
      return;
    }

    setSubmitting(true);
    setCreateError(null);

    try {
      const res = await fetch("/api/payment-links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          appId: selectedAppId,
          title: title.trim(),
          description: description.trim() || undefined,
          amount: Number(amount),
          currency,
          redirectUrl: redirectUrl.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to create payment link.");
      }

      // Reload links
      const reload = await fetch("/api/payment-links");
      if (reload.ok) {
        const rData = await reload.json();
        setLinks(rData.paymentLinks || []);
      }

      // Reset form and close
      setTitle("");
      setDescription("");
      setAmount("");
      setRedirectUrl("");
      setCreateModalOpen(false);
    } catch (err: any) {
      setCreateError(err.message || "An unexpected error occurred.");
    } finally {
      setSubmitting(false);
    }
  };

  const executeDeleteLink = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      const res = await fetch(`/api/payment-links/${deleteTarget.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const text = await res.text();
        let data: any = {};
        try {
          data = text ? JSON.parse(text) : {};
        } catch {}
        throw new Error(data.error || "Could not delete payment link.");
      }
      setLinks((prev) => prev.filter((l) => l.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err: any) {
      setDeleteError(err.message || "Could not delete payment link.");
    } finally {
      setDeleting(false);
    }
  };

  const copyLink = (linkId: string) => {
    const origin = typeof window !== "undefined" ? window.location.origin : "https://checkout.whizpoint.app";
    const fullUrl = `${origin}/l/${linkId}`;
    navigator.clipboard.writeText(fullUrl);
    setCopiedId(linkId);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const getFullUrl = (linkId: string) => {
    const origin = typeof window !== "undefined" ? window.location.origin : "https://checkout.whizpoint.app";
    return `${origin}/l/${linkId}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-7 w-7 text-slate-800 animate-spin" />
          <p className="text-xs font-semibold text-slate-500">Loading payment links...</p>
        </div>
      </div>
    );
  }

  return (
    <DashboardShell
      user={user}
      title="Payment Links & QR"
      subtitle="Generate shareable payment links and printable counter QR codes for instant checkout"
      actions={
        <button
          type="button"
          onClick={() => setCreateModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white shadow-2xs hover:bg-slate-800 transition"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Create Payment Link</span>
        </button>
      }
    >
      <div className="space-y-6">
        {/* Info Highlights */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs space-y-1">
            <span className="text-[10px] uppercase font-bold text-slate-400">Total Links</span>
            <p className="text-2xl font-black text-slate-900">{links.length}</p>
            <p className="text-[11px] text-slate-500 font-medium">Ready for immediate sharing</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs space-y-1">
            <span className="text-[10px] uppercase font-bold text-slate-400">Accepted Rails</span>
            <p className="text-2xl font-black text-emerald-700">M-Pesa & Cards</p>
            <p className="text-[11px] text-slate-500 font-medium">Auto STK push & PayPal integration</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs space-y-1">
            <span className="text-[10px] uppercase font-bold text-slate-400">Distribution</span>
            <p className="text-2xl font-black text-slate-900">Link & QR</p>
            <p className="text-[11px] text-slate-500 font-medium">WhatsApp, Invoices, Counter flyers</p>
          </div>
        </div>

        {/* Links List */}
        {links.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center space-y-3">
            <div className="h-12 w-12 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
              <Link2 className="h-6 w-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">No payment links created yet</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Create your first link to collect one-time payments for products, services, or invoices without writing any code.
            </p>
            <button
              type="button"
              onClick={() => setCreateModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-2xs hover:bg-slate-800 transition"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Create Link Now</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {links.map((item) => {
              const fullUrl = getFullUrl(item.id);
              const waText = encodeURIComponent(
                `Payment link for ${item.title}: ${item.currency} ${item.amount}\n${fullUrl}`
              );

              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs flex flex-col justify-between space-y-4 hover:border-slate-300 transition"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2">
                        {item.brand_logo_url ? (
                          <img
                            src={item.brand_logo_url}
                            alt={item.app_name}
                            className="h-6 w-6 rounded object-contain border border-slate-200 bg-white p-0.5 shrink-0"
                          />
                        ) : (
                          <div className="h-6 w-6 rounded bg-slate-900 text-white flex items-center justify-center font-bold text-[10px]">
                            {item.app_name?.substring(0, 2).toUpperCase() || "WP"}
                          </div>
                        )}
                        <span className="text-xs font-bold text-slate-600 truncate">{item.app_name}</span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                          Active
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setDeleteError(null);
                            setDeleteTarget(item);
                          }}
                          className="text-slate-400 hover:text-rose-600 p-1 rounded hover:bg-rose-50 transition"
                          title="Delete link"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div>
                      <h4 className="text-base font-bold text-slate-900">{item.title}</h4>
                      {item.description && (
                        <p className="text-xs text-slate-500 line-clamp-1">{item.description}</p>
                      )}
                    </div>

                    <div className="text-xl font-black text-slate-950">
                      {item.currency} {Number(item.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </div>
                  </div>

                  {/* Share Tools */}
                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs font-mono text-slate-600">
                      <span className="truncate flex-1">{fullUrl}</span>
                      <button
                        type="button"
                        onClick={() => copyLink(item.id)}
                        className="px-2.5 py-1 text-[11px] font-sans font-bold bg-white border border-slate-300 rounded text-slate-700 hover:bg-slate-100 transition shrink-0"
                      >
                        {copiedId === item.id ? "Copied" : "Copy"}
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <a
                        href={`https://wa.me/?text=${waText}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition"
                      >
                        <Share2 className="h-3 w-3" />
                        <span>WhatsApp</span>
                      </a>

                      <button
                        type="button"
                        onClick={() => setQrModalLink(item)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition"
                      >
                        <QrCode className="h-3 w-3" />
                        <span>QR Code</span>
                      </button>

                      <a
                        href={`/l/${item.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 text-slate-500 hover:text-slate-900 border border-slate-200 bg-white rounded-lg hover:bg-slate-50 transition"
                        title="Open preview"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* CREATE PAYMENT LINK MODAL */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-xs p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full shadow-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Create Payment Link</h3>
                <p className="text-[11px] text-slate-500">Generate a shareable checkout URL and QR code</p>
              </div>
              <button
                type="button"
                onClick={() => setCreateModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-md"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateLink} className="p-5 space-y-3.5">
              {createError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700 flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{createError}</span>
                </div>
              )}

              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-700">Application Account</label>
                <select
                  value={selectedAppId}
                  onChange={(e) => setSelectedAppId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:border-slate-900"
                >
                  {apps.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-700">Item Title / Invoice Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. VIP Event Ticket or Invoice #1024"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-700">Description (optional)</label>
                <textarea
                  rows={2}
                  placeholder="Brief summary displayed on checkout"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2 space-y-1">
                  <label className="block text-xs font-bold text-slate-700">Amount *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    required
                    placeholder="100.00"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700">Currency</label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:border-slate-900"
                  >
                    <option value="KES">KES</option>
                    <option value="USD">USD</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-700">Custom Redirect URL (optional)</label>
                <input
                  type="url"
                  placeholder="https://yoursite.com/thank-you"
                  value={redirectUrl}
                  onChange={(e) => setRedirectUrl(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setCreateModalOpen(false)}
                  className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 text-white rounded-lg text-xs font-semibold hover:bg-slate-800 transition disabled:opacity-60"
                >
                  {submitting && <Loader2 className="h-3 w-3 animate-spin" />}
                  <span>Generate Link</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* QR CODE MODAL */}
      {qrModalLink && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-xs p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-sm w-full shadow-lg p-6 text-center space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900">Printable QR Code</span>
              <button
                type="button"
                onClick={() => setQrModalLink(null)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-md"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl inline-block mx-auto">
              {/* High-res QR code image generated via standard clean QR service */}
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(
                  getFullUrl(qrModalLink.id)
                )}`}
                alt={qrModalLink.title}
                className="h-48 w-48 mx-auto"
              />
            </div>

            <div className="space-y-1">
              <h4 className="text-sm font-bold text-slate-900">{qrModalLink.title}</h4>
              <p className="text-xs font-black text-slate-950">
                {qrModalLink.currency} {Number(qrModalLink.amount).toFixed(2)}
              </p>
              <p className="text-[11px] text-slate-500">
                Customers can scan with any phone camera to pay via M-Pesa or Card
              </p>
            </div>

            <div className="pt-2 flex items-center gap-2">
              <a
                href={`https://api.qrserver.com/v1/create-qr-code/?size=500x500&data=${encodeURIComponent(
                  getFullUrl(qrModalLink.id)
                )}`}
                download={`${qrModalLink.id}-qr.png`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Save QR Code</span>
              </a>
              <button
                type="button"
                onClick={() => setQrModalLink(null)}
                className="py-2 px-3 text-xs font-bold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Payment Link Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-3 sm:p-4">
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl p-5 sm:p-6">
            <div className="flex items-start gap-3.5">
              <div className="h-10 w-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <Trash2 className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-base font-extrabold text-slate-950">
                  Delete Payment Link?
                </h3>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                  Are you sure you want to delete &ldquo;{deleteTarget.title}&rdquo;? Customers will no longer be able to open this link.
                </p>
                {deleteError && (
                  <p className="mt-2 rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
                    {deleteError}
                  </p>
                )}
              </div>
            </div>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={executeDeleteLink}
                className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-rose-700 transition disabled:opacity-60"
              >
                {deleting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Delete Link</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
