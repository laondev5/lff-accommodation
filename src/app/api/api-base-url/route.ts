import { NextResponse } from "next/server";
import { BACKEND_URL } from "@/lib/server";

/** Returns the public third-party API base URL so admins can copy it for integrations. */
export function GET() {
  return NextResponse.json({ success: true, apiBaseUrl: `${BACKEND_URL}/api/v1` });
}
