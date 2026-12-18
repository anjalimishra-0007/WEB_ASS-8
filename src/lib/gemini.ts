import crypto from "node:crypto";
import type {
  CreateExperimentInput,
  DropOffStage,
  Experiment,
  ExperimentSummary,
  InterviewMessage,
  Persona,
  Sentiment,
  SimulationResult,
} from "./types";

const DEFAULT_MODEL = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
const MODEL_FALLBACKS = Array.from(
  new Set([
    DEFAULT_MODEL,
    "gemini-3.5-flash-lite",
    "gemini-3.1-flash-lite",
    "gemini-flash-lite-latest",
  ])
);
const AVATAR_PALETTE = [
  "#4F46E5",
  "#0EA5E9",
  "#10B981",
  "#F59E0B",
  "#8B5CF6",
  "#EC4899",
  "#EF4444",
  "#14B8A6",
];

const VALID_STAGES: DropOffStage[] = [
  "Landing Hero",
  "Value Prop",
  "Pricing Gate",
  "Onboarding",
  "Converted",
];

const VALID_SENTIMENTS: Sentiment[] = [
  "positive",
  "neutral",
  "skeptical",
  "rejected",
];

function resolveApiKey(overrideKey?: string): string {
  const key = overrideKey?.trim() || process.env.GEMINI_API_KEY?.trim();
  if (!key) {
    throw new Error(
      "Missing GEMINI_API_KEY. Set it in .env.local or pass an API key in Settings."
    );
  }
  return key;
}

interface GeminiCallOptions {
  prompt: string;
  systemInstruction?: string;
  jsonMode?: boolean;
  temperature?: number;
  apiKey?: string;
}

async function callGemini({
  prompt,
  systemInstruction,
  jsonMode = false,
  temperature = 0.7,
  apiKey,
}: GeminiCallOptions): Promise<string> {
  const key = resolveApiKey(apiKey);
  const body: Record<string, unknown> = {
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: {
      temperature,
      ...(jsonMode ? { responseMimeType: "application/json" } : {}),
    },
  };

  if (systemInstruction) {
    body.systemInstruction = {
      parts: [{ text: systemInstruction }],
    };
  }

  let lastError = "Gemini request failed.";
  for (const model of MODEL_FALLBACKS) {
    for (let attempt = 0; attempt < 2; attempt++) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
        key
      )}`;
      try {
        const response = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(25000),
        });

        if (response.ok) {
          const data = (await response.json()) as {
            candidates?: Array<{
              content?: { parts?: Array<{ text?: string }> };
            }>;
          };
          const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
          if (text) return text;
          lastError = `Model ${model} returned an empty response.`;
          continue;
        }

        const errText = await response.text();
        lastError = `Gemini API error (${response.status} on ${model}): ${errText.slice(0, 260)}`;

        // Retry or fall back immediately on transient capacity/rate errors
        if ([429, 500, 502, 503, 504].includes(response.status)) {
          await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
          continue;
        }
        // Non-retryable client/auth error
        throw new Error(lastError);
      } catch (err) {
        lastError =
          err instanceof Error ? err.message : `Request failed on ${model}`;
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 500));
        }
      }
    }
  }

  throw new Error(lastError);
}

function parseJsonSafe<T>(raw: string): T {
  const cleaned = raw
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();
  return JSON.parse(cleaned) as T;
}

interface RawPersona {
  name: string;
  age: number;
  city: string;
  role: string;
  segment: string;
  budgetSensitivity: "Low" | "Medium" | "High";
  techSavviness: "Low" | "Medium" | "High";
  skepticism: number;
  bio: string;
  painPoints: string[];
}

interface RawSimReaction {
  personaIndex: number;
  variantKey: "A" | "B";
  adoptionScore: number;
  willingnessToPay: string;
  sentiment: Sentiment;
  dropOffStage: DropOffStage;
  keyObjection: string;
  excitementHook: string;
  verbatimReaction: string;
  recommendation: string;
}

interface RawSimResponse {
  reactions: RawSimReaction[];
  executiveBrief: string;
  topBlockers: string[];
  recommendedFixes: string[];
}

function clampScore(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.round(value)));
}

function normalizeLevel(val: string): "Low" | "Medium" | "High" {
  const norm = String(val).toLowerCase();
  if (norm.includes("low")) return "Low";
  if (norm.includes("high")) return "High";
  return "Medium";
}

/** Stage 1: Generate a diverse, realistic cohort of synthetic user personas. */
async function generateSyntheticCohort(
  input: CreateExperimentInput,
  experimentId: string,
  apiKey?: string
): Promise<Persona[]> {
  const prompt = `Create exactly ${input.personaCount} diverse, realistic target user personas to stress-test a pre-launch product before launch.

