import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb, ensureMigrations } from "@/lib/db";
import { generateWebhookSignature } from "@/lib/crypto";
import crypto from "crypto";

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { appId, event = "checkout.session.completed", customUrl } = body;

    if (!appId) {
      return NextResponse.json({ error: "Application is required" }, { status: 400 });
    }

    await ensureMigrations();
    const db = getDb();

    // Verify app ownership
    const appRes = await db.execute({
      sql: "SELECT id, name, webhook_url, webhook_secret FROM apps WHERE id = ? AND user_id = ?",
      args: [appId, user.userId],
    });

    if (appRes.rows.length === 0) {
      return NextResponse.json({ error: "App not found" }, { status: 404 });
    }

    const app = appRes.rows[0];
    const targetUrl = customUrl ? customUrl.trim() : (app.webhook_url as string | null);

    if (!targetUrl || !targetUrl.startsWith("http")) {
      return NextResponse.json(
        {
          error:
            "No valid HTTP/HTTPS webhook URL specified. Please provide a test URL or configure your app webhook endpoint in Apps & Credentials.",
        },
        { status: 400 }
      );
    }

    const testSessionId = "sess_test_" + crypto.randomBytes(6).toString("hex");
    const testReference = "REF_" + Math.floor(100000 + Math.random() * 900000);

    const payload = {
      event: event as string,
      timestamp: new Date().toISOString(),
      data: {
        sessionId: testSessionId,
        amount: 1500.0,
        currency: "KES",
        status: event === "checkout.session.completed" ? "COMPLETED" : "FAILED",
        paymentMethod: "mpesa",
        referenceNumber: testReference,
        customer: {
          name: "Test Customer",
          email: "customer@example.com",
          phone: "0740841168",
        },
        customerName: "Test Customer",
        customerEmail: "customer@example.com",
        customerPhone: "0740841168",
        description: "Test Simulation Transaction",
        metadata: {
          is_test: true,
          order_id: "ORD-TEST-99",
        },
        date: new Date().toISOString(),
      },
    };

    const jsonString = JSON.stringify(payload);
    const signature = generateWebhookSignature(jsonString, app.webhook_secret as string);
    const logId = "log_sim_" + crypto.randomBytes(8).toString("hex");

    const startTime = Date.now();
    let statusCode = 0;
    let responseBody = "";

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);

      const res = await fetch(targetUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Whizpoint-Signature": signature,
          "User-Agent": "Whizpoint-Webhook-Simulator/1.0",
        },
        body: jsonString,
        signal: controller.signal,
      });

      clearTimeout(timeout);
      statusCode = res.status;
      responseBody = await res.text();
    } catch (err: any) {
      statusCode = 0;
      responseBody = `Connection failed: ${err.message}`;
    }

    const responseTimeMs = Date.now() - startTime;

    // Log the test simulation
    await db.execute({
      sql: `INSERT INTO webhook_logs (id, session_id, app_id, target_url, status_code, response_body)
            VALUES (?, ?, ?, ?, ?, ?)`,
      args: [logId, testSessionId, app.id, targetUrl, statusCode, responseBody.substring(0, 500)],
    });

    return NextResponse.json({
      success: statusCode >= 200 && statusCode < 300,
      statusCode,
      responseTimeMs,
      responseBody: responseBody.substring(0, 500),
      targetUrl,
      signature,
      payload,
    });
  } catch (error: any) {
    console.error("Webhook test error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
