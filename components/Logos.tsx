import React from "react";

export function WhizpointLogo({
  className = "h-8 w-auto",
  showText = true,
  size = 36,
}: {
  className?: string;
  showText?: boolean;
  size?: number;
}) {
  return (
    <div className={`flex items-center gap-3 select-none ${className}`}>
      <div className="relative flex items-center justify-center rounded-xl bg-white p-1 ring-1 ring-slate-200/80 shadow-sm hover:shadow transition">
        <img
          src="/logo.png"
          alt="Whizpoint Logo"
          width={size}
          height={size}
          className="rounded-lg object-contain"
        />
      </div>
      {showText && (
        <div className="flex flex-col leading-tight">
          <div className="flex items-center gap-1">
            <span className="text-base font-black tracking-tight text-navy-900">
              Whizpoint
            </span>
            <span className="h-1.5 w-1.5 rounded-full bg-paypal-blue"></span>
          </div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
            Checkout
          </span>
        </div>
      )}
    </div>
  );
}

export function PayPalLogo({ className = "h-6 w-auto" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 28" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M12.5 4.5H6.2C5.6 4.5 5.1 4.9 5 5.5L2.1 23.5C2 23.9 2.4 24.3 2.8 24.3H6.1C6.7 24.3 7.2 23.9 7.3 23.3L8.5 15.5C8.6 14.9 9.1 14.5 9.7 14.5H12.4C16.8 14.5 19.8 12.3 20.4 7.9C20.7 5.7 19.8 4.5 17.5 4.5H12.5Z"
        fill="#003087"
      />
      <path
        d="M23.5 10.5C22.9 14.9 19.9 17.1 15.5 17.1H12.8C12.2 17.1 11.7 17.5 11.6 18.1L10.5 25.3C10.4 25.7 10.8 26.1 11.2 26.1H14.5C15.1 26.1 15.6 25.7 15.7 25.1L16.6 19.5C16.7 18.9 17.2 18.5 17.8 18.5H18.9C22.8 18.5 25.4 16.5 26 12.7C26.3 11 25.7 9.8 24.6 9.2C24.1 9.6 23.7 10 23.5 10.5Z"
        fill="#0079C1"
      />
      <text x="32" y="19" fontFamily="system-ui, sans-serif" fontWeight="800" fontSize="16" fill="#003087">
        Pay
      </text>
      <text x="64" y="19" fontFamily="system-ui, sans-serif" fontWeight="800" fontSize="16" fill="#0079C1">
        Pal
      </text>
    </svg>
  );
}

/**
 * Official M-PESA Logo with phone & ribbon graphic.
 * Self-defined: contains the full M-PESA brandmark internally, no separate text needed.
 */
export function MpesaLogo({ className = "h-7 w-auto" }: { className?: string }) {
  return (
    <img
      src="/mpesa.png"
      alt="M-PESA"
      className={`object-contain inline-block select-none ${className}`}
    />
  );
}

export function TrustBadges() {
  return (
    <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-slate-700">
      <div className="flex items-center gap-1.5 rounded-full bg-slate-50 border border-slate-200/80 px-3.5 py-1.5 shadow-2xs hover:bg-white transition">
        <svg className="h-3.5 w-3.5 text-emerald-600 shrink-0" fill="currentColor" viewBox="0 0 20 20">
          <path
            fillRule="evenodd"
            d="M10 1.944A11.954 11.954 0 012.166 5C2.056 5.649 2 6.319 2 7c0 5.225 3.34 9.67 8 11.317C14.66 16.67 18 12.225 18 7c0-.682-.057-1.35-.166-2.001A11.954 11.954 0 0110 1.944zM11 14a1 1 0 11-2 0 1 1 0 012 0zm0-7a1 1 0 10-2 0v3a1 1 0 102 0V7z"
            clipRule="evenodd"
          />
        </svg>
        <span>AES-256-GCM Vault</span>
      </div>
      <div className="flex items-center gap-1.5 rounded-full bg-slate-50 border border-slate-200/80 px-3.5 py-1.5 shadow-2xs hover:bg-white transition">
        <svg className="h-3.5 w-3.5 text-paypal-blue shrink-0" fill="currentColor" viewBox="0 0 20 20">
          <path
            fillRule="evenodd"
            d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35-.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
            clipRule="evenodd"
          />
        </svg>
        <span>Zero PCI Scope</span>
      </div>
      <div className="flex items-center gap-1.5 rounded-full bg-slate-50 border border-slate-200/80 px-3.5 py-1.5 shadow-2xs hover:bg-white transition">
        <MpesaLogo className="h-4 w-auto" />
        <span className="text-slate-400">&bull;</span>
        <PayPalLogo className="h-3 w-auto" />
      </div>
    </div>
  );
}
