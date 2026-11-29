import { db, now, logActivity } from "./db.js";
import { sameCurrency, type BeloClient } from "./belo.js";
import { categoryOf, rememberMovements } from "./merchants.js";

const cop = (n: number) => "$" + Math.round(n).toLocaleString("es-CO");
const period = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

type Rule = { id: number; category: string; monthly_limit: number; alert_at: number; max_transfer: number; target_pot: string | null };

export async function spendByCategory(belo: BeloClient) {
  const since = `${period()}-01T00:00:00.000Z`;
  const txs = await belo.getTransactions(since);
  rememberMovements(txs);
  const out: Record<string, number> = {};
  for (const t of txs) {
    const category = categoryOf(t);
    if (!category) continue;
    out[category] = (out[category] ?? 0) + t.amount;
  }
  return out;
}

// Savings agent: reads movements, compares against the person's rules, creates proposals.
// It never moves money: it only inserts 'pending' proposals. Approval happens in approveProposal.
export async function runSavingsAgent(belo: BeloClient) {
  const agent = db.prepare("SELECT * FROM agents WHERE id='savings'").get() as { enabled: number } | undefined;
  if (!agent?.enabled) return { created: [], notes: [] as string[], skipped: "agente desactivado" };
  const rules = db.prepare("SELECT * FROM budget_rules").all() as Rule[];
  const spent = await spendByCategory(belo);
  const pots = await belo.getPots();
  const p = period();
  const goalRow = db.prepare("SELECT value FROM settings WHERE key='monthly_savings_goal'").get() as { value: string } | undefined;
  const goal = goalRow ? Number(goalRow.value) : 0;
  const already = (db.prepare("SELECT coalesce(sum(amount),0) s FROM proposals WHERE period=? AND status IN ('pending','approved','executed')").get(p) as { s: number }).s;
  let room = goal > 0 ? Math.max(goal - already, 0) : Number.POSITIVE_INFINITY;
  const created: number[] = [];
  const notes: string[] = [];
  for (const r of rules) {
    if (r.monthly_limit <= 0) continue;
    const s = spent[r.category] ?? 0;
    const ratio = s / r.monthly_limit;
    if (ratio < r.alert_at || !r.target_pot) continue;
    const pot = pots.find((x) => x.id === r.target_pot);
    if (!pot) {
      const msg = `La categoría ${r.category} pasó el aviso, pero no encontré la alcancía ${r.target_pot}. No propuse nada.`;
      notes.push(msg);
      logActivity("check", msg, "savings");
      continue;
    }
    const dup = db.prepare("SELECT 1 FROM proposals WHERE category=? AND period=? AND status IN ('pending','approved','executed')").get(r.category, p);
    if (dup) { notes.push(`ya hay una propuesta de ${r.category} este mes`); continue; }
    const amount = Math.min(r.max_transfer, room);
    if (amount <= 0) { notes.push("la meta de ahorro del mes ya está cubierta"); continue; }
    room -= amount;
    const pct = Math.round(ratio * 100);
    const left = Math.max(r.monthly_limit - s, 0);
    const reason = `Ya llevas ${cop(s)} de ${cop(r.monthly_limit)} en ${r.category} (${pct}%). Te quedan ${cop(left)} este mes. Te sugiero pasar ${cop(amount)} a tu alcancía ${pot.name} para no gastarlos. Solo se mueve si tú dices que sí.`;
    const info = db.prepare("INSERT INTO proposals (agent_id,category,period,amount,to_pot_id,to_pot_name,reason,created_at) VALUES ('savings',?,?,?,?,?,?,?)")
      .run(r.category, p, amount, pot.id, pot.name, reason, now());
    const id = Number(info.lastInsertRowid);
    created.push(id);
    logActivity("proposal_created", `Propuse mover ${cop(amount)} a ${pot.name} porque vas en ${pct}% de ${r.category}. Esperando tu respuesta.`, "savings", id);
  }
  if (!created.length && !notes.length) logActivity("check", "Revisé tus movimientos: todo dentro del presupuesto, sin propuestas.", "savings");
  return { created, notes };
}

// Payments agent watches subscriptions already in the ledger. It never pays them:
// Belo movements are history, not a bill to schedule.
export async function runPaymentsAgent(belo: BeloClient) {
  const agent = db.prepare("SELECT * FROM agents WHERE id='payments'").get() as { enabled: number } | undefined;
  if (!agent?.enabled) return { created: [] as number[], skipped: "agente desactivado" };
  const spent = await spendByCategory(belo);
  const subs = spent["suscripciones"] ?? 0;
  const msg = subs > 0
    ? `Vi ${cop(subs)} en suscripciones ya hechas. No hay un cobro futuro en los movimientos, así que no propuse nada.`
    : "No vi suscripciones ni un cobro futuro. No propuse nada.";
  logActivity("check", msg, "payments");
  return { created: [] as number[], noticed: subs, message: msg };
}

