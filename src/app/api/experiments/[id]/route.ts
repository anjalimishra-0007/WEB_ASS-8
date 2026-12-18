import { NextRequest, NextResponse } from "next/server";
import { deleteExperiment, getExperimentDetail } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const detail = await getExperimentDetail(id);
    if (!detail) {
      return NextResponse.json(
        { error: "Experiment not found." },
        { status: 404 }
      );
    }
    return NextResponse.json(detail);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch experiment";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const deleted = await deleteExperiment(id);
    if (!deleted) {
      return NextResponse.json(
        { error: "Experiment not found." },
        { status: 404 }
      );
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to delete experiment";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
