export type VariantKey = "A" | "B";

export type Sentiment = "positive" | "neutral" | "skeptical" | "rejected";

export type DropOffStage =
  | "Landing Hero"
  | "Value Prop"
  | "Pricing Gate"
  | "Onboarding"
  | "Converted";

export interface ExperimentSummary {
  avgScoreA: number;
  avgScoreB: number;
  conversionRateA: number;
  conversionRateB: number;
  liftPercent: number;
  winnerVariant: VariantKey | "TIE";
  executiveBrief: string;
  topBlockers: string[];
  recommendedFixes: string[];
}

export interface Experiment {
  id: string;
  title: string;
  productName: string;
  category: string;
  targetMarket: string;
  pricingModel: string;
  variantA: string;
  variantB: string;
  personaCount: number;
  status: string;
  winnerVariant: string;
  summary: ExperimentSummary;
  isSeeded: boolean;
  createdAt: string;
}

export interface Persona {
  id: string;
  experimentId: string;
  name: string;
  age: number;
  city: string;
  role: string;
  segment: string;
  budgetSensitivity: "Low" | "Medium" | "High";
  techSavviness: "Low" | "Medium" | "High";
  skepticism: number; // 1 to 10
  bio: string;
  painPoints: string[];
  avatarColor: string;
}

export interface SimulationResult {
  id: string;
  experimentId: string;
  personaId: string;
  variantKey: VariantKey;
  adoptionScore: number; // 0 to 100
  willingnessToPay: string;
  sentiment: Sentiment;
  dropOffStage: DropOffStage;
  keyObjection: string;
  excitementHook: string;
  verbatimReaction: string;
  recommendation: string;
  createdAt: string;
}

export interface InterviewMessage {
  id: string;
  experimentId: string;
  personaId: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

export interface ExperimentDetail {
  experiment: Experiment;
  personas: Persona[];
  simulations: SimulationResult[];
  interviews: InterviewMessage[];
}

export interface CreateExperimentInput {
  title: string;
  productName: string;
  category: string;
  targetMarket: string;
  pricingModel: string;
  variantA: string;
  variantB: string;
  personaCount: number;
}
