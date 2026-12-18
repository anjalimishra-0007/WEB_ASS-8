import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { appendInterviewMessages, getPersonaWithContext } from "@/lib/db";
import { conductPersonaInterview } from "@/lib/gemini";
import type { InterviewMessage } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      experimentId?: string;
      personaId?: string;
      message?: string;
    };

    const experimentId = body.experimentId?.trim();
    const personaId = body.personaId?.trim();
    const message = body.message?.trim();

    if (!experimentId || !personaId || !message) {
      return NextResponse.json(
        { error: "experimentId, personaId, and message are required." },
        { status: 400 }
      );
    }

    const context = await getPersonaWithContext(experimentId, personaId);
    if (!context) {
      return NextResponse.json(
        { error: "Experiment or persona not found." },
        { status: 404 }
      );
    }

    const customKey = req.headers.get("x-gemini-key") ?? undefined;
    const replyText = await conductPersonaInterview({
      experiment: context.experiment,
      persona: context.persona,
      simulations: context.simulations,
      history: context.messages,
      userMessage: message,
      apiKey: customKey,
    });

    const now = Date.now();
    const userMsg: InterviewMessage = {
      id: `msg-${crypto.randomUUID().slice(0, 8)}`,
      experimentId,
      personaId,
      role: "user",
      content: message,
      createdAt: new Date(now).toISOString(),
    };
    const assistantMsg: InterviewMessage = {
      id: `msg-${crypto.randomUUID().slice(0, 8)}`,
      experimentId,
      personaId,
      role: "assistant",
      content: replyText,
      createdAt: new Date(now + 1).toISOString(),
    };

    await appendInterviewMessages([userMsg, assistantMsg]);

    return NextResponse.json({
      userMessage: userMsg,
      assistantMessage: assistantMsg,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Interview request failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
