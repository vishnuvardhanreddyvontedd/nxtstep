import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "nxtstep-web",
    timestamp: new Date().toISOString(),
  });
}
