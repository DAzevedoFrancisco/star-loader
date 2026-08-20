import * as SQLite from 'expo-sqlite';
import { isoNow } from '../utils/dates';
import { generateWalletNumber } from '../utils/wallet';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

const SCHEMA = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS goals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  icon TEXT NOT NULL,
  color TEXT NOT NULL,
  limit_n INTEGER NOT NULL,
  multiplier REAL NOT NULL DEFAULT 1,
  currency TEXT NOT NULL DEFAULT 'MT',
  vault_locked INTEGER NOT NULL DEFAULT 0,
  pin_hash TEXT,
  view_mode TEXT NOT NULL DEFAULT 'grid',
  created_at TEXT NOT NULL,
  completed_at TEXT,
  deadline_value INTEGER,
  deadline_unit TEXT,
  due_at TEXT
);

CREATE TABLE IF NOT EXISTS saved_cells (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  goal_id INTEGER NOT NULL,
  cell_number INTEGER NOT NULL,
  saved_at TEXT NOT NULL,
  UNIQUE(goal_id, cell_number),
  FOREIGN KEY (goal_id) REFERENCES goals(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  goal_id INTEGER NOT NULL,
  type TEXT NOT NULL,
  amount REAL NOT NULL,
  cells_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (goal_id) REFERENCES goals(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS achievements (
  key TEXT PRIMARY KEY,
  unlocked_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS profile (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  birth_date TEXT NOT NULL,
  gender TEXT NOT NULL,
  avatar_type TEXT NOT NULL,
  avatar_value TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS wallet (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  number TEXT NOT NULL UNIQUE,
  balance REAL NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS ledger (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  txn_id TEXT NOT NULL UNIQUE,
  type TEXT NOT NULL,
  amount REAL NOT NULL,
  balance_before REAL NOT NULL,
  balance_after REAL NOT NULL,
  goal_id INTEGER,
  goal_name TEXT,
  cells_json TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'completed',
  created_at TEXT NOT NULL,
  FOREIGN KEY (goal_id) REFERENCES goals(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS history_hidden (
  ledger_id INTEGER PRIMARY KEY,
  hidden_at TEXT NOT NULL,
  FOREIGN KEY (ledger_id) REFERENCES ledger(id) ON DELETE CASCADE
);
`;

export async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync('poupe.db').then(async (db) => {
      await db.execAsync(SCHEMA);
      await migrateGoals(db);
      await ensureWallet(db);
      return db;
    });
  }
  return dbPromise;
}

async function migrateGoals(db: SQLite.SQLiteDatabase): Promise<void> {
  const cols = await db.getAllAsync<{ name: string }>('PRAGMA table_info(goals)');
  const names = new Set(cols.map((col) => col.name));
  if (!names.has('deadline_value')) {
    await db.execAsync('ALTER TABLE goals ADD COLUMN deadline_value INTEGER');
  }
  if (!names.has('deadline_unit')) {
    await db.execAsync('ALTER TABLE goals ADD COLUMN deadline_unit TEXT');
  }
  if (!names.has('due_at')) {
    await db.execAsync('ALTER TABLE goals ADD COLUMN due_at TEXT');
  }
}

async function ensureWallet(db: SQLite.SQLiteDatabase): Promise<void> {
  const existing = await db.getFirstAsync<{ id: number }>('SELECT id FROM wallet WHERE id = 1');
  if (existing) return;
  for (let attempt = 0; attempt < 8; attempt += 1) {
    try {
      await db.runAsync(
        'INSERT INTO wallet (id, number, balance, created_at) VALUES (1, ?, 0, ?)',
        [generateWalletNumber(), isoNow()],
      );
      return;
    } catch {
      /* número em conflito — tenta outro */
    }
  }
  throw new Error('WALLET_CREATE_FAILED');
}
