import { NextResponse } from "next/server";
import { databaseStatus } from "@/lib/server/db";

export const dynamic = "force-dynamic";

/** Liveness check. `?db=1` also checks the database (reports only an error code). */
export async function GET(req: Request) {
  const db = new URL(req.url).searchParams.get("db") === "1" ? await databaseStatus() : undefined;
  return NextResponse.json(
    {
      status: db && !db.ok ? "degraded" : "ok",
      service: "picode-website",
      timestamp: new Date().toISOString(),
      uptime: Math.round(process.uptime()),
      ...(db ? { database: db } : {}),
    },
    { status: db && !db.ok ? 503 : 200, headers: { "Cache-Control": "no-store" } },
  );
}
