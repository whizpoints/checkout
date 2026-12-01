import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb, ensureMigrations } from "@/lib/db";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await ensureMigrations();
    const db = getDb();

    const result = await db.execute({
      sql: `
        SELECT w.id, w.session_id, w.target_url, w.status_code, 
               w.response_body, w.attempt_count, w.created_at,
               a.name as app_name
        FROM webhook_logs w
        JOIN apps a ON w.app_id = a.id
        WHERE a.user_id = ?
        ORDER BY w.created_at DESC
        LIMIT 50
      `,
      args: [user.userId],
    });

    return NextResponse.json({ webhookLogs: result.rows });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