export async function approveProposal(belo: BeloClient, id: number) {
  const pr = db.prepare("SELECT * FROM proposals WHERE id=?").get(id) as any;
  if (!pr) throw httpErr(404, "Propuesta no existe");
  if (pr.status !== "pending") throw httpErr(409, `La propuesta ya está ${pr.status}`);
  // Guardrails re-checked at approval time: person's cap and balance.
  const rule = db.prepare("SELECT * FROM budget_rules WHERE category=?").get(pr.category) as Rule | undefined;
  if (!rule || pr.amount > rule.max_transfer) return fail(id, "El monto supera el límite que definiste.");
  const balances = await belo.getBalances();
  const bal = balances.find((b) => sameCurrency(b.currency, pr.currency || "COP"));
  if (!bal || bal.amount < pr.amount) return fail(id, "Saldo insuficiente.");
  try {
    const r = await belo.transferToPot(pr.to_pot_id, pr.amount, pr.currency);
    if (r.status === "executed") {
      db.prepare("UPDATE proposals SET status='executed', decided_at=?, result=? WHERE id=?").run(now(), `ref ${r.reference}`, id);
      logActivity("approved", `Se movieron ${cop(pr.amount)} a ${pr.to_pot_name}. Aprobado por ti.`, pr.agent_id, id);
      return { status: "executed" as const };
    }
    db.prepare("UPDATE proposals SET status='approved', decided_at=?, result=? WHERE id=?").run(now(), `ref ${r.reference}: ${r.message}`, id);
    logActivity("approved", r.message, pr.agent_id, id);
    return { status: "approved" as const, message: r.message };
  } catch (e) {
    return fail(id, (e as Error).message);
  }
}

export function rejectProposal(id: number) {
  const pr = db.prepare("SELECT * FROM proposals WHERE id=?").get(id) as any;
  if (!pr) throw httpErr(404, "Propuesta no existe");
  if (pr.status !== "pending") throw httpErr(409, `La propuesta ya está ${pr.status}`);
  db.prepare("UPDATE proposals SET status='rejected', decided_at=? WHERE id=?").run(now(), id);
  logActivity("rejected", `Rechazaste mover ${cop(pr.amount)} a ${pr.to_pot_name}. No se movió nada.`, pr.agent_id, id);
  return { status: "rejected" as const };
}

function fail(id: number, why: string) {
  db.prepare("UPDATE proposals SET status='failed', decided_at=?, result=? WHERE id=?").run(now(), why, id);
  logActivity("failed", `No se pudo mover la plata: ${why}`, "savings", id);
  return { status: "failed" as const, message: why };
}

export function httpErr(status: number, message: string) {
  return Object.assign(new Error(message), { status });
}

// Conversation: rule-based Spanish intents (deterministic, works without an LLM key).
export async function chat(belo: BeloClient, text: string) {
  const t = text.toLowerCase();
  let reply: string;
  const rules = db.prepare("SELECT * FROM budget_rules").all() as Rule[];
  const mentionsSpend = rules.some((r) => t.includes(r.category)) || /gast|presupuesto|comida|transporte|suscrip/.test(t);
  if (mentionsSpend) {
    const spent = await spendByCategory(belo);
    const hit = rules.find((r) => t.includes(r.category));
    const list = hit ? [hit] : rules;
    reply = list.map((r) => `${r.category}: ${cop(spent[r.category] ?? 0)} de ${cop(r.monthly_limit)} (${r.monthly_limit > 0 ? Math.round(((spent[r.category] ?? 0) / r.monthly_limit) * 100) : 0}%)`).join("; ") + ".";
  } else if (/saldo|cu[aá]nto tengo/.test(t)) {
    const b = await belo.getBalances();
    reply = "Tienes " + b.map((x) => `${cop(x.amount)} ${x.currency}`).join(" y ") + " disponibles.";
  } else if (/alcanc[ií]a|ahorro/.test(t) && !/revis/.test(t)) {
    const pots = await belo.getPots();
    reply = "Tus alcancías: " + pots.map((p) => `${p.name} ${cop(p.balance)}`).join(", ") + ".";
  } else if (/revis|analiz|propon|sugi/.test(t)) {
    const r = await runSavingsAgent(belo);
    reply = r.created.length
      ? `Listo. Te dejé ${r.created.length} propuesta(s) en Aprobaciones para que digas sí o no.`
      : r.notes[0] ?? "Revisé todo y vas bien con tu presupuesto. No hay nada que proponer.";
  } else {
    reply = "Puedo decirte tu saldo, cuánto llevas gastado por categoría, mostrar tus alcancías o revisar si conviene ahorrar. ¿Qué quieres?";
  }
  db.prepare("INSERT INTO messages (ts,role,text) VALUES (?,?,?)").run(now(), "user", text);
  db.prepare("INSERT INTO messages (ts,role,text) VALUES (?,?,?)").run(now(), "agent", reply);
  return reply;
}
