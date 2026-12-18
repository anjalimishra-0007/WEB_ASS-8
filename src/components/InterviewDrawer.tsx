"use client";

import { useState } from "react";
import { Loader2, MessageSquare, Send, ShieldAlert, X } from "lucide-react";
import type {
  InterviewMessage,
  Persona,
  SimulationResult,
} from "@/lib/types";

interface InterviewDrawerProps {
  experimentId: string;
  persona: Persona | null;
  simA?: SimulationResult;
  simB?: SimulationResult;
  messages: InterviewMessage[];
  customApiKey: string;
  onClose: () => void;
  onMessagesAdded: (msgs: InterviewMessage[]) => void;
}

const SUGGESTED_QUESTIONS = [
  "What was your biggest hesitation when looking at Variant A vs B?",
  "What single trust signal or guarantee would make you sign up today?",
  "Would you actually pay the stated price, or what pricing feels fair?",
];

export function InterviewDrawer({
  experimentId,
  persona,
  simA,
  simB,
  messages,
  customApiKey,
  onClose,
  onMessagesAdded,
}: InterviewDrawerProps) {
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!persona) return null;

  async function sendQuestion(question: string) {
    const trimmed = question.trim();
    if (!trimmed || sending || !persona) return;
    setSending(true);
    setError(null);

    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (customApiKey.trim()) {
        headers["x-gemini-key"] = customApiKey.trim();
      }
      const res = await fetch("/api/interviews", {
        method: "POST",
        headers,
        body: JSON.stringify({
          experimentId,
          personaId: persona.id,
          message: trimmed,
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload.error || "Failed to reach synthetic user.");
      }
      onMessagesAdded([payload.userMessage, payload.assistantMessage]);
      setInput("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not send message."
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl border-l border-slate-200">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-3">
            <div
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
              style={{ backgroundColor: persona.avatarColor }}
            >
              {persona.name
                .split(" ")
                .map((w) => w[0])
                .slice(0, 2)
                .join("")}
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {persona.name}{" "}
                <span className="text-xs font-normal text-slate-500">
                  · {persona.age}, {persona.city}
                </span>
              </h3>
              <p className="text-xs text-slate-600">{persona.role}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Persona Context Banner */}
        <div className="border-b border-slate-200 bg-slate-50 px-5 py-3 space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <span className="rounded-md bg-white border border-slate-200 px-2 py-0.5 font-medium text-slate-700">
              {persona.segment}
            </span>
            <span className="rounded-md bg-indigo-50 border border-indigo-200 px-2 py-0.5 font-mono font-semibold text-indigo-700">
              Variant A: {simA?.adoptionScore ?? 0}/100
            </span>
            <span className="rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 font-mono font-semibold text-emerald-700">
              Variant B: {simB?.adoptionScore ?? 0}/100
            </span>
            <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 border border-amber-200 px-2 py-0.5 font-medium text-amber-800">
              <ShieldAlert className="h-3 w-3" />
              Skepticism {persona.skepticism}/10
            </span>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            {persona.bio}
          </p>
        </div>

        {/* Chat Transcript */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
          {messages.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-center space-y-2 my-4">
              <MessageSquare className="h-6 w-6 text-indigo-500 mx-auto" />
              <p className="text-xs font-semibold text-slate-800">
                1-on-1 Synthetic User Interview
              </p>
              <p className="text-xs text-slate-500">
                Ask {persona.name} directly about their objections, pricing threshold, or UX friction. Responses stay grounded in their profile and are saved to the database.
              </p>
            </div>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${
                  m.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    m.role === "user"
                      ? "bg-indigo-600 text-white rounded-br-xs"
                      : "bg-slate-100 text-slate-800 border border-slate-200 rounded-bl-xs"
                  }`}
                >
                  <div
                    className={`text-[10px] font-semibold mb-1 ${
                      m.role === "user" ? "text-indigo-200" : "text-slate-500"
                    }`}
                  >
                    {m.role === "user" ? "You (Founder)" : persona.name}
                  </div>
                  {m.content}
                </div>
              </div>
            ))
          )}
          {sending && (
            <div className="flex justify-start">
              <div className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-500">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600" />
                {persona.name} is thinking...
              </div>
            </div>
          )}
        </div>

        {/* Suggested Probes + Input */}
        <div className="border-t border-slate-200 bg-white p-4 space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {SUGGESTED_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={sending}
                onClick={() => sendQuestion(q)}
                className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] text-slate-600 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 transition text-left"
              >
                {q}
              </button>
            ))}
          </div>

          {error && (
            <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendQuestion(input);
            }}
            className="flex items-center gap-2"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={sending}
              placeholder={`Ask ${persona.name} anything...`}
              className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-hidden"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
