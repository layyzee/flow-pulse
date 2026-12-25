import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import { seedDatabase } from './seed.js';

let dbInstance = null;

function initSchema(db) {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS squads (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      art_name TEXT NOT NULL,
      wip_limit INTEGER NOT NULL DEFAULT 4,
      lead_name TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS work_items (
      id TEXT PRIMARY KEY,
      squad_id TEXT NOT NULL,
      external_id TEXT,
      source TEXT NOT NULL DEFAULT 'seed',
      title TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'feature',
      stage TEXT NOT NULL DEFAULT 'in_progress',
      is_blocked INTEGER NOT NULL DEFAULT 0,
      active_hours REAL NOT NULL DEFAULT 8,
      wait_hours REAL NOT NULL DEFAULT 12,
      stage_entered_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      completed_at TEXT,
      FOREIGN KEY (squad_id) REFERENCES squads(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS pull_requests (
      id TEXT PRIMARY KEY,
      squad_id TEXT NOT NULL,
      repo TEXT NOT NULL,
      pr_number INTEGER NOT NULL,
      title TEXT NOT NULL,
      author TEXT NOT NULL,
      lines_changed INTEGER NOT NULL DEFAULT 120,
      first_commit_at TEXT NOT NULL,
      opened_at TEXT NOT NULL,
      first_review_at TEXT,
      merged_at TEXT,
      status TEXT NOT NULL DEFAULT 'open',
      FOREIGN KEY (squad_id) REFERENCES squads(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS deployments (
      id TEXT PRIMARY KEY,
      squad_id TEXT NOT NULL,
      service TEXT NOT NULL,
      version TEXT NOT NULL,
      pr_id TEXT,
      status TEXT NOT NULL DEFAULT 'healthy',
      lead_time_hours REAL NOT NULL DEFAULT 24,
      deployed_at TEXT NOT NULL,
      FOREIGN KEY (squad_id) REFERENCES squads(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS incidents (
      id TEXT PRIMARY KEY,
      squad_id TEXT NOT NULL,
      deployment_id TEXT,
      title TEXT NOT NULL,
      severity TEXT NOT NULL DEFAULT 'sev2',
      detected_at TEXT NOT NULL,
      resolved_at TEXT,
      mttr_minutes INTEGER NOT NULL DEFAULT 45,
      FOREIGN KEY (squad_id) REFERENCES squads(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS working_agreements (
      id TEXT PRIMARY KEY,
      squad_id TEXT NOT NULL DEFAULT 'all',
      title TEXT NOT NULL,
      metric_key TEXT NOT NULL,
      target_value REAL NOT NULL,
      operator TEXT NOT NULL DEFAULT 'lte'
    );

    CREATE INDEX IF NOT EXISTS idx_work_items_squad ON work_items(squad_id);
    CREATE INDEX IF NOT EXISTS idx_work_items_stage ON work_items(stage);
    CREATE INDEX IF NOT EXISTS idx_pr_squad ON pull_requests(squad_id);
    CREATE INDEX IF NOT EXISTS idx_pr_status ON pull_requests(status);
    CREATE INDEX IF NOT EXISTS idx_deploy_squad_date ON deployments(squad_id, deployed_at);
    CREATE INDEX IF NOT EXISTS idx_incident_squad_date ON incidents(squad_id, detected_at);
  `);
}

/**
 * Returns a singleton SQLite connection. Falls back to `:memory:` on read-only
 * environments (e.g. Vercel serverless) so the public demo always works.
 */
export function getDb() {
  if (dbInstance) return dbInstance;

  let db;
  try {
    if (process.env.VERCEL) {
      db = new DatabaseSync(':memory:');
    } else {
      const dbPath = path.join(process.cwd(), 'flowpulse.db');
      db = new DatabaseSync(dbPath);
    }
    initSchema(db);
  } catch {
    db = new DatabaseSync(':memory:');
    initSchema(db);
  }

  const count = db.prepare('SELECT COUNT(*) as c FROM squads').get();
  if (!count || count.c === 0) {
    seedDatabase(db);
  }

  dbInstance = db;
  return dbInstance;
}

export function resetDbSeed() {
  const db = getDb();
  db.exec(`
    DELETE FROM incidents;
    DELETE FROM deployments;
    DELETE FROM pull_requests;
    DELETE FROM work_items;
    DELETE FROM working_agreements;
    DELETE FROM squads;
  `);
  seedDatabase(db);
}
