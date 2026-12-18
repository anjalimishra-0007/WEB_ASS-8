# PersonaPulse — YouTube Presentation Script (6–8 Minutes)

Use this checklist when recording your Assignment-8 YouTube video (covering all 7 required sections):

### 1. Introduction & Problem Statement (~45s)
- Introduce yourself (**Anjali Mishra**, `anjalimishra.dev`) and **PersonaPulse**.
- Explain the problem: Founders waste weeks and money building landing pages, pricing plans, and features before learning why users drop off. Traditional focus groups are slow, and asking ChatGPT *"Is my idea good?"* gives overly polite answers.

### 2. Existing Startup Research (~1m)
- Show **Vectorial** (`runvectorial.com`) — funded **$3M Seed in October 2026** (Launchbase link), co-led by **SenseAI Ventures** and Smilegate.
- Explain their target audience (product, design, and marketing teams—used by brands like boAt across 500k+ India consumer profiles) and business model (B2B behavioral simulation SaaS).
- Mention open-source references: **Microsoft TinyTroupe** (MIT License) and **Expected Parrot (`edsl`)** from Y Combinator Open Source.

### 3. Why This Problem Needs a Solution (~45s)
- Highlight how Indian startups and student builders need rapid, affordable, culturally grounded pre-launch feedback (especially around UPI trust, subscription fatigue, and Tier-1 vs. Tier-2 price sensitivity).

### 4. Proposed Product & Features (~1m)
- Walk through **PersonaPulse**:
  - Experiment Library with seeded Indian startup benchmarks (*FinSaathi*, *PrepPilot AI*)
  - A/B Positioning Comparison & KPI Dashboard
  - Per-Persona Score & Funnel Drop-Off Charts
  - Live 1-on-1 Synthetic User Interview Drawer + Markdown Report Export

### 5. Live Product Demonstration (~2.5m)
- Open the live deployed URL (and show the link from `anjalimishra.dev`).
- Show the **FinSaathi** benchmark: explain why Variant B (*₹50/day + WhatsApp pause*) beats Variant A (*UPI round-ups*) by +34% conversion lift.
- Click **+ New Simulation**, choose a preset (e.g., *CarePulse AI* or enter your own), select **4 or 6 personas**, and click **Run AI Focus Group** live!
- Once results load, click **Interview 1-on-1** on a skeptical persona, ask a follow-up question (e.g., *"What would make you trust this clinic bot?"*), and show the persisted response.
- Click **Export Report (.md)** to show downloadable output.

### 6. AI Features & Technology Stack (~1m)
- Open the **Research & Stack** modal in the app.
- Explain the 3-stage Gemini pipeline (`gemini-3.5-flash-lite` + fallback chain) using structured JSON schemas:
  1. Synthetic Cohort Synthesis
  2. Calibrated A/B Simulation & Drop-Off Scoring
  3. Grounded 1-on-1 Persona Interviews
- Mention stack: **Next.js App Router, TypeScript, Tailwind CSS, PostgreSQL / SQLite, Vercel/Render**.

### 7. Future Scope & Improvements (~30s)
- Multimodal screenshot/Figma critique, larger 50+ persona Monte Carlo panels, and multi-agent focus group debates.
