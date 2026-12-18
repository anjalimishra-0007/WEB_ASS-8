import { NextRequest, NextResponse } from "next/server";
import { getDbInfo, listExperiments, saveExperimentBundle } from "@/lib/db";
import { runFullSimulation } from "@/lib/gemini";
import type { CreateExperimentInput } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET() {
  try {
    const [experiments, dbInfo] = await Promise.all([
      listExperiments(),
      getDbInfo(),
    ]);
    return NextResponse.json({ experiments, dbInfo });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to load experiments";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Partial<CreateExperimentInput>;

    const requiredFields: Array<keyof CreateExperimentInput> = [
      "productName",
      "targetMarket",
      "pricingModel",
      "variantA",
      "variantB",
    ];
    for (const field of requiredFields) {
      if (!body[field] || !String(body[field]).trim()) {
        return NextResponse.json(
          { error: `Field "${field}" is required.` },
          { status: 400 }
        );
      }
    }

    const personaCount = Math.max(
      3,
      Math.min(8, Number(body.personaCount ?? 6))
    );

    const input: CreateExperimentInput = {
      title:
        body.title?.trim() ||
        `${String(body.productName).trim()}: A/B Positioning Simulation`,
      productName: String(body.productName).trim(),
      category: body.category?.trim() || "AI SaaS",
      targetMarket: String(body.targetMarket).trim(),
      pricingModel: String(body.pricingModel).trim(),
      variantA: String(body.variantA).trim(),
      variantB: String(body.variantB).trim(),
      personaCount,
    };

    const customKey = req.headers.get("x-gemini-key") ?? undefined;
    const { experiment, personas, simulations } = await runFullSimulation(
      input,
      customKey
    );

    await saveExperimentBundle({
      experiment,
      personas,
      simulations,
      interviews: [],
    });

    return NextResponse.json(
      {
        experiment,
        personas,
        simulations,
        interviews: [],
      },
      { status: 201 }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Simulation failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
