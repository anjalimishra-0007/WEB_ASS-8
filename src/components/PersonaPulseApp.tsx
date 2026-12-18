"use client";

import { useCallback, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Database,
  Download,
  FlaskConical,
  KeyRound,
  Loader2,
  MessageSquare,
  Plus,
  Sparkles,
  Trash2,
  TrendingUp,
  Trophy,
  Users,
} from "lucide-react";
import type {
  Experiment,
  ExperimentDetail,
  InterviewMessage,
  Persona,
  SimulationResult,
} from "@/lib/types";
import { AnalyticsCharts } from "./AnalyticsCharts";
import { InterviewDrawer } from "./InterviewDrawer";
import { NewSimulationModal } from "./NewSimulationModal";
import { ResearchModal } from "./ResearchModal";

interface PersonaPulseAppProps {
  initialExperiments: Experiment[];
  initialDetail: ExperimentDetail | null;
  initialDbLabel: string;
  aiModel: string;
}

function sentimentBadge(sentiment: SimulationResult["sentiment"]): string {
  switch (sentiment) {
    case "positive":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "neutral":
      return "bg-slate-100 text-slate-700 border-slate-200";
    case "skeptical":
      return "bg-amber-50 text-amber-800 border-amber-200";
    case "rejected":
      return "bg-rose-50 text-rose-700 border-rose-200";
  }
}