Product Name: ${input.productName}
Category: ${input.category}
Target Market: ${input.targetMarket}
Pricing Model: ${input.pricingModel}

Rules:
- Mix optimism and realism: include at least one skeptical/hard-to-convince buyer, one budget-constrained user, one pragmatic mainstream user, and one high-intent early adopter.
- Ground names, cities, roles, and income/budget realities naturally in the specified Target Market.
- Keep bios concise (1-2 sentences) and concrete.

Return STRICT JSON matching this schema:
{
  "personas": [
    {
      "name": "Full Name",
      "age": 26,
      "city": "City Name",
      "role": "Specific job/student role with context",
      "segment": "2-4 word behavioral archetype",
      "budgetSensitivity": "Low" | "Medium" | "High",
      "techSavviness": "Low" | "Medium" | "High",
      "skepticism": 1-10,
      "bio": "Short realistic background",
      "painPoints": ["pain point 1", "pain point 2"]
    }
  ]
}`;

  const raw = await callGemini({
    prompt,
    systemInstruction:
      "You are a consumer behavioral modeling engine inspired by TinyTroupe and Vectorial SAPIENS. Output realistic, non-generic human profiles in valid JSON only.",
    jsonMode: true,
    temperature: 0.85,
    apiKey,
  });

  const parsed = parseJsonSafe<{ personas: RawPersona[] }>(raw);
  const items = (parsed.personas || []).slice(0, input.personaCount);
  if (items.length === 0) {
    throw new Error("AI failed to synthesize user personas.");
  }

  return items.map((p, idx) => ({
    id: `per-${crypto.randomUUID().slice(0, 8)}`,
    experimentId,
    name: String(p.name || `Persona ${idx + 1}`),
    age: clampScore(Number(p.age || 25), 16, 80),
    city: String(p.city || "Bengaluru"),
    role: String(p.role || "Target Customer"),
    segment: String(p.segment || "Mainstream Evaluator"),
    budgetSensitivity: normalizeLevel(p.budgetSensitivity),
    techSavviness: normalizeLevel(p.techSavviness),
    skepticism: clampScore(Number(p.skepticism || 5), 1, 10),
    bio: String(p.bio || ""),
    painPoints: Array.isArray(p.painPoints)
      ? p.painPoints.slice(0, 3).map(String)
      : [],
    avatarColor: AVATAR_PALETTE[idx % AVATAR_PALETTE.length],
  }));
}

/** Stage 2: Run A/B behavioral simulation across all generated personas and compute aggregate metrics. */
async function simulateCohortReactions(
  input: CreateExperimentInput,
  personas: Persona[],
  experimentId: string,
  apiKey?: string
): Promise<{ simulations: SimulationResult[]; summary: ExperimentSummary }> {
  const personaBriefs = personas.map((p, index) => ({
    personaIndex: index,
    name: p.name,
    age: p.age,
    city: p.city,
    role: p.role,
    segment: p.segment,
    budgetSensitivity: p.budgetSensitivity,
    techSavviness: p.techSavviness,
    skepticism: p.skepticism,
    bio: p.bio,
    painPoints: p.painPoints,
  }));

  const prompt = `Simulate how each synthetic user persona reacts independently to BOTH Variant A and Variant B before launch.

Product: ${input.productName} (${input.category})
Pricing Model: ${input.pricingModel}
Variant A Pitch: ${input.variantA}
Variant B Pitch: ${input.variantB}

Synthetic Cohort:
${JSON.stringify(personaBriefs, null, 2)}

Evaluation Rules:
- Be brutally realistic, NOT overly polite. High-skepticism or high-budget-sensitivity personas should give low scores (20-55) and drop off early if trust or pricing fails them.
- Each personaIndex (0 to ${personas.length - 1}) MUST have exactly 2 reaction entries: one for "A" and one for "B" (total ${personas.length * 2} reactions).
- dropOffStage must be one of: "Landing Hero", "Value Prop", "Pricing Gate", "Onboarding", "Converted". (Generally scores >= 70 reach "Converted").
- sentiment must be one of: "positive", "neutral", "skeptical", "rejected".

