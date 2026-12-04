import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/** GET /api/health — health check endpoint for Docker/Caddy. */
export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "noctra",
    timestamp: new Date().toISOString(),
  });
}
