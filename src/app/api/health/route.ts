import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import { getDatabaseHealthDiagnostics } from "@/lib/db";
import { generateRequestId } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET() {
  const requestId = generateRequestId();
  try {
    const adminAuthed = await isAdminAuthenticated();
    const diag = await getDatabaseHealthDiagnostics(adminAuthed);

    const payload: Record<string, unknown> = {
      status: diag.connected ? "ok" : "degraded",
      database: diag.connected ? "connected" : "fallback",
      engine: "Neon Serverless PostgreSQL",
      schemaVersion: "2.0-relational-13t",
      tableCount: diag.tableCount,
      latencyMs: diag.latencyMs,
      timestamp: new Date().toISOString(),
      requestId,
    };

    if (adminAuthed) {
      payload.tables = diag.tables;
      payload.totalRevenueInr = diag.totalRevenueInr;
      payload.recentAuditLogs = diag.recentAuditLogs;
    }

    return NextResponse.json(payload, {
      status: diag.connected ? 200 : 503,
      headers: {
        "Cache-Control": "no-store, max-age=0",
        "X-Request-Id": requestId,
      },
    });
  } catch (err) {
    console.error("Health check error:", err);
    return NextResponse.json(
      {
        status: "error",
        database: "unreachable",
        timestamp: new Date().toISOString(),
        requestId,
      },
      {
        status: 503,
        headers: {
          "Cache-Control": "no-store, max-age=0",
          "X-Request-Id": requestId,
        },
      }
    );
  }
}