Return STRICT JSON matching this schema:
{
  "reactions": [
    {
      "personaIndex": 0,
      "variantKey": "A" | "B",
      "adoptionScore": 0-100,
      "willingnessToPay": "e.g. ₹0 or ₹149/mo",
      "sentiment": "positive" | "neutral" | "skeptical" | "rejected",
      "dropOffStage": "Landing Hero" | "Value Prop" | "Pricing Gate" | "Onboarding" | "Converted",
      "keyObjection": "Specific friction or doubt",
      "excitementHook": "What appeals most (if anything)",
      "verbatimReaction": "Authentic 1-2 sentence first-person quote from this persona",
      "recommendation": "Concrete product/copy fix for this user"
    }
  ],
  "executiveBrief": "2-3 sentence analytical synthesis comparing Variant A vs B across segments.",
  "topBlockers": ["Blocker 1", "Blocker 2", "Blocker 3"],
  "recommendedFixes": ["Actionable fix 1", "Actionable fix 2", "Actionable fix 3"]
}`;

  const raw = await callGemini({
    prompt,
    systemInstruction:
      "You are a deterministic pre-launch market & UX simulation engine. Produce calibrated, honest user behavioral metrics in valid JSON only.",
    jsonMode: true,
    temperature: 0.65,
    apiKey,
  });

  const parsed = parseJsonSafe<RawSimResponse>(raw);
  const now = new Date().toISOString();

  const simulations: SimulationResult[] = [];
  for (let i = 0; i < personas.length; i++) {
    const persona = personas[i];
    for (const variantKey of ["A", "B"] as const) {
      const match = parsed.reactions?.find(
        (r) => Number(r.personaIndex) === i && r.variantKey === variantKey
      );

      const score = clampScore(Number(match?.adoptionScore ?? 50), 5, 98);
      const stage = VALID_STAGES.includes(match?.dropOffStage as DropOffStage)
        ? (match!.dropOffStage as DropOffStage)
        : score >= 70
          ? "Converted"
          : "Pricing Gate";
      const sentiment = VALID_SENTIMENTS.includes(match?.sentiment as Sentiment)
        ? (match!.sentiment as Sentiment)
        : score >= 70
          ? "positive"
          : score >= 50
            ? "neutral"
            : "skeptical";

      simulations.push({
        id: `sim-${crypto.randomUUID().slice(0, 8)}`,
        experimentId,
        personaId: persona.id,
        variantKey,
        adoptionScore: score,
        willingnessToPay: String(match?.willingnessToPay || "Needs free trial"),
        sentiment,
        dropOffStage: stage,
        keyObjection: String(
          match?.keyObjection || "Unclear differentiation from free alternatives."
        ),
        excitementHook: String(
          match?.excitementHook || "Potential time savings if onboarding is simple."
        ),
        verbatimReaction: String(
          match?.verbatimReaction || "Looks interesting, but I'd hesitate before paying."
        ),
        recommendation: String(
          match?.recommendation || "Clarify ROI and reduce upfront friction."
        ),
        createdAt: now,
      });
    }
  }

  const simsA = simulations.filter((s) => s.variantKey === "A");
  const simsB = simulations.filter((s) => s.variantKey === "B");

  const avgScoreA = Math.round(
    simsA.reduce((acc, s) => acc + s.adoptionScore, 0) / Math.max(1, simsA.length)
  );
  const avgScoreB = Math.round(
    simsB.reduce((acc, s) => acc + s.adoptionScore, 0) / Math.max(1, simsB.length)
  );

  const convA = Math.round(
    (simsA.filter((s) => s.dropOffStage === "Converted" || s.adoptionScore >= 70)
      .length /
      Math.max(1, simsA.length)) *
      100
  );
  const convB = Math.round(
    (simsB.filter((s) => s.dropOffStage === "Converted" || s.adoptionScore >= 70)
      .length /
      Math.max(1, simsB.length)) *
      100
  );

  const winnerVariant =
    avgScoreA === avgScoreB ? "TIE" : avgScoreA > avgScoreB ? "A" : "B";
  const liftPercent =
    winnerVariant === "TIE"
      ? 0
      : Math.abs(convB - convA) > 0
        ? Math.abs(convB - convA)
        : Math.abs(avgScoreB - avgScoreA);

  const summary: ExperimentSummary = {
    avgScoreA,
    avgScoreB,
    conversionRateA: convA,
    conversionRateB: convB,
    liftPercent,
    winnerVariant,
    executiveBrief: String(
      parsed.executiveBrief ||
        `Variant ${winnerVariant === "TIE" ? "A and B performed similarly" : winnerVariant + " achieved higher projected adoption"} across the ${personas.length}-persona panel.`
    ),
    topBlockers: Array.isArray(parsed.topBlockers)
      ? parsed.topBlockers.slice(0, 3).map(String)
      : ["Pricing skepticism", "Trust & onboarding friction"],
    recommendedFixes: Array.isArray(parsed.recommendedFixes)
      ? parsed.recommendedFixes.slice(0, 3).map(String)
      : ["Sharpen hero value proposition", "Offer a frictionless free trial"],
  };

  return { simulations, summary };
}

/** Run the complete 2-stage AI focus group simulation for a new experiment. */
export async function runFullSimulation(
  input: CreateExperimentInput,
  apiKey?: string
): Promise<{
  experiment: Experiment;
  personas: Persona[];
  simulations: SimulationResult[];
}> {
  const experimentId = `exp-${crypto.randomUUID().slice(0, 8)}`;
  const createdAt = new Date().toISOString();

  const personas = await generateSyntheticCohort(input, experimentId, apiKey);
  const { simulations, summary } = await simulateCohortReactions(
    input,
    personas,
    experimentId,
    apiKey
  );

  const experiment: Experiment = {
    id: experimentId,
    title: input.title.trim(),
    productName: input.productName.trim(),
    category: input.category.trim(),
    targetMarket: input.targetMarket.trim(),
    pricingModel: input.pricingModel.trim(),
    variantA: input.variantA.trim(),
    variantB: input.variantB.trim(),
    personaCount: personas.length,
    status: "completed",
    winnerVariant: summary.winnerVariant,
    summary,
    isSeeded: false,
    createdAt,
  };

  return { experiment, personas, simulations };
}

/** Stage 3: Conduct a live, grounded 1-on-1 interview with a simulated persona. */
export async function conductPersonaInterview(params: {
  experiment: Experiment;
  persona: Persona;
  simulations: SimulationResult[];
  history: InterviewMessage[];
  userMessage: string;
  apiKey?: string;
}): Promise<string> {
  const { experiment, persona, simulations, history, userMessage, apiKey } =
    params;
  const simA = simulations.find((s) => s.variantKey === "A");
  const simB = simulations.find((s) => s.variantKey === "B");

  const recentTranscript = history
    .slice(-8)
    .map((m) => `${m.role === "user" ? "Founder" : persona.name}: ${m.content}`)
    .join("\n");

  const systemInstruction = `You ARE ${persona.name}, a ${persona.age}-year-old ${persona.role} living in ${persona.city}.
