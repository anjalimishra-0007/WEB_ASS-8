"use client";

import { Cpu, Database, ExternalLink, GitBranch, Layers, X } from "lucide-react";

interface ResearchModalProps {
  open: boolean;
  onClose: () => void;
}

export function ResearchModal({ open, onClose }: ResearchModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Startup Research & AI Architecture
            </h2>
            <p className="text-xs text-slate-500">
              Assignment-8: AI-Powered Startup Replication Challenge · Anjali Mishra
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 text-sm text-slate-700">
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4 space-y-1.5">
            <div className="text-xs font-bold uppercase tracking-wider text-indigo-700">
              Startup Inspiration (Funded Oct 2026)
            </div>
            <p className="font-semibold text-slate-900">
              Vectorial — $3M Seed Round (October 2026)
            </p>
            <p className="text-xs text-slate-600 leading-relaxed">
              Co-led by <strong>SenseAI Ventures</strong> and Smilegate (with Berkeley SkyDeck &amp; Stanford GSB Fund). Vectorial models synthetic consumer behavior via its SAPIENS engine so teams can test features, pricing, and campaigns before launch—replacing slow, costly focus groups.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl border border-slate-200 p-4 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                <GitBranch className="h-4 w-4 text-emerald-600" />
                Open-Source Ecosystem
              </div>
              <ul className="text-xs text-slate-600 space-y-1 list-disc list-inside">
                <li>
                  <strong>Microsoft TinyTroupe</strong> (MIT License) — multi-agent persona &amp; consumer simulation
                </li>
                <li>
                  <strong>Expected Parrot (EDSL)</strong> — YC Open Source framework for AI survey/customer simulation
                </li>
              </ul>
            </div>

            <div className="rounded-xl border border-slate-200 p-4 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                <Cpu className="h-4 w-4 text-indigo-600" />
                3-Stage Gemini AI Pipeline
              </div>
              <ul className="text-xs text-slate-600 space-y-1 list-disc list-inside">
                <li>
                  <strong>Stage 1:</strong> Cohort synthesis (demographics, skepticism, budget)
                </li>
                <li>
                  <strong>Stage 2:</strong> Structured A/B evaluation &amp; drop-off scoring
                </li>
                <li>
                  <strong>Stage 3:</strong> Grounded 1-on-1 synthetic user interviews
                </li>
              </ul>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                <Layers className="h-4 w-4 text-slate-700" />
                Full-Stack Architecture
              </div>
              <p className="text-xs text-slate-600 flex items-center gap-1.5">
                <Database className="h-3.5 w-3.5 text-slate-400" />
                Next.js App Router · TypeScript · Tailwind · PostgreSQL / SQLite · Gemini 3.5 Flash Lite
              </p>
            </div>
            <a
              href="https://anjalimishra.dev"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
            >
              anjalimishra.dev
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
