import { db, logActivity, now } from "./db.js";
import { explicitCategory, merchantKey, type Tx } from "./belo.js";

export const PANEL_CATEGORIES = ["comida", "transporte", "suscripciones"] as const;

export function categoryOf(tx: Tx): string {
  const key = merchantKey(tx.description);
  const saved = key
    ? db.prepare("SELECT category FROM merchant_categories WHERE merchant=?").get(key) as { category: string } | undefined
    : undefined;
  if (saved?.category) return saved.category;
  return explicitCategory(tx.category);
}

export function rememberMovements(txs: Tx[]) {
  const put = db.prepare(`INSERT INTO merchant_traces (tx_id, merchant, date, movement_type, amount, currency, description, seen_at)
    VALUES (@tx_id, @merchant, @date, @movement_type, @amount, @currency, @description, @seen_at)
    ON CONFLICT(tx_id) DO UPDATE SET
      merchant=excluded.merchant, date=excluded.date, movement_type=excluded.movement_type,
      amount=excluded.amount, currency=excluded.currency, description=excluded.description, seen_at=excluded.seen_at`);
  const seen = now();
  for (const tx of txs) {
    put.run({
      tx_id: tx.id,
      merchant: merchantKey(tx.description) || "(sin nombre)",
      date: tx.date,
      movement_type: tx.movementType || "",
      amount: tx.amount,
      currency: tx.currency,
      description: tx.description,
      seen_at: seen,
    });
  }
}

function movementOf(tx: { txId?: string; tx_id?: string; date: string; movementType?: string; movement_type?: string; amount: number; currency: string; description: string }) {
  return {
    txId: tx.txId ?? tx.tx_id,
    date: tx.date,
    movementType: tx.movementType ?? tx.movement_type ?? "",
    amount: tx.amount,
    currency: tx.currency,
    description: tx.description,
  };
}

export function pendingMerchants(txs: Tx[]) {
  rememberMovements(txs);
  const groups = new Map<string, { merchant: string; label: string; suggestion: string; movements: ReturnType<typeof movementOf>[] }>();
  for (const tx of txs) {
    if (categoryOf(tx)) continue;
    const merchant = merchantKey(tx.description) || "(sin nombre)";
    const row = groups.get(merchant) ?? {
      merchant,
      label: tx.description || "Sin nombre",
      suggestion: tx.suggestion || "",
      movements: [],
    };
    row.movements.push(movementOf({ ...tx, txId: tx.id }));
    groups.set(merchant, row);
  }
  return [...groups.values()];
}

export function assignedMerchants() {
  const rows = db.prepare("SELECT merchant, category, suggestion, decided_by, decided_at FROM merchant_categories ORDER BY decided_at DESC").all() as {
    merchant: string; category: string; suggestion: string; decided_by: string; decided_at: string
  }[];
  return rows.map((row) => ({
    ...row,
    movements: (db.prepare("SELECT tx_id, date, movement_type, amount, currency, description FROM merchant_traces WHERE merchant=? ORDER BY date").all(row.merchant) as any[]).map(movementOf),
  }));
}

export function categorizeMerchant(label: string, category: string, decidedBy: string, suggestion = "") {
  const allowed = new Set<string>(PANEL_CATEGORIES);
  for (const rule of db.prepare("SELECT category FROM budget_rules").all() as { category: string }[]) allowed.add(rule.category);
  const cat = category.trim().toLowerCase();
  if (!allowed.has(cat)) throw Object.assign(new Error("Esa categoría no está entre comida, transporte, suscripciones ni tus reglas."), { status: 400 });
  const merchant = merchantKey(label);
  if (!merchant) throw Object.assign(new Error("Falta el nombre del comercio."), { status: 400 });
  db.prepare(`INSERT INTO merchant_categories (merchant, category, suggestion, decided_by, decided_at)
    VALUES (@merchant, @category, @suggestion, @decided_by, @decided_at)
    ON CONFLICT(merchant) DO UPDATE SET category=excluded.category, suggestion=excluded.suggestion, decided_by=excluded.decided_by, decided_at=excluded.decided_at`)
    .run({ merchant, category: cat, suggestion: suggestion.trim().toLowerCase(), decided_by: decidedBy, decided_at: now() });
  const traces = db.prepare("SELECT tx_id, date, movement_type, amount, currency, description FROM merchant_traces WHERE merchant=? ORDER BY date").all(merchant) as any[];
  const sample = traces.length
    ? traces.map((t) => `${t.date} · ${t.movement_type || "movimiento"} · ${t.amount} ${t.currency}`).join("; ")
    : "todavía no hay un movimiento guardado de Belo";
  logActivity("categorized", `Clasificaste «${label.trim()}» como ${cat}. Lo que Belo mostró: ${sample}.`, null);
  return { merchant, label: label.trim(), category: cat, decidedBy, movements: traces.map(movementOf) };
}
