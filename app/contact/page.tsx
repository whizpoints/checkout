"use client";

import { useState } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import {
  Phone,
  MessageCircle,
  Globe,
  Shield,
  Mail,
  Send,
  CheckCircle2,
  MapPin,
  Clock,
} from "lucide-react";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-white text-navy-900 selection:bg-brand-100 flex flex-col justify-between">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 flex-1">
        <div className="max-w-2xl mx-auto text-center space-y-3 mb-12">
          <span className="text-xs font-bold uppercase tracking-wider text-paypal-blue">
            Direct Merchant Support
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-navy-900 tracking-tight">
            Connect with Whizpoint Engineering
          </h1>
          <p className="text-sm text-navy-600">
            Have questions about M-Pesa STK push integration, PayPal compliance, or high-volume custom rates? We are here to help.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Direct Support Cards */}
          <div className="lg:col-span-5 space-y-4">
            {/* Phone & WhatsApp Card */}
            <div className="rounded-2xl border border-slate-200 bg-surface p-6 space-y-4 shadow-sm">
              <h2 className="text-xs font-bold uppercase tracking-wider text-navy-500">
                Direct Channels
              </h2>

              <div className="space-y-4">
                <a
                  href="tel:+254740841168"
                  className="flex items-center gap-4 p-3.5 bg-white rounded-xl border border-slate-200 hover:border-paypal-blue transition group"
                >
                  <div className="h-10 w-10 rounded-xl bg-blue-50 text-paypal-blue flex items-center justify-center shrink-0 group-hover:bg-paypal-blue group-hover:text-white transition">
                    <Phone className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-navy-900">Telephone Line</div>
                    <div className="text-sm font-extrabold text-paypal-blue">0740841168</div>
                    <div className="text-[10px] text-navy-500">Mon-Sat, 8am - 8pm EAT</div>
                  </div>
                </a>

                <a
                  href="https://wa.me/254740841168"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-4 p-3.5 bg-white rounded-xl border border-slate-200 hover:border-mpesa-green transition group"
                >
                  <div className="h-10 w-10 rounded-xl bg-emerald-50 text-mpesa-green flex items-center justify-center shrink-0 group-hover:bg-mpesa-green group-hover:text-white transition">
                    <MessageCircle className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-navy-900">WhatsApp Engineering</div>
                    <div className="text-sm font-extrabold text-mpesa-green">+254 740 841 168</div>
                    <div className="text-[10px] text-navy-500">Fast 15-minute response</div>
                  </div>
                </a>
              </div>
            </div>

            {/* Platform Endpoints Card */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3 shadow-sm text-xs">
              <h2 className="font-bold uppercase tracking-wider text-navy-500 text-[11px]">
                Platform Architecture
              </h2>
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                <span className="text-navy-600 font-medium flex items-center gap-2">
                  <Globe className="h-4 w-4 text-navy-400" /> Web Console
                </span>
                <span className="font-mono font-bold text-navy-900">checkout.whizpoint.app</span>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                <span className="text-navy-600 font-medium flex items-center gap-2">
                  <Shield className="h-4 w-4 text-navy-400" /> Gateway API
                </span>
                <span className="font-mono font-bold text-navy-900">checkout.whizpoint.app</span>
              </div>
            </div>
          </div>

          {/* Contact Form */}
          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-card">
              <h2 className="text-base font-bold text-navy-900 mb-2">Send an inquiry</h2>
              <p className="text-xs text-navy-500 mb-6">
                Fill in your details and an engineer from Whizpoint Solutions will get back to you immediately.
              </p>

              {submitted ? (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-center space-y-2">
                  <CheckCircle2 className="h-10 w-10 text-emerald-600 mx-auto" />
                  <h3 className="text-base font-bold text-navy-900">Inquiry Received</h3>
                  <p className="text-xs text-navy-600">
                    Thank you, {name}! Our team has received your message and will respond to{" "}
                    <strong>{email}</strong> shortly.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-navy-700 mb-1">Your Name</label>
                    <input
                      type="text"
                      required
                      placeholder="Alex Kimani"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-medium text-navy-900 focus:border-paypal-blue focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-navy-700 mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="alex@company.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-medium text-navy-900 focus:border-paypal-blue focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-navy-700 mb-1">Message</label>
                    <textarea
                      rows={4}
                      required
                      placeholder="Describe your use case or integration questions..."
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-medium text-navy-900 focus:border-paypal-blue focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-paypal-blue px-4 py-3 text-xs font-bold text-white shadow-sm hover:bg-brand-600 transition"
                  >
                    <span>Send Message</span>
                    <Send className="h-3.5 w-3.5" />
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
