# PersonaPulse — AI Pre-Launch User Behavior & Focus Group Simulator

> **Assignment-8: AI-Powered Startup Replication Challenge**
> Built by **Anjali Mishra** · Portfolio: [anjalimishra.dev](https://anjalimishra.dev)

---

## 1. Product Overview

**PersonaPulse** is an AI-powered pre-launch market validation and behavioral simulation workbench. Founders and product teams enter a product concept, target audience, pricing model, and two positioning variants (**Variant A vs. Variant B**). PersonaPulse synthesizes a realistic cohort of diverse user personas, runs an A/B behavioral focus group simulation, pinpoints funnel drop-off stages, and lets teams **interview any simulated customer 1-on-1** before writing a single line of marketing or launch code.

---

## 2. Problem Statement

Early-stage startups and student builders frequently ship features, landing pages, and pricing tiers without testing them with target users:
- Traditional focus groups, user interviews, and paid A/B ad tests take **weeks** and cost **thousands of dollars**.
- Generic LLM chatbots give overly polite, one-dimensional feedback ("Sounds like a great idea!") instead of reflecting real-world skepticism, budget constraints, and drop-off behavior across distinct customer segments.

**PersonaPulse** solves this by creating calibrated, demographically grounded synthetic user cohorts with explicit skepticism scores, budget sensitivities, and funnel drop-off modeling.

---

## 3. Startup Inspiration & Funding Reference

- **Inspired Startup:** **Vectorial** ([runvectorial.com](https://runvectorial.com))
- **Funding Reference:** Raised **$3 Million Seed Round (October 2026)** co-led by **SenseAI Ventures** and **Smilegate**, with participation from Berkeley SkyDeck, Stanford GSB Fund, and angel operators from Meta, Shopify, and Mastercard.
- **Source Reference:** Featured in *Launchbase — Indian Startup Funding Weekly (19–25 October 2026)* and *The Economic Times*.
- **Vectorial's Core Idea & Business Model:** B2B human-behavior simulation infrastructure (*SAPIENS*) that models virtual consumer cohorts (including 500,000+ India consumer profiles used by brands like boAt) to predict reactions to features, pricing, and campaigns before launch.

---

## 4. Open-Source Repository Reference & License

PersonaPulse builds upon ideas from two open-source ecosystems:

1. **Microsoft TinyTroupe** — [`github.com/microsoft/TinyTroupe`](https://github.com/microsoft/TinyTroupe)
   - **License:** **MIT License**
   - **Relevance:** LLM-powered multi-agent persona simulation for consumer research, product feedback, and synthetic focus groups.
2. **Expected Parrot (`edsl`)** — Featured in *Y Combinator Open Source Directory* (*"Simulate your customers with AI agents"*)
   - **License:** **MIT License** (`github.com/expectedparrot/edsl`)
   - **Relevance:** Structured survey and behavioral simulation pipelines using language models.

*PersonaPulse is an original full-stack TypeScript/Next.js implementation inspired by these architectures—not a fork or template copy.*

---

## 5. Key Features & UI Highlights

- **Experiment Studio & 1-Click Presets:** Launch custom A/B positioning tests or pick pre-configured Indian startup scenarios (*CarePulse AI*, *RentGuard*, *SkillForge AI*) with selectable cohort sizes (4, 6, or 8 personas).
- **2-Stage Multi-Agent AI Simulation:** Generates diverse synthetic personas (pragmatic buyers, budget-sensitive students, high-skepticism skeptics, early adopters) and evaluates both Variant A and Variant B independently.
- **Interactive Analytics Dashboard:**
  - Executive KPI cards (Avg Intent Score A vs. B, Projected Conversion Lift, Interview Q&A count)
  - Per-Persona A vs. B Score Comparison bar chart
  - Funnel Drop-Off & Conversion Breakdown (`Landing Hero` → `Value Prop` → `Pricing Gate` → `Onboarding` → `Converted`)
  - AI Executive Synthesis with Top Friction Blockers and Actionable Pre-Launch Fixes
- **Live 1-on-1 Synthetic User Interviews:** Click **Interview 1-on-1** on any persona card to interrogate that user in character—probing pricing resistance, missing trust signals, or feature ideas—with full chat persistence.
- **Markdown Report Export:** Export complete experiment insights, metrics, and verbatim quotes as a `.md` report.
- **Dual Database Persistence:** Works out-of-the-box locally with built-in **SQLite (`node:sqlite`)** and automatically switches to **PostgreSQL (`pg`)** when `DATABASE_URL` (Neon / Supabase / Render) is set.

### Live Dashboard Screenshots

![PersonaPulse FinSaathi Benchmark Dashboard](public/screenshots/dashboard-finsaathi.jpg)

![PersonaPulse PrepPilot AI Positioning Simulation](public/screenshots/dashboard-preppilot.jpg)

---

## 6. Technology Stack

| Layer | Technology |
|---|---|
| **Frontend** | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide Icons |
| **Backend** | Next.js Route Handlers (`/api/experiments`, `/api/interviews`, `/api/health`) |
| **Database** | Dual Driver: **PostgreSQL** (`pg`) for production / **SQLite** (`node:sqlite`) for zero-config local dev |
| **AI Engine** | Google **Gemini API** (`gemini-3.5-flash-lite` with automatic fallback to `gemini-3.1-flash-lite` & `gemini-flash-lite-latest`) |
| **Deployment** | Vercel / Render + Personal Portfolio ([anjalimishra.dev](https://anjalimishra.dev)) |

---

## 7. AI Implementation Details

PersonaPulse uses a **3-Stage Structured Gemini Pipeline** (`src/lib/gemini.ts`):

1. **Stage 1 — Synthetic Cohort Synthesis (`generateSyntheticCohort`):**
   - Uses strict JSON schema generation (`responseMimeType: "application/json"`) to produce N demographically grounded personas with `age`, `city`, `role`, `segment`, `budgetSensitivity`, `techSavviness`, `skepticism (1–10)`, `bio`, and `painPoints`.
2. **Stage 2 — Calibrated A/B Behavioral Simulation (`simulateCohortReactions`):**
   - Evaluates Variant A and Variant B across every persona simultaneously, enforcing realistic skepticism so high-friction cohorts drop off at `Pricing Gate` or `Landing Hero` instead of inflating scores.
   - Server-side deterministic aggregation computes `avgScoreA`, `avgScoreB`, `conversionRateA`, `conversionRateB`, `liftPercent`, and `winnerVariant`.
3. **Stage 3 — Grounded 1-on-1 Persona Interviews (`conductPersonaInterview`):**
   - Injects the persona's full demographic profile, pain points, their exact Variant A/B scores & verbatim objections, and recent conversation history into Gemini's `systemInstruction` so follow-up answers remain consistent and in character.
4. **Resilience:** Automatic retry + multi-model fallback protects live simulations against transient `429`/`503` capacity spikes.

---

## 8. Installation & Local Setup

### Prerequisites
- **Node.js** `v22.5+` (tested on `v26.3.0`)
- A **Google Gemini API Key**

### Steps

```bash
# 1. Clone the repository
git clone https://github.com/anjalimishra-0007/WEB_ASS-8.git
cd WEB_ASS-8

# 2. Install dependencies
npm install

# 3. Configure environment variables
cp .env.example .env.local
# Edit .env.local and set your GEMINI_API_KEY
# (Optional) Set DATABASE_URL for PostgreSQL; omit to use built-in local SQLite

# 4. Run development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Production Build & Lint Check

```bash
npm run build
npm run lint
npm start
```

---

## 9. Live Deployment, Portfolio & Demo Video

- **Live Deployment:** [https://web-ass-8.vercel.app/](https://web-ass-8.vercel.app/)
- **GitHub Repository:** [https://github.com/anjalimishra-0007/WEB_ASS-8](https://github.com/anjalimishra-0007/WEB_ASS-8)
- **Personal Developer Domain:** [https://anjalimishra.dev](https://anjalimishra.dev)
- **YouTube Walkthrough Video:** [https://youtu.be/ifjIfBH-3RU](https://youtu.be/ifjIfBH-3RU)

---

## 10. Future Scope

- **URL & Screenshot Multimodal Ingestion:** Paste a live landing page URL or upload Figma mockups so personas critique actual visual hierarchy alongside copy.
- **Cohort Scale & Segment Filtering:** Run 50–100 persona Monte Carlo panels with Tier-1 / Tier-2 / Tier-3 India demographic weighting.
- **Custom Persona Library:** Save and reuse proprietary customer archetypes across multiple product iterations.
- **Multi-Round Focus Group Debates:** Allow synthetic personas to debate each other in a live group room (inspired by TinyTroupe's multi-agent world).