export function PersonaPulseApp({
  initialExperiments,
  initialDetail,
  initialDbLabel,
  aiModel,
}: PersonaPulseAppProps) {
  const [experiments, setExperiments] =
    useState<Experiment[]>(initialExperiments);
  const [detail, setDetail] = useState<ExperimentDetail | null>(initialDetail);
  const [selectedId, setSelectedId] = useState<string>(
    initialDetail?.experiment.id ?? initialExperiments[0]?.id ?? ""
  );
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [variantFilter, setVariantFilter] = useState<"BOTH" | "A" | "B">(
    "BOTH"
  );
  const [newModalOpen, setNewModalOpen] = useState(false);
  const [researchOpen, setResearchOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [customApiKey, setCustomApiKey] = useState("");
  const [interviewPersona, setInterviewPersona] = useState<Persona | null>(
    null
  );
  const [dbLabel] = useState(initialDbLabel);

  const loadExperiment = useCallback(async (id: string) => {
    setSelectedId(id);
    setLoadingDetail(true);
    try {
      const res = await fetch(`/api/experiments/${id}`);
      if (res.ok) {
        const data = (await res.json()) as ExperimentDetail;
        setDetail(data);
      }
    } finally {
      setLoadingDetail(false);
    }
  }, []);

  async function handleDelete(id: string) {
    const res = await fetch(`/api/experiments/${id}`, { method: "DELETE" });
    if (!res.ok) return;

    const remaining = experiments.filter((e) => e.id !== id);
    setExperiments(remaining);
    if (selectedId === id) {
      if (remaining[0]) {
        await loadExperiment(remaining[0].id);
      } else {
        setDetail(null);
        setSelectedId("");
      }
    }
  }

  function handleCreated(created: ExperimentDetail) {
    setExperiments((prev) => [created.experiment, ...prev]);
    setDetail(created);
    setSelectedId(created.experiment.id);
  }

  function handleMessagesAdded(newMsgs: InterviewMessage[]) {
    setDetail((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        interviews: [...prev.interviews, ...newMsgs],
      };
    });
  }

  function handleExportMarkdown() {
    if (!detail) return;
    const { experiment, personas, simulations } = detail;
    const lines = [
      `# ${experiment.title}`,
      ``,
      `- **Product:** ${experiment.productName} (${experiment.category})`,
      `- **Target Market:** ${experiment.targetMarket}`,
      `- **Pricing Model:** ${experiment.pricingModel}`,
      `- **Winner:** Variant ${experiment.summary.winnerVariant} (A: ${experiment.summary.avgScoreA}/100 · B: ${experiment.summary.avgScoreB}/100)`,
      ``,
      `## Executive Brief`,
      experiment.summary.executiveBrief,
      ``,
      `## Top Blockers`,
      ...experiment.summary.topBlockers.map((b) => `- ${b}`),
      ``,
      `## Recommended Fixes`,
      ...experiment.summary.recommendedFixes.map((r) => `- ${r}`),
      ``,
      `## Synthetic Cohort Reactions`,
      ...personas.map((p) => {
        const sA = simulations.find(
          (s) => s.personaId === p.id && s.variantKey === "A"
        );
        const sB = simulations.find(
          (s) => s.personaId === p.id && s.variantKey === "B"
        );
        return [
          `### ${p.name} (${p.age}, ${p.city} — ${p.role})`,
          `- **Variant A:** ${sA?.adoptionScore ?? 0}/100 (${sA?.dropOffStage}) — "${sA?.verbatimReaction}"`,
          `- **Variant B:** ${sB?.adoptionScore ?? 0}/100 (${sB?.dropOffStage}) — "${sB?.verbatimReaction}"`,
        ].join("\n");
      }),
    ];

    const blob = new Blob([lines.join("\n")], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${experiment.productName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")}-simulation-report.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const interviewCounts = useMemo(() => {
    const map = new Map<string, number>();
    if (!detail) return map;
    for (const m of detail.interviews) {
      map.set(m.personaId, (map.get(m.personaId) ?? 0) + 1);
    }
    return map;
  }, [detail]);

  const activePersonaMsgs = useMemo(() => {
    if (!detail || !interviewPersona) return [];
    return detail.interviews.filter((m) => m.personaId === interviewPersona.id);
  }, [detail, interviewPersona]);

  const activeSimA = useMemo(() => {
    if (!detail || !interviewPersona) return undefined;
    return detail.simulations.find(
      (s) => s.personaId === interviewPersona.id && s.variantKey === "A"
    );
  }, [detail, interviewPersona]);

  const activeSimB = useMemo(() => {
    if (!detail || !interviewPersona) return undefined;
    return detail.simulations.find(
      (s) => s.personaId === interviewPersona.id && s.variantKey === "B"
    );
  }, [detail, interviewPersona]);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between px-4 sm:px-6 py-3 gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-extrabold tracking-tight text-slate-900">
                  PersonaPulse
                </span>
                <span className="hidden sm:inline-flex items-center rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
                  Inspired by Vectorial (Seed Oct 2026)
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Pre-Launch Synthetic Focus Group &amp; User Behavior Simulator
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-mono text-slate-600">
              <Database className="h-3.5 w-3.5 text-emerald-600" />
              {dbLabel}
            </span>
            <span className="hidden lg:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-mono text-slate-600">
              <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
              {aiModel}
            </span>

            <button
              type="button"
              onClick={() => setResearchOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <BookOpen className="h-3.5 w-3.5 text-indigo-600" />
              <span className="hidden sm:inline">Research &amp; Stack</span>
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  const saved = window.localStorage.getItem(
                    "personapulse_gemini_key"
                  );
                  if (saved) setCustomApiKey(saved);
                  setSettingsOpen((v) => !v);
                }}
                title="Optional Gemini API Key Override"
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                  customApiKey
                    ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <KeyRound className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">API Key</span>
              </button>

              {settingsOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-4 shadow-xl z-40 space-y-2">
                  <div className="text-xs font-bold text-slate-900">
                    Optional Gemini Key Override
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Server key is configured via environment. Leave blank unless testing your own key in browser storage.
                  </p>
                  <input
                    type="password"
                    value={customApiKey}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCustomApiKey(val);
                      if (val) {
                        window.localStorage.setItem(
                          "personapulse_gemini_key",
                          val
                        );
                      } else {
                        window.localStorage.removeItem(
                          "personapulse_gemini_key"
                        );
                      }
                    }}
                    placeholder="AIza... or AQ..."
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-mono"
                  />
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setSettingsOpen(false)}
                      className="rounded-md bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white"
                    >
                      Done
                    </button>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setNewModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 transition"
            >
              <Plus className="h-4 w-4" />
              New Simulation
            </button>
          </div>
        </div>
      </header>

      {/* Main Layout */}
      <div className="mx-auto w-full max-w-[1440px] flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 px-4 sm:px-6 py-6">
        {/* Left Sidebar: Saved Experiments */}
        <aside className="lg:col-span-3 space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Experiments ({experiments.length})
            </h2>
            <a
              href="https://anjalimishra.dev"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 hover:underline"
            >
              anjalimishra.dev
              <ArrowUpRight className="h-3 w-3" />
            </a>
          </div>

          <div className="space-y-2">
            {experiments.map((exp) => {
              const active = exp.id === selectedId;
              return (
                <div
                  key={exp.id}
                  onClick={() => loadExperiment(exp.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") loadExperiment(exp.id);
                  }}
                  className={`group relative rounded-xl border p-3.5 cursor-pointer transition ${
                    active
                      ? "border-indigo-500 bg-white ring-2 ring-indigo-500/15 shadow-xs"
                      : "border-slate-200 bg-white/70 hover:bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-slate-900 truncate">
                          {exp.productName}
                        </span>
                        {exp.isSeeded && (
                          <span className="rounded-sm bg-slate-100 px-1.5 py-0.5 text-[9px] font-semibold uppercase text-slate-500">
                            Benchmark
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                        {exp.title}
                      </p>
                    </div>
                    {!exp.isSeeded && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(exp.id);
                        }}
                        title="Delete experiment"
                        className="opacity-0 group-hover:opacity-100 rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="mt-2.5 flex items-center justify-between text-[11px]">
                    <span className="inline-flex items-center gap-1 font-medium text-slate-600">
                      <Users className="h-3 w-3 text-slate-400" />
                      {exp.personaCount} personas
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-700">
                      <Trophy className="h-2.5 w-2.5" />
                      {exp.winnerVariant === "TIE"
                        ? "TIE"
                        : `Var ${exp.winnerVariant} (+${exp.summary.liftPercent}%)`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </aside>

        {/* Main Workspace */}
        <main className="lg:col-span-9 space-y-6">
          {loadingDetail ? (
            <div className="flex h-80 items-center justify-center rounded-2xl border border-slate-200 bg-white">
              <div className="flex items-center gap-2 text-sm font-medium text-slate-600">
                <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
                Loading simulation telemetry...
              </div>
            </div>
          ) : !detail ? (
            <div className="flex h-80 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center space-y-3">
              <FlaskConical className="h-8 w-8 text-indigo-500" />
              <h3 className="text-base font-bold text-slate-900">
                No Simulation Selected
              </h3>
              <p className="text-xs text-slate-500 max-w-md">
                Launch a new pre-launch AI focus group to simulate how synthetic users react to your positioning and pricing.
              </p>
              <button
                type="button"
                onClick={() => setNewModalOpen(true)}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white"
              >
                + New Simulation
              </button>
            </div>
          ) : (
            <>
              {/* Experiment Overview Card */}
              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                        {detail.experiment.category}
                      </span>
                      <span className="text-xs text-slate-400">·</span>
                      <span className="text-xs font-mono text-slate-500">
                        {detail.personas.length} synthetic users simulated
                      </span>
                    </div>
                    <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                      {detail.experiment.title}
                    </h1>
                    <p className="text-xs text-slate-600">
                      <strong>Target Market:</strong>{" "}
                      {detail.experiment.targetMarket} &nbsp;|&nbsp;{" "}
                      <strong>Pricing:</strong>{" "}
                      {detail.experiment.pricingModel}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleExportMarkdown}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export Report (.md)
                  </button>
                </div>

                {/* Variant A vs Variant B Side-by-Side */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {(["A", "B"] as const).map((key) => {
                    const isWinner = detail.experiment.summary.winnerVariant === key;
                    const avgScore =
                      key === "A"
                        ? detail.experiment.summary.avgScoreA
                        : detail.experiment.summary.avgScoreB;
                    const convRate =
                      key === "A"
                        ? detail.experiment.summary.conversionRateA
                        : detail.experiment.summary.conversionRateB;
                    const copy =
                      key === "A"
                        ? detail.experiment.variantA
                        : detail.experiment.variantB;

                    return (
                      <div
                        key={key}
                        className={`rounded-xl border p-4 space-y-2.5 ${
                          isWinner
                            ? "border-emerald-300 bg-emerald-50/40"
                            : "border-slate-200 bg-slate-50/60"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className={`text-xs font-bold uppercase tracking-wider ${
                              key === "A"
                                ? "text-indigo-700"
                                : "text-emerald-700"
                            }`}
                          >
                            Variant {key} Positioning
                          </span>
                          <div className="flex items-center gap-2">
                            {isWinner && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
                                <Trophy className="h-2.5 w-2.5" />
                                Winner
                              </span>
                            )}
                            <span className="font-mono text-xs font-bold text-slate-800">
                              {avgScore}/100 ({convRate}% conv)
                            </span>
                          </div>
                        </div>
                        <p className="text-xs text-slate-700 leading-relaxed">
                          &ldquo;{copy}&rdquo;
                        </p>
                      </div>
                    );
                  })}
                </div>

                {/* KPI Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                  <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
                    <div className="text-[11px] font-medium text-slate-500">
                      Variant A Avg Intent
                    </div>
                    <div className="mt-1 text-2xl font-extrabold font-mono text-indigo-600">
                      {detail.experiment.summary.avgScoreA}
                      <span className="text-xs font-normal text-slate-400">
                        /100
                      </span>
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
                    <div className="text-[11px] font-medium text-slate-500">
                      Variant B Avg Intent
                    </div>
                    <div className="mt-1 text-2xl font-extrabold font-mono text-emerald-600">
                      {detail.experiment.summary.avgScoreB}
                      <span className="text-xs font-normal text-slate-400">
                        /100
                      </span>
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
                    <div className="text-[11px] font-medium text-slate-500">
                      Projected Conv Lift
                    </div>
                    <div className="mt-1 flex items-center gap-1 text-2xl font-extrabold font-mono text-slate-900">
                      <TrendingUp className="h-5 w-5 text-emerald-600" />
                      +{detail.experiment.summary.liftPercent}%
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
                    <div className="text-[11px] font-medium text-slate-500">
                      1-on-1 Interviews
                    </div>
                    <div className="mt-1 text-2xl font-extrabold font-mono text-slate-900">
                      {Math.floor(detail.interviews.length / 2)}
                      <span className="text-xs font-normal text-slate-400 ml-1">
                        Q&amp;As
                      </span>
                    </div>
                  </div>
                </div>
              </section>

              {/* Charts */}
              <AnalyticsCharts
                personas={detail.personas}
                simulations={detail.simulations}
              />

              {/* AI Executive Brief & Action Plan */}
              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
                <div>
                  <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-indigo-600" />
                    AI Executive Synthesis
                  </h2>
                  <p className="mt-1.5 text-sm text-slate-700 leading-relaxed">
                    {detail.experiment.summary.executiveBrief}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                  <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                      <AlertTriangle className="h-4 w-4 text-amber-600" />
                      Top Friction Blockers
                    </div>
                    <ul className="space-y-1.5 text-xs text-slate-700">
                      {detail.experiment.summary.topBlockers.map((b, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="font-mono text-amber-700 font-bold">
                            {idx + 1}.
                          </span>
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-900">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      Recommended Pre-Launch Fixes
                    </div>
                    <ul className="space-y-1.5 text-xs text-slate-700">
                      {detail.experiment.summary.recommendedFixes.map(
                        (fix, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="font-mono text-emerald-700 font-bold">
                              {idx + 1}.
                            </span>
                            <span>{fix}</span>
                          </li>
                        )
                      )}
                    </ul>
                  </div>
                </div>
              </section>

              {/* Synthetic Focus Group Cohort */}
              <section className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Synthetic Focus Group Reactions
                    </h2>
                    <p className="text-xs text-slate-500">
                      Click &ldquo;Interview 1-on-1&rdquo; on any persona to ask follow-up questions live.
                    </p>
                  </div>

                  <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1 text-xs font-semibold">
                    {(["BOTH", "A", "B"] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setVariantFilter(mode)}
                        className={`rounded-md px-3 py-1 transition ${
                          variantFilter === mode
                            ? "bg-slate-900 text-white"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        {mode === "BOTH" ? "Compare A vs B" : `Variant ${mode}`}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {detail.personas.map((persona) => {
                    const sA = detail.simulations.find(
                      (s) => s.personaId === persona.id && s.variantKey === "A"
                    );
                    const sB = detail.simulations.find(
                      (s) => s.personaId === persona.id && s.variantKey === "B"
                    );
                    const msgCount = interviewCounts.get(persona.id) ?? 0;

                    return (
                      <div
                        key={persona.id}
                        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col justify-between space-y-4"
                      >
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3">
                              <div
                                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                                style={{ backgroundColor: persona.avatarColor }}
                              >
                                {persona.name
                                  .split(" ")
                                  .map((w) => w[0])
                                  .slice(0, 2)
                                  .join("")}
                              </div>
                              <div>
                                <h3 className="text-sm font-bold text-slate-900">
                                  {persona.name}{" "}
                                  <span className="font-normal text-slate-500">
                                    · {persona.age}, {persona.city}
                                  </span>
                                </h3>
                                <p className="text-xs text-slate-600">
                                  {persona.role}
                                </p>
                              </div>
                            </div>

                            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                              Skepticism {persona.skepticism}/10
                            </span>
                          </div>

                          <p className="text-xs text-slate-600 leading-relaxed">
                            {persona.bio}
                          </p>

                          <div className="flex flex-wrap gap-1.5 text-[10px]">
                            <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-medium text-slate-700">
                              {persona.segment}
                            </span>
                            <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-slate-600">
                              Budget Sensitivity: {persona.budgetSensitivity}
                            </span>
                          </div>

                          {/* Variant Reactions */}
                          <div className="space-y-2.5 pt-1">
                            {(variantFilter === "BOTH" ||
                              variantFilter === "A") &&
                              sA && (
                                <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-3 space-y-1.5">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-[11px] font-bold text-indigo-900">
                                      Variant A · {sA.adoptionScore}/100
                                    </span>
                                    <div className="flex items-center gap-1.5">
                                      <span className="text-[10px] font-mono text-slate-500">
                                        {sA.dropOffStage}
                                      </span>
                                      <span
                                        className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold capitalize ${sentimentBadge(
                                          sA.sentiment
                                        )}`}
                                      >
                                        {sA.sentiment}
                                      </span>
                                    </div>
                                  </div>
                                  <p className="text-xs italic text-slate-700">
                                    &ldquo;{sA.verbatimReaction}&rdquo;
                                  </p>
                                  <p className="text-[11px] text-slate-600">
                                    <strong>Objection:</strong>{" "}
                                    {sA.keyObjection} ·{" "}
                                    <strong>WTP:</strong>{" "}
                                    {sA.willingnessToPay}
                                  </p>
                                </div>
                              )}

                            {(variantFilter === "BOTH" ||
                              variantFilter === "B") &&
                              sB && (
                                <div className="rounded-xl border border-emerald-100 bg-emerald-50/40 p-3 space-y-1.5">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-[11px] font-bold text-emerald-900">
                                      Variant B · {sB.adoptionScore}/100
                                    </span>
                                    <div className="flex items-center gap-1.5">
                                      <span className="text-[10px] font-mono text-slate-500">
                                        {sB.dropOffStage}
                                      </span>
                                      <span
                                        className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold capitalize ${sentimentBadge(
                                          sB.sentiment
                                        )}`}
                                      >
                                        {sB.sentiment}
                                      </span>
                                    </div>
                                  </div>
                                  <p className="text-xs italic text-slate-700">
                                    &ldquo;{sB.verbatimReaction}&rdquo;
                                  </p>
                                  <p className="text-[11px] text-slate-600">
                                    <strong>Objection:</strong>{" "}
                                    {sB.keyObjection} ·{" "}
                                    <strong>WTP:</strong>{" "}
                                    {sB.willingnessToPay}
                                  </p>
                                </div>
                              )}
                          </div>
                        </div>

                        <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                          <span className="text-[11px] text-slate-400">
                            {msgCount > 0
                              ? `${Math.floor(msgCount / 2)} saved Q&As`
                              : "No interview yet"}
                          </span>
                          <button
                            type="button"
                            onClick={() => setInterviewPersona(persona)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition"
                          >
                            <MessageSquare className="h-3.5 w-3.5" />
                            Interview 1-on-1
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </>
          )}
        </main>
      </div>

      {/* Modals & Drawers */}
      <NewSimulationModal
        open={newModalOpen}
        customApiKey={customApiKey}
        onClose={() => setNewModalOpen(false)}
        onCreated={handleCreated}
      />

      <ResearchModal
        open={researchOpen}
        onClose={() => setResearchOpen(false)}
      />

      {detail && (
        <InterviewDrawer
          experimentId={detail.experiment.id}
          persona={interviewPersona}
          simA={activeSimA}
          simB={activeSimB}
          messages={activePersonaMsgs}
          customApiKey={customApiKey}
          onClose={() => setInterviewPersona(null)}
          onMessagesAdded={handleMessagesAdded}
        />
      )}
    </div>
  );
}
