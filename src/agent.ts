import { db, now, logActivity } from "./db.js";
import type { BeloClient } from "./belo.js";

const cop = (n: number) => "$" + Math.round(n).toLocaleString("es-CO");
const period = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

type Rule = { id: number; category: string; monthly_limit: number; alert_at: number; max_transfer: number; target_pot: string | null };

export async function spendByCategory(belo: BeloClient) {
  const since = `${period()}-01`;
  const txs = await belo.getTransactions(since);
  const out: Record<string, number> = {};
  for (const t of txs) out[t.category] = (out[t.category] ?? 0) + t.amount;
  return out;
}

// Savings agent: reads movements, compares against the person's rules, creates proposals.
// It never moves money: it only inserts 'pending' proposals. Approval happens in approveProposal.
export async function runSavingsAgent(belo: BeloClient) {
  const agent = db.prepare("SELECT * FROM agents WHERE id='savings'").get() as { enabled: number } | undefined;
  if (!agent?.enabled) return { created: [], skipped: "agente desactivado" };
  const rules = db.prepare("SELECT * FROM budget_rules").all() as Rule[];
  const spent = await spendByCategory(belo);
  const pots = await belo.getPots();
  const p = period();
  const created: number[] = [];
  for (const r of rules) {
    const s = spent[r.category] ?? 0;
    const ratio = s / r.monthly_limit;
    if (ratio < r.alert_at || !r.target_pot) continue;
    const pot = pots.find((x) => x.id === r.target_pot);
    if (!pot) continue;
    const dup = db.prepare("SELECT 1 FROM proposals WHERE category=? AND period=? AND status IN ('pending','approved','executed')").get(r.category, p);
    if (dup) continue;
    const amount = r.max_transfer; // never above the person's cap
    const pct = Math.round(ratio * 100);
    const left = Math.max(r.monthly_limit - s, 0);
    const reason = `Ya llevas ${cop(s)} de ${cop(r.monthly_limit)} en ${r.category} (${pct}%). Te quedan ${cop(left)} este mes. Te sugiero pasar ${cop(amount)} a tu alcancía ${pot.name} para no gastarlos. Solo se mueve si tú dices que sí.`;
    const info = db.prepare("INSERT INTO proposals (agent_id,category,period,amount,to_pot_id,to_pot_name,reason,created_at) VALUES ('savings',?,?,?,?,?,?,?)")
      .run(r.category, p, amount, pot.id, pot.name, reason, now());
    const id = Number(info.lastInsertRowid);
    created.push(id);
    logActivity("proposal_created", `Propuse mover ${cop(amount)} a ${pot.name} porque vas en ${pct}% de ${r.category}. Esperando tu respuesta.`, "savings", id);
  }
  if (!created.length) logActivity("check", "Revisé tus movimientos: todo dentro del presupuesto, sin propuestas.", "savings");
  return { created };
}

export async function approveProposal(belo: BeloClient, id: number) {
  const pr = db.prepare("SELECT * FROM proposals WHERE id=?").get(id) as any;
  if (!pr) throw httpErr(404, "Propuesta no existe");
  if (pr.status !== "pending") throw httpErr(409, `La propuesta ya está ${pr.status}`);
  // Guardrails re-checked at approval time: person's cap and balance.
  const rule = db.prepare("SELECT * FROM budget_rules WHERE category=?").get(pr.category) as Rule | undefined;
  if (!rule || pr.amount > rule.max_transfer) return fail(id, "El monto supera el límite que definiste.");
  const [bal] = await belo.getBalances();
  if (!bal || bal.amount < pr.amount) return fail(id, "Saldo insuficiente.");
  try {
    const r = await belo.transferToPot(pr.to_pot_id, pr.amount, pr.currency);
    if (r.status === "executed") {
      db.prepare("UPDATE proposals SET status='executed', decided_at=?, result=? WHERE id=?").run(now(), `ref ${r.reference}`, id);
      logActivity("approved", `Se movieron ${cop(pr.amount)} a ${pr.to_pot_name}. Aprobado por ti.`, pr.agent_id, id);
      return { status: "executed" as const };
    }
    db.prepare("UPDATE proposals SET status='approved', decided_at=?, result=? WHERE id=?").run(now(), `ref ${r.reference}: ${r.message}`, id);
    logActivity("approved", `Aprobaste mover ${cop(pr.amount)} a ${pr.to_pot_name}. Falta el código que Belo te envió al correo.`, pr.agent_id, id);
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
  if (/saldo|cu[aá]nto tengo/.test(t)) {
    const b = await belo.getBalances();
    reply = "Tienes " + b.map((x) => `${cop(x.amount)} ${x.currency}`).join(" y ") + " disponibles.";
  } else if (/alcanc[ií]a|ahorro/.test(t) && !/revis/.test(t)) {
    const pots = await belo.getPots();
    reply = "Tus alcancías: " + pots.map((p) => `${p.name} ${cop(p.balance)}`).join(", ") + ".";
  } else if (/gast|presupuesto|comida|transporte/.test(t)) {
    const spent = await spendByCategory(belo);
    const rules = db.prepare("SELECT * FROM budget_rules").all() as Rule[];
    const hit = rules.find((r) => t.includes(r.category));
    const list = hit ? [hit] : rules;
    reply = list.map((r) => `${r.category}: ${cop(spent[r.category] ?? 0)} de ${cop(r.monthly_limit)} (${Math.round(((spent[r.category] ?? 0) / r.monthly_limit) * 100)}%)`).join("; ") + ".";
  } else if (/revis|analiz|propon|sugi/.test(t)) {
    const r = await runSavingsAgent(belo);
    reply = r.created.length ? `Listo. Te dejé ${r.created.length} propuesta(s) en Aprobaciones para que digas sí o no.` : "Revisé todo y vas bien con tu presupuesto. No hay nada que proponer.";
  } else {
    reply = "Puedo decirte tu saldo, cuánto llevas gastado por categoría, mostrar tus alcancías o revisar si conviene ahorrar. ¿Qué quieres?";
  }
  db.prepare("INSERT INTO messages (ts,role,text) VALUES (?,?,?)").run(now(), "user", text);
  db.prepare("INSERT INTO messages (ts,role,text) VALUES (?,?,?)").run(now(), "agent", reply);
  return reply;
}