Behavioral Profile: ${persona.segment}. Budget sensitivity: ${persona.budgetSensitivity}. Tech savviness: ${persona.techSavviness}. Skepticism: ${persona.skepticism}/10.
Bio: ${persona.bio}
Pain Points: ${persona.painPoints.join("; ")}

You just reviewed the pre-launch product "${experiment.productName}" (${experiment.pricingModel}).
- Variant A ("${experiment.variantA}"): Your score was ${simA?.adoptionScore ?? 50}/100 (${simA?.dropOffStage}). Quote: "${simA?.verbatimReaction}". Objection: "${simA?.keyObjection}".
- Variant B ("${experiment.variantB}"): Your score was ${simB?.adoptionScore ?? 50}/100 (${simB?.dropOffStage}). Quote: "${simB?.verbatimReaction}". Objection: "${simB?.keyObjection}".

Stay strictly in character. Speak naturally in first person (2-4 concise sentences). Be honest and specific about your budget, daily workflow, and doubts—don't become a pushover unless the founder's idea genuinely solves your objection.`;

  const prompt = recentTranscript
    ? `Previous conversation:\n${recentTranscript}\n\nFounder asks: "${userMessage}"\n\nRespond directly as ${persona.name}:`
    : `Founder asks: "${userMessage}"\n\nRespond directly as ${persona.name}:`;

  return callGemini({
    prompt,
    systemInstruction,
    jsonMode: false,
    temperature: 0.75,
    apiKey,
  });
}
