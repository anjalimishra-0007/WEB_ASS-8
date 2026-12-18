import fs from "node:fs";
import path from "node:path";
import { Pool } from "pg";
import { DatabaseSync } from "node:sqlite";
import { SEED_BUNDLES, type SeedBundle } from "./seed";
import type {
  DropOffStage,
  Experiment,
  ExperimentDetail,
  ExperimentSummary,
  InterviewMessage,
  Persona,
  Sentiment,
  SimulationResult,
  VariantKey,
} from "./types";

type DbEngine = "postgres" | "sqlite";

interface DbBackend {
  engine: DbEngine;
  label: string;
  query: (sql: string, params?: unknown[]) => Promise<Record<string, unknown>[]>;
  execute: (sql: string, params?: unknown[]) => Promise<void>;
  execSchema: (statements: string[]) => Promise<void>;
}

const CREATE_TABLES_SQL = [
  `CREATE TABLE IF NOT EXISTS experiments (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    product_name TEXT NOT NULL,
    category TEXT NOT NULL,
    target_market TEXT NOT NULL,
    pricing_model TEXT NOT NULL,
    variant_a TEXT NOT NULL,
    variant_b TEXT NOT NULL,
    persona_count INTEGER NOT NULL,
    status TEXT NOT NULL,
    winner_variant TEXT NOT NULL,
    summary_json TEXT NOT NULL,
    is_seeded INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS personas (
    id TEXT PRIMARY KEY,
    experiment_id TEXT NOT NULL,
    name TEXT NOT NULL,
    age INTEGER NOT NULL,
    city TEXT NOT NULL,
    role TEXT NOT NULL,
    segment TEXT NOT NULL,
    budget_sensitivity TEXT NOT NULL,
    tech_savviness TEXT NOT NULL,
    skepticism INTEGER NOT NULL,
    bio TEXT NOT NULL,
    pain_points_json TEXT NOT NULL,
    avatar_color TEXT NOT NULL,
    FOREIGN KEY (experiment_id) REFERENCES experiments(id) ON DELETE CASCADE
  )`,
  `CREATE TABLE IF NOT EXISTS simulations (
    id TEXT PRIMARY KEY,
    experiment_id TEXT NOT NULL,
    persona_id TEXT NOT NULL,
    variant_key TEXT NOT NULL,
    adoption_score INTEGER NOT NULL,
    willingness_to_pay TEXT NOT NULL,
    sentiment TEXT NOT NULL,
    drop_off_stage TEXT NOT NULL,
    key_objection TEXT NOT NULL,
    excitement_hook TEXT NOT NULL,
    verbatim_reaction TEXT NOT NULL,
    recommendation TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (experiment_id) REFERENCES experiments(id) ON DELETE CASCADE,
    FOREIGN KEY (persona_id) REFERENCES personas(id) ON DELETE CASCADE
  )`,
  `CREATE TABLE IF NOT EXISTS interview_messages (
    id TEXT PRIMARY KEY,
    experiment_id TEXT NOT NULL,
    persona_id TEXT NOT NULL,
    role TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (experiment_id) REFERENCES experiments(id) ON DELETE CASCADE,
    FOREIGN KEY (persona_id) REFERENCES personas(id) ON DELETE CASCADE
  )`,
];

let backendPromise: Promise<DbBackend> | null = null;

/** Convert SQLite `?` placeholders into PostgreSQL `$1, $2, ...` placeholders. */
function toPgParams(sql: string): string {
  let index = 0;
  return sql.replace(/\?/g, () => `$${++index}`);
}

function resolveSqlitePath(): string {
  const localDir = path.join(process.cwd(), "data");
  try {
    fs.mkdirSync(localDir, { recursive: true });
    const testPath = path.join(localDir, ".write-check");
    fs.writeFileSync(testPath, "ok");
    fs.unlinkSync(testPath);
    return path.join(localDir, "personapulse.db");
  } catch {
    return "/tmp/personapulse.db";
  }
}

async function createBackend(): Promise<DbBackend> {
  const databaseUrl =
    process.env.DATABASE_URL?.trim() || process.env.POSTGRES_URL?.trim();
  let backend: DbBackend;

  if (databaseUrl) {
    const pool = new Pool({
      connectionString: databaseUrl,
      ssl: databaseUrl.includes("localhost") ? false : { rejectUnauthorized: false },
    });
    backend = {
      engine: "postgres",
      label: "PostgreSQL",
      async query(sql, params = []) {
        const res = await pool.query(toPgParams(sql), params);
        return res.rows as Record<string, unknown>[];
      },
      async execute(sql, params = []) {
        await pool.query(toPgParams(sql), params);
      },
      async execSchema(statements) {
        for (const stmt of statements) {
          await pool.query(stmt);
        }
      },
    };
  } else {
    const dbPath = resolveSqlitePath();
    const db = new DatabaseSync(dbPath);
    db.exec("PRAGMA foreign_keys = ON;");
    backend = {
      engine: "sqlite",
      label: dbPath.startsWith("/tmp") ? "SQLite (/tmp)" : "SQLite (local)",
      async query(sql, params = []) {
        return db.prepare(sql).all(...params);
      },
      async execute(sql, params = []) {
        db.prepare(sql).run(...params);
      },
      async execSchema(statements) {
        for (const stmt of statements) {
          db.exec(stmt);
        }
      },
    };
  }

  await backend.execSchema(CREATE_TABLES_SQL);
  await seedIfEmpty(backend);
  return backend;
}

