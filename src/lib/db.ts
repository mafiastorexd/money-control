import { createClient } from '@libsql/client';

const url = process.env.TURSO_DATABASE_URL;
const authToken = process.env.TURSO_AUTH_TOKEN;

if (!url) {
  throw new Error('TURSO_DATABASE_URL is not defined in environment variables');
}

export const db = createClient({
  url,
  authToken,
});

let initPromise: Promise<void> | null = null;

async function initializeAndSeed() {
  await db.executeMultiple(`
    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL CHECK(type IN ('expense', 'income')),
      amount REAL NOT NULL,
      category TEXT NOT NULL,
      payment_mode TEXT NOT NULL DEFAULT 'UPI',
      note TEXT DEFAULT '',
      is_impulse INTEGER NOT NULL DEFAULT 0,
      date TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS budgets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category TEXT NOT NULL UNIQUE,
      monthly_limit REAL NOT NULL
    );

    CREATE TABLE IF NOT EXISTS goals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      target_amount REAL NOT NULL,
      saved_amount REAL NOT NULL DEFAULT 0,
      deadline TEXT DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date DESC);
    CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(type);
  `);

  await db.execute({
    sql: "INSERT OR IGNORE INTO settings (key, value) VALUES ('monthly_budget', '0')",
    args: [],
  });
}

export async function ensureDb() {
  if (!initPromise) {
    initPromise = initializeAndSeed().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  await initPromise;
}

export default db;
