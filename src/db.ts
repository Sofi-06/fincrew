import Database from "better-sqlite3";

export const db = new Database(process.env.DB_PATH ?? "fincrew.db");
db.pragma("journal_mode = WAL");
db.exec(`
CREATE TABLE IF NOT EXISTS budget_rules (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  category TEXT NOT NULL UNIQUE,
  monthly_limit INTEGER NOT NULL,          -- COP
  alert_at REAL NOT NULL DEFAULT 0.8,      -- fraction of limit that triggers the agent
  max_transfer INTEGER NOT NULL DEFAULT 50000,  -- hard cap per proposal (user rule)
  target_pot TEXT                           -- pot id the agent may propose saving into
);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS agents (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, kind TEXT NOT NULL, enabled INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS proposals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  agent_id TEXT NOT NULL,
  category TEXT NOT NULL,
  period TEXT NOT NULL,                     -- YYYY-MM
  amount INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'COP',
  to_pot_id TEXT NOT NULL,
  to_pot_name TEXT NOT NULL,
  reason TEXT NOT NULL,                     -- plain-language explanation
  status TEXT NOT NULL DEFAULT 'pending',   -- pending | approved | executed | rejected | failed
  created_at TEXT NOT NULL,
  decided_at TEXT,
  result TEXT
);
CREATE TABLE IF NOT EXISTS activity (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts TEXT NOT NULL, agent_id TEXT, kind TEXT NOT NULL, message TEXT NOT NULL, proposal_id INTEGER
);
CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT, ts TEXT NOT NULL, role TEXT NOT NULL, text TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS merchant_categories (
  merchant TEXT PRIMARY KEY,
  category TEXT NOT NULL,
  suggestion TEXT NOT NULL DEFAULT '',
  decided_by TEXT NOT NULL,
  decided_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS merchant_traces (
  tx_id TEXT PRIMARY KEY,
  merchant TEXT NOT NULL,
  date TEXT NOT NULL,
  movement_type TEXT NOT NULL,
  amount REAL NOT NULL,
  currency TEXT NOT NULL,
  description TEXT NOT NULL,
  seen_at TEXT NOT NULL
);
`);

export const now = () => new Date().toISOString();

export function logActivity(kind: string, message: string, agentId: string | null = null, proposalId: number | null = null) {
  db.prepare("INSERT INTO activity (ts, agent_id, kind, message, proposal_id) VALUES (?,?,?,?,?)").run(now(), agentId, kind, message, proposalId);
}

export function seed() {
  const n = db.prepare("SELECT count(*) c FROM agents").get() as { c: number };
  if (n.c > 0) return;
  db.prepare("INSERT INTO agents (id,name,kind) VALUES ('savings','Agente de ahorro','savings')").run();
  db.prepare("INSERT INTO agents (id,name,kind,enabled) VALUES ('payments','Agente de pagos','payments',0)").run();
  db.prepare("INSERT INTO budget_rules (category,monthly_limit,alert_at,max_transfer,target_pot) VALUES ('comida',300000,0.8,50000,'pot-viaje')").run();
  db.prepare("INSERT INTO budget_rules (category,monthly_limit,alert_at,max_transfer,target_pot) VALUES ('transporte',150000,0.8,30000,'pot-viaje')").run();
  db.prepare("INSERT INTO settings (key,value) VALUES ('monthly_savings_goal','100000')").run();
}