async function getBackend(): Promise<DbBackend> {
  if (!backendPromise) {
    backendPromise = createBackend().catch((err) => {
      backendPromise = null;
      throw err;
    });
  }
  return backendPromise;
}

async function insertBundle(backend: DbBackend, bundle: SeedBundle): Promise<void> {
  const { experiment, personas, simulations, interviews } = bundle;

  await backend.execute(
    `INSERT INTO experiments (
      id, title, product_name, category, target_market, pricing_model,
      variant_a, variant_b, persona_count, status, winner_variant,
      summary_json, is_seeded, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      experiment.id,
      experiment.title,
      experiment.productName,
      experiment.category,
      experiment.targetMarket,
      experiment.pricingModel,
      experiment.variantA,
      experiment.variantB,
      experiment.personaCount,
      experiment.status,
      experiment.winnerVariant,
      JSON.stringify(experiment.summary),
      experiment.isSeeded ? 1 : 0,
      experiment.createdAt,
    ]
  );

  for (const p of personas) {
    await backend.execute(
      `INSERT INTO personas (
        id, experiment_id, name, age, city, role, segment,
        budget_sensitivity, tech_savviness, skepticism, bio,
        pain_points_json, avatar_color
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        p.id,
        p.experimentId,
        p.name,
        p.age,
        p.city,
        p.role,
        p.segment,
        p.budgetSensitivity,
        p.techSavviness,
        p.skepticism,
        p.bio,
        JSON.stringify(p.painPoints),
        p.avatarColor,
      ]
    );
  }

  for (const s of simulations) {
    await backend.execute(
      `INSERT INTO simulations (
        id, experiment_id, persona_id, variant_key, adoption_score,
        willingness_to_pay, sentiment, drop_off_stage, key_objection,
        excitement_hook, verbatim_reaction, recommendation, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        s.id,
        s.experimentId,
        s.personaId,
        s.variantKey,
        s.adoptionScore,
        s.willingnessToPay,
        s.sentiment,
        s.dropOffStage,
        s.keyObjection,
        s.excitementHook,
        s.verbatimReaction,
        s.recommendation,
        s.createdAt,
      ]
    );
  }

  for (const m of interviews) {
    await backend.execute(
      `INSERT INTO interview_messages (
        id, experiment_id, persona_id, role, content, created_at
      ) VALUES (?, ?, ?, ?, ?, ?)`,
      [m.id, m.experimentId, m.personaId, m.role, m.content, m.createdAt]
    );
  }
}

async function seedIfEmpty(backend: DbBackend): Promise<void> {
  const rows = await backend.query("SELECT COUNT(*) AS cnt FROM experiments");
  const count = Number(rows[0]?.cnt ?? 0);
  if (count > 0) return;

  for (const bundle of SEED_BUNDLES) {
    await insertBundle(backend, bundle);
  }
}

function mapExperiment(row: Record<string, unknown>): Experiment {
  return {
    id: String(row.id),
    title: String(row.title),
    productName: String(row.product_name),
    category: String(row.category),
    targetMarket: String(row.target_market),
    pricingModel: String(row.pricing_model),
    variantA: String(row.variant_a),
    variantB: String(row.variant_b),
    personaCount: Number(row.persona_count),
    status: String(row.status),
    winnerVariant: String(row.winner_variant),
    summary: JSON.parse(String(row.summary_json)) as ExperimentSummary,
    isSeeded: Boolean(Number(row.is_seeded)),
    createdAt: String(row.created_at),
  };
}

function mapPersona(row: Record<string, unknown>): Persona {
  return {
    id: String(row.id),
    experimentId: String(row.experiment_id),
    name: String(row.name),
    age: Number(row.age),
    city: String(row.city),
    role: String(row.role),
    segment: String(row.segment),
    budgetSensitivity: String(row.budget_sensitivity) as Persona["budgetSensitivity"],
    techSavviness: String(row.tech_savviness) as Persona["techSavviness"],
    skepticism: Number(row.skepticism),
    bio: String(row.bio),
    painPoints: JSON.parse(String(row.pain_points_json)) as string[],
    avatarColor: String(row.avatar_color),
  };
}

function mapSimulation(row: Record<string, unknown>): SimulationResult {
  return {
    id: String(row.id),
    experimentId: String(row.experiment_id),
    personaId: String(row.persona_id),
    variantKey: String(row.variant_key) as VariantKey,
    adoptionScore: Number(row.adoption_score),
    willingnessToPay: String(row.willingness_to_pay),
    sentiment: String(row.sentiment) as Sentiment,
    dropOffStage: String(row.drop_off_stage) as DropOffStage,
    keyObjection: String(row.key_objection),
    excitementHook: String(row.excitement_hook),
    verbatimReaction: String(row.verbatim_reaction),
    recommendation: String(row.recommendation),
    createdAt: String(row.created_at),
  };
}

function mapInterview(row: Record<string, unknown>): InterviewMessage {
  return {
    id: String(row.id),
    experimentId: String(row.experiment_id),
    personaId: String(row.persona_id),
    role: String(row.role) as InterviewMessage["role"],
    content: String(row.content),
    createdAt: String(row.created_at),
  };
}

export async function getDbInfo(): Promise<{ engine: DbEngine; label: string }> {
  const backend = await getBackend();
  return { engine: backend.engine, label: backend.label };
}

export async function listExperiments(): Promise<Experiment[]> {
  const backend = await getBackend();
  const rows = await backend.query(
    "SELECT * FROM experiments ORDER BY created_at DESC"
  );
  return rows.map(mapExperiment);
}

export async function getExperimentDetail(
  experimentId: string
): Promise<ExperimentDetail | null> {
  const backend = await getBackend();
  const expRows = await backend.query(
    "SELECT * FROM experiments WHERE id = ?",
    [experimentId]
  );
  if (expRows.length === 0) return null;

  const [personaRows, simRows, interviewRows] = await Promise.all([
    backend.query("SELECT * FROM personas WHERE experiment_id = ?", [experimentId]),
    backend.query("SELECT * FROM simulations WHERE experiment_id = ?", [experimentId]),
    backend.query(
      "SELECT * FROM interview_messages WHERE experiment_id = ? ORDER BY created_at ASC",
      [experimentId]
    ),
  ]);

  return {
    experiment: mapExperiment(expRows[0]),
    personas: personaRows.map(mapPersona),
    simulations: simRows.map(mapSimulation),
    interviews: interviewRows.map(mapInterview),
  };
}

export async function saveExperimentBundle(bundle: SeedBundle): Promise<void> {
  const backend = await getBackend();
  await insertBundle(backend, bundle);
}

export async function deleteExperiment(experimentId: string): Promise<boolean> {
  const backend = await getBackend();
  const existing = await backend.query(
    "SELECT id FROM experiments WHERE id = ?",
    [experimentId]
  );
  if (existing.length === 0) return false;

  await backend.execute("DELETE FROM interview_messages WHERE experiment_id = ?", [
    experimentId,
  ]);
  await backend.execute("DELETE FROM simulations WHERE experiment_id = ?", [
    experimentId,
  ]);
  await backend.execute("DELETE FROM personas WHERE experiment_id = ?", [
    experimentId,
  ]);
  await backend.execute("DELETE FROM experiments WHERE id = ?", [experimentId]);
  return true;
}

export async function getPersonaWithContext(
  experimentId: string,
  personaId: string
): Promise<{
  experiment: Experiment;
  persona: Persona;
  simulations: SimulationResult[];
  messages: InterviewMessage[];
} | null> {
  const backend = await getBackend();
  const [expRows, personaRows, simRows, msgRows] = await Promise.all([
    backend.query("SELECT * FROM experiments WHERE id = ?", [experimentId]),
    backend.query(
      "SELECT * FROM personas WHERE id = ? AND experiment_id = ?",
      [personaId, experimentId]
    ),
    backend.query(
      "SELECT * FROM simulations WHERE persona_id = ? AND experiment_id = ?",
      [personaId, experimentId]
    ),
    backend.query(
      "SELECT * FROM interview_messages WHERE persona_id = ? AND experiment_id = ? ORDER BY created_at ASC",
      [personaId, experimentId]
    ),
  ]);

  if (expRows.length === 0 || personaRows.length === 0) return null;

  return {
    experiment: mapExperiment(expRows[0]),
    persona: mapPersona(personaRows[0]),
    simulations: simRows.map(mapSimulation),
    messages: msgRows.map(mapInterview),
  };
}

export async function appendInterviewMessages(
  messages: InterviewMessage[]
): Promise<void> {
  const backend = await getBackend();
  for (const m of messages) {
    await backend.execute(
      `INSERT INTO interview_messages (
        id, experiment_id, persona_id, role, content, created_at
      ) VALUES (?, ?, ?, ?, ?, ?)`,
      [m.id, m.experimentId, m.personaId, m.role, m.content, m.createdAt]
    );
  }
}
