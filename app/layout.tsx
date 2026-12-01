import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Whizpoint Checkout | Multi-Tenant PayPal & M-Pesa Payment Gateway",
  description:
    "Production-ready hosted checkout and payment gateway platform by Whizpoint Solutions. Integrate PayPal and M-Pesa Express in minutes with zero PCI burden, AES-256 encrypted credentials, and signed webhooks.",
  icons: {
    icon: "/favicon.ico",
    shortcut: "/favicon.ico",
    apple: "/logo.png",
  },
  keywords: [
    "Whizpoint Checkout",
    "PayPal Hosted Checkout",
    "M-Pesa STK Push Gateway",
    "Multi-tenant Payment Gateway",
    "Kenyan Payment Gateway",
    "Safaricom Daraja API",
    "African Fintech",
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="scroll-smooth">
      <head>
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="apple-touch-icon" href="/logo.png" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-white text-navy-900 font-sans antialiased selection:bg-brand-100 selection:text-brand-700">
        {children}
      </body>
    </html>
  );
}
