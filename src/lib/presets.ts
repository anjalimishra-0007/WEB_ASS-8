import type { CreateExperimentInput } from "./types";

export interface ExperimentPreset {
  label: string;
  tag: string;
  data: CreateExperimentInput;
}

export const EXPERIMENT_PRESETS: ExperimentPreset[] = [
  {
    label: "CarePulse AI (WhatsApp Clinic Follow-Up)",
    tag: "HealthTech · B2B2C",
    data: {
      title: "CarePulse AI: Clinic Post-Visit WhatsApp Assistant",
      productName: "CarePulse AI",
      category: "HealthTech / Clinical AI",
      targetMarket:
        "Independent Indian clinics & patients aged 25–60 managing diabetes or post-op recovery",
      pricingModel: "Free for patients; ₹1,999/month per clinic doctor seat",
      variantA:
        "Automated AI medical bot that texts patients daily medication reminders and symptom check-ins on WhatsApp.",
      variantB:
        "Doctor-approved WhatsApp care companion that speaks in Hindi/English, flags red-flag symptoms to your clinic nurse in 60 seconds, and auto-logs vitals.",
      personaCount: 6,
    },
  },
  {
    label: "RentGuard (Zero-Deposit Tenant Shield)",
    tag: "FinTech · Housing",
    data: {
      title: "RentGuard: Metro Security Deposit Alternative",
      productName: "RentGuard",
      category: "PropTech / FinTech",
      targetMarket:
        "Young working professionals & students renting flats in Bengaluru, Pune, and Mumbai",
      pricingModel: "₹399/month non-refundable guarantee fee instead of ₹1.5L upfront deposit",
      variantA:
        "Move into any rental apartment with zero security deposit by paying a small monthly guarantee subscription.",
      variantB:
        "Keep your ₹1.5 Lakh deposit in your own bank earning interest—pay ₹399/month only after landlord verification and instant digital move-in inspection.",
      personaCount: 6,
    },
  },
  {
    label: "SkillForge AI (Internship Readiness)",
    tag: "EdTech · AI Agent",
    data: {
      title: "SkillForge AI: Real-World Repo Code Review Coach",
      productName: "SkillForge AI",
      category: "Developer EdTech",
      targetMarket:
        "2nd and 3rd year Indian engineering students trying to land paid tech internships",
      pricingModel: "Freemium (2 repo reviews/month); ₹199/month Student Pro",
      variantA:
        "Upload your GitHub projects and get an instant AI score with line-by-line bug and clean-code suggestions.",
      variantB:
        "Simulate a real senior-engineer PR review on your GitHub repo—fix production bugs in 3 guided sprints and earn a verified recruiter-ready audit link.",
      personaCount: 4,
    },
  },
];
