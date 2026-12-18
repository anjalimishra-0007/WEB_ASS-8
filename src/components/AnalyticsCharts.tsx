"use client";

import type { DropOffStage, Persona, SimulationResult } from "@/lib/types";

interface AnalyticsChartsProps {
  personas: Persona[];
  simulations: SimulationResult[];
}

const STAGES: DropOffStage[] = [
  "Landing Hero",
  "Value Prop",
  "Pricing Gate",
  "Onboarding",
  "Converted",
];

export function AnalyticsCharts({ personas, simulations }: AnalyticsChartsProps) {
  const personaRows = personas.map((p) => {
    const simA = simulations.find(
      (s) => s.personaId === p.id && s.variantKey === "A"
    );
    const simB = simulations.find(
      (s) => s.personaId === p.id && s.variantKey === "B"
    );
    return {
      persona: p,
      scoreA: simA?.adoptionScore ?? 0,
      scoreB: simB?.adoptionScore ?? 0,
    };
  });

  const stageCounts = STAGES.map((stage) => {
    const countA = simulations.filter(
      (s) => s.variantKey === "A" && s.dropOffStage === stage
    ).length;
    const countB = simulations.filter(
      (s) => s.variantKey === "B" && s.dropOffStage === stage
    ).length;
    return { stage, countA, countB };
  });

  const maxStageCount = Math.max(
    1,
    ...stageCounts.flatMap((c) => [c.countA, c.countB])
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* Chart 1: Per-Persona Adoption Score A vs B */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Persona Adoption Scores (A vs B)
            </h3>
            <p className="text-xs text-slate-500">
              Projected purchase/signup intent per synthetic user (0–100)
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs font-medium">
            <span className="inline-flex items-center gap-1.5 text-slate-600">
              <span className="h-2.5 w-2.5 rounded-xs bg-indigo-500" />
              Variant A
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-600">
              <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500" />
              Variant B
            </span>
          </div>
        </div>

        <div className="space-y-3">
          {personaRows.map(({ persona, scoreA, scoreB }) => (
            <div key={persona.id} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700 truncate max-w-[60%]">
                  {persona.name}{" "}
                  <span className="text-slate-400 font-normal">
                    · {persona.city}
                  </span>
                </span>
                <span className="font-mono text-[11px] text-slate-500">
                  A: <strong className="text-indigo-600">{scoreA}</strong> / B:{" "}
                  <strong className="text-emerald-600">{scoreB}</strong>
                </span>
              </div>
              <div className="space-y-1">
                <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-indigo-500 transition-all duration-500"
                    style={{ width: `${scoreA}%` }}
                  />
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                    style={{ width: `${scoreB}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Chart 2: Funnel Stage Distribution */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col justify-between">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Funnel Drop-Off & Conversion Breakdown
            </h3>
            <p className="text-xs text-slate-500">
              Where simulated users exited or converted across the journey
            </p>
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            n = {personas.length} personas
          </span>
        </div>

        <div className="space-y-3.5 my-auto">
          {stageCounts.map(({ stage, countA, countB }) => {
            const isConverted = stage === "Converted";
            return (
              <div key={stage} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span
                    className={`font-medium ${
                      isConverted ? "text-emerald-700" : "text-slate-700"
                    }`}
                  >
                    {stage}
                  </span>
                  <span className="font-mono text-[11px] text-slate-500">
                    A: {countA} · B: {countB}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="h-3 rounded-md bg-slate-100 overflow-hidden flex items-center">
                    <div
                      className={`h-full rounded-md transition-all duration-500 ${
                        isConverted ? "bg-indigo-600" : "bg-indigo-300"
                      }`}
                      style={{
                        width: `${(countA / maxStageCount) * 100}%`,
                      }}
                    />
                  </div>
                  <div className="h-3 rounded-md bg-slate-100 overflow-hidden flex items-center">
                    <div
                      className={`h-full rounded-md transition-all duration-500 ${
                        isConverted ? "bg-emerald-600" : "bg-emerald-300"
                      }`}
                      style={{
                        width: `${(countB / maxStageCount) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
          <span>Left bar: Variant A cohort</span>
          <span>Right bar: Variant B cohort</span>
        </div>
      </div>
    </div>
  );
}
