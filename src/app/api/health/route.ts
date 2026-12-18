import { NextResponse } from "next/server";
import { getDbInfo } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const dbInfo = await getDbInfo();
    return NextResponse.json({
      ok: true,
      dbEngine: dbInfo.engine,
      dbLabel: dbInfo.label,
      hasServerGeminiKey: Boolean(process.env.GEMINI_API_KEY?.trim()),
      model: process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite",
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Health check failed";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
