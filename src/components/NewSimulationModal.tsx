"use client";

import { useState } from "react";
import { Loader2, Sparkles, Users, X } from "lucide-react";
import { EXPERIMENT_PRESETS } from "@/lib/presets";
import type { CreateExperimentInput, ExperimentDetail } from "@/lib/types";

interface NewSimulationModalProps {
  open: boolean;
  customApiKey: string;
  onClose: () => void;
  onCreated: (detail: ExperimentDetail) => void;
}

const INITIAL_FORM: CreateExperimentInput = {
  title: "",
  productName: "",
  category: "AI SaaS",
  targetMarket: "",
  pricingModel: "",
  variantA: "",
  variantB: "",
  personaCount: 6,
};

export function NewSimulationModal({
  open,
  customApiKey,
  onClose,
  onCreated,
}: NewSimulationModalProps) {
  const [form, setForm] = useState<CreateExperimentInput>(
    EXPERIMENT_PRESETS[0].data
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  function applyPreset(data: CreateExperimentInput) {
    setForm({ ...data });
    setError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (customApiKey.trim()) {
        headers["x-gemini-key"] = customApiKey.trim();
      }
      const res = await fetch("/api/experiments", {
        method: "POST",
        headers,
        body: JSON.stringify(form),
      });
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload.error || "Simulation failed.");
      }
      onCreated(payload as ExperimentDetail);
      setForm(INITIAL_FORM);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not run AI simulation."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white/95 backdrop-blur-xs px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-indigo-600" />
              Launch New Pre-Launch Simulation
            </h2>
            <p className="text-xs text-slate-500">
              Gemini synthesizes a target cohort, stress-tests Variant A vs B, and logs structured insights.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Presets */}
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Quick Indian Startup Presets (1-Click Fill)
            </div>
            <div className="flex flex-wrap gap-2">
              {EXPERIMENT_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => applyPreset(preset.data)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-left text-xs hover:border-indigo-300 hover:bg-indigo-50/60 transition"
                >
                  <div className="font-semibold text-slate-800">
                    {preset.label}
                  </div>
                  <div className="text-[11px] text-slate-500">{preset.tag}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Product Name *
              </label>
              <input
                required
                value={form.productName}
                onChange={(e) =>
                  setForm({ ...form, productName: e.target.value })
                }
                placeholder="e.g. CarePulse AI"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Category
              </label>
              <input
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                placeholder="e.g. FinTech / HealthTech / EdTech"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-hidden"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Experiment Title
            </label>
            <input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. CarePulse AI: Clinic Post-Visit Positioning Test"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-hidden"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Target Market & Demographics *
              </label>
              <textarea
                required
                rows={2}
                value={form.targetMarket}
                onChange={(e) =>
                  setForm({ ...form, targetMarket: e.target.value })
                }
                placeholder="Who are you selling to? Include geography, role, age, or company size."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Pricing Model *
              </label>
              <textarea
                required
                rows={2}
                value={form.pricingModel}
                onChange={(e) =>
                  setForm({ ...form, pricingModel: e.target.value })
                }
                placeholder="e.g. Freemium + ₹299/mo Pro, or ₹1,999/mo per clinic"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-hidden"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-3.5">
              <label className="block text-xs font-bold text-indigo-900 mb-1.5">
                Variant A Pitch / Feature Framing *
              </label>
              <textarea
                required
                rows={3}
                value={form.variantA}
                onChange={(e) => setForm({ ...form, variantA: e.target.value })}
                placeholder="Describe your baseline value proposition or pricing hook..."
                className="w-full rounded-lg border border-indigo-200 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-hidden"
              />
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3.5">
              <label className="block text-xs font-bold text-emerald-900 mb-1.5">
                Variant B Pitch / Challenger Framing *
              </label>
              <textarea
                required
                rows={3}
                value={form.variantB}
                onChange={(e) => setForm({ ...form, variantB: e.target.value })}
                placeholder="Describe the alternative positioning, guarantee, or pricing hook..."
                className="w-full rounded-lg border border-emerald-200 bg-white px-3 py-2 text-sm focus:border-emerald-500 focus:outline-hidden"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-100">
            <div className="flex items-center gap-3">
              <Users className="h-4 w-4 text-slate-500" />
              <span className="text-xs font-semibold text-slate-700">
                Synthetic Cohort Size:
              </span>
              {[4, 6, 8].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setForm({ ...form, personaCount: n })}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                    form.personaCount === n
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {n} Personas
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                disabled={loading}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Synthesizing Cohort & Simulating...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Run AI Focus Group
                  </>
                )}
              </button>
            </div>
          </div>

          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
              {error}
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
