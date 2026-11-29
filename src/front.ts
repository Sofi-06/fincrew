import { Router } from "express";
import { z } from "zod";
import { McpBelo, type BeloClient as Belo } from "./belo.js";
import { requireAuth } from "./auth.js";
import { approveProposal, rejectProposal } from "./agent.js";
import { db } from "./db.js";
import { activityCards, agentCards, auditView, categoryCards, homeActivity, homeAgents, monthSummary, opened, proposalCards, ruleCards, liveSnapshot } from "./frontLive.js";

const hhmm = () => new Intl.DateTimeFormat("es-CO", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "America/Bogota" }).format(new Date());


const cop = (n: number) => "$" + new Intl.NumberFormat("es-CO").format(n);
const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const pct = (c: any) => (c.limit > 0 ? Math.round((c.spent / c.limit) * 100) : 0);
const catLine = (c: any) => {
  const left = c.limit - c.spent;
  const p = pct(c);
  const state = left < 0 ? "Ya pasaste el tope." : p >= 90 ? "Estás muy cerca del límite." : p >= 75 ? "Vas bien, pero ojo: ya pasaste el 75%." : "Vas tranquila.";
  const room = left < 0 ? `Te pasaste ${cop(-left)}.` : `Te quedan ${cop(left)}.`;
  return `En ${c.name} llevas ${cop(c.spent)} de ${cop(c.limit)} (${p}%). ${room} ${state}`;
};

// Respuestas en español, breves, con razón y regla. Plantillas propias: sin LLM, sin claves, sin costo.
function frontReply(text: string, view: any, live: any): string | null {
  const t = norm(text);
  const pending = view.approvals.filter((a: any) => a.status === "pending");
  const cat = view.categories.find((c: any) => t.includes(norm(c.name)) || (c.name === "Suscripciones" && t.includes("suscrip")) || (c.name === "Servicios" && t.includes("servicio")));
  if (/^(hola|buenas|hey|buenos)/.test(t)) return `¡Hola! Soy tu agente de ahorro. Puedo contarte cuánto llevas gastado, qué te falta por aprobar o por qué te propuse algo. ¿Qué quieres ver?`;
  if (/(por que|porque|razon|explica)/.test(t)) {
    const a = pending[0] ?? view.approvals[0];
    return a ? `Te propuse "${a.title}" (${a.amount}) porque ${a.description ?? a.reason}. La regla que lo activó: ${a.rule} Nada se mueve hasta que tú lo apruebes.` : "Ahora no tengo nada pendiente. Cuando proponga algo, te explico la razón y la regla que lo activó.";
  }
  if (/(cuanto puedo|cuanto me queda|me queda|disponible para gastar)/.test(t) && cat) return `En ${cat.name} te quedan ${cop(cat.limit - cat.spent)} de ${cop(cat.limit)} este mes.`;
  if (cat) return catLine(cat);
  if (/(gast|presupuesto|categor)/.test(t)) {
    const top = [...view.categories].sort((x: any, y: any) => pct(y) - pct(x))[0];
    if (!top) return "Todavía no hay categorías con tope.";
    return `Este mes llevas ${cop(view.categories.reduce((n: number, c: any) => n + c.spent, 0))} gastados en total. Lo más cerca del límite es ${top.name} (${pct(top)}%). Pregúntame por cualquier categoría para ver el detalle.`;
  }
  if (/(saldo|cuanto tengo|plata|dinero|belo)/.test(t)) {
    if (live?.connected) {
      const b = live.balances.length ? live.balances.map((x: any) => `${cop(x.amount)} ${x.currency}`).join(", ") : "sin saldos";
      return `En tu cuenta real de Belo (solo lectura) veo: ${b}. Los números del resto de la demo son simulados.`;
    }
    const pots = view.pots.map((pot: any) => `${pot.name} ${cop(pot.balance)}`).join(" y ") || "sin alcancías";
    return `Tu saldo disponible es ${cop(view.available)} y en alcancías hay ${cop(view.saved)} (${pots}). Son los números del agente.`;
  }
  if (/(pendiente|aprobaci|aprobar)/.test(t)) return pending.length ? `Tienes ${pending.length} por decidir: ${pending.map((a: any) => `${a.title} (${a.amount})`).join(", ")}. Revisa cada una en Aprobaciones. Yo no muevo plata sin tu OK.` : "No tienes nada pendiente. Todo al día.";
  if (/(regla|ahorro|ahorrar|meta)/.test(t)) {
    const comida = view.categories.find((item: any) => norm(item.name) === "comida");
    return comida
      ? `La regla de comida es un tope de ${cop(comida.limit)}. ${view.ruleLine} Nada se mueve hasta que tú lo apruebes. La meta de ahorro del mes es ${cop(view.goal)}.`
      : `La meta de ahorro del mes es ${cop(view.goal)}. Nada se mueve hasta que tú lo apruebes.`;
  }
  if (/(agente|equipo)/.test(t)) return `Tu equipo: ${view.agents.map((a: any) => `${a.name} (${a.status.toLowerCase()})`).join(", ")}.`;
  if (/(que hiciste|actividad|historial|movimiento)/.test(t)) { const e = view.activity[0]; return e ? `Lo último: ${e.title.toLowerCase()}. ${e.description} Mira todo en Actividad.` : "Todavía no hay actividad del agente."; }
  if (/(gracias|listo|perfecto|ok)/.test(t)) return "¡Con gusto! Aquí sigo cuidando tus metas.";
  return "No estoy segura de haber entendido. Prueba con: \"¿cuánto gasté en comida?\", \"¿qué tengo pendiente?\", \"¿por qué me propusiste eso?\" o \"¿cuál es mi saldo?\".";
}

// Lectura en vivo de Belo (solo lectura). Solo si hay token; si no, connected:false. Cache 60 s.
let liveCache: { at: number; data: any } | null = null;
async function liveBelo() {
  if (liveCache && Date.now() - liveCache.at < 60_000) return liveCache.data;
  let data: any;
  try {
    const m = new McpBelo();
    const [balances, vaults, txs] = await Promise.all([m.getBalances(), m.getPots(), m.getTransactions(new Date(Date.now() - 30 * 864e5).toISOString())]);
    data = { connected: true, readOnly: true, balances, vaults: vaults.map((v) => ({ name: v.name, currency: v.currency, balance: v.balance })), transactions: { count: txs.length, recent: txs.slice(0, 5).map((x) => ({ date: x.date, description: x.description, amount: x.amount, currency: x.currency })) } };
  } catch (e: any) {
    data = { connected: false, reason: /Sin token/.test(String(e?.message)) ? "sin_token" : "error" };
  }
  liveCache = { at: Date.now(), data };
  return data;
}

function viewOf(snap: Awaited<ReturnType<typeof liveSnapshot>>) {
  const comida = snap.rules.find((rule) => rule.category === "comida");
  const pot = snap.pots.find((item) => item.id === comida?.target_pot);
  return {
    categories: categoryCards(snap),
    approvals: proposalCards(snap),
    agents: agentCards(snap),
    activity: activityCards(snap),
    pots: snap.pots,
    available: snap.available,
    saved: snap.saved,
    goal: snap.goal,
    ruleLine: comida ? `El aviso está al ${Math.round(comida.alert_at * 100)}% y la propuesta máxima es ${cop(comida.max_transfer)} hacia la alcancía ${pot?.name ?? "destino"}.` : "",
  };
}

export function frontRouter(belo: Belo) {
  const r = Router();
  const wrap = (fn: any) => (req: any, res: any, next: any) => Promise.resolve(fn(req, res, next)).catch(next);
  const nf = (res: any) => res.status(404).json({ error: "no encontrado" });
  const messages: any[] = [
    { id: 1, from: "user", text: "Avísame cuando comida pase el aviso del tope", time: "09:14" },
    { id: 2, from: "agent", text: "Puedo proponerte pasar plata a la alcancía cuando una categoría pase el aviso. No la muevo hasta que tú apruebes.", time: "09:14" },
  ];
  const historyOf = (cards: any[]) => cards.filter((card) => card.status !== "pending").slice(0, 10).map((card) => ({ title: card.title, amount: card.amount, date: card.time, decision: card.rawStatus === "rejected" ? "rejected" : "approved" }));
  const rulePercent = (snap: Awaited<ReturnType<typeof liveSnapshot>>) => {
    const comida = snap.rules.find((rule) => rule.category === "comida");
    return comida ? Math.round(comida.alert_at * 100) : 80;
  };

  r.get("/belo", async (_, res) => res.json(await liveBelo()));

  r.get("/home", wrap(async (_req: any, res: any) => {
    const snap = await opened(belo);
    const pending = proposalCards(snap).filter((card) => card.status === "pending");
    res.json({
      mode: snap.mode, available: snap.available, saved: snap.saved, total: snap.available + snap.saved, currency: snap.currency,
      agents: homeAgents(snap), activities: homeActivity(snap), proposal: pending[0] ?? null, pendingApprovals: pending.length,
    });
  }));

  r.get("/agents", wrap(async (_req: any, res: any) => res.json(agentCards(await liveSnapshot(belo)))));
  r.patch("/agents/:id", requireAuth, (req, res) => {
    const { status } = z.object({ status: z.enum(["Activo", "Pendiente", "Pausado"]) }).parse(req.body);
    const id = req.params.id === "payment" ? "payments" : req.params.id;
    if (id === "budget" || id === "audit") return res.status(400).json({ error: "Ese agente todavía no corre." });
    const info = db.prepare("UPDATE agents SET enabled=? WHERE id=?").run(status === "Activo" ? 1 : 0, id);
    if (!info.changes) return nf(res);
    res.json({ id: req.params.id, status });
  });

  r.get("/budget", wrap(async (_req: any, res: any) => {
    const snap = await liveSnapshot(belo);
    res.json({ categories: categoryCards(snap), rules: ruleCards(snap) });
  }));
  r.put("/budget/categories/:name", requireAuth, (req, res) => {
    const { limit } = z.object({ limit: z.number().int().positive() }).parse(req.body);
    const category = decodeURIComponent(String(req.params.name)).toLowerCase();
    const info = db.prepare("UPDATE budget_rules SET monthly_limit=? WHERE category=?").run(limit, category);
    if (!info.changes) return nf(res);
    res.json({ name: titleCase(category), limit });
  });
  r.patch("/budget/rules/:id", requireAuth, (req, res) => {
    const { enabled } = z.object({ enabled: z.boolean() }).parse(req.body);
    if (req.params.id === "approval") return res.json({ id: "approval", enabled: true });
    if (req.params.id === "goal") {
      db.prepare("UPDATE settings SET value=? WHERE key='monthly_savings_goal'").run(enabled ? "100000" : "0");
      return res.json({ id: "goal", enabled });
    }
    const info = db.prepare("UPDATE budget_rules SET alert_at=? WHERE category=?").run(enabled ? 0.8 : 9, req.params.id);
    if (!info.changes) return nf(res);
    res.json({ id: req.params.id, enabled });
  });

  r.get("/approvals", wrap(async (_req: any, res: any) => {
    const cards = proposalCards(await opened(belo));
    res.json({ pending: cards.filter((card) => card.status === "pending"), history: historyOf(cards) });
  }));
  r.post("/approvals/:id/approve", requireAuth, wrap(async (req: any, res: any) => {
    const result = await approveProposal(belo, Number(req.params.id));
    const status = result.status === "executed" || result.status === "approved" ? "approved" : result.status;
    res.json({ ok: result.status !== "failed", id: req.params.id, status, result });
  }));
  r.post("/approvals/:id/reject", requireAuth, wrap(async (req: any, res: any) => {
    const result = rejectProposal(Number(req.params.id));
    res.json({ ok: true, id: req.params.id, status: result.status });
  }));

  r.get("/audit", wrap(async (_req: any, res: any) => res.json(auditView(await liveSnapshot(belo)))));

  r.get("/limits", wrap(async (_req: any, res: any) => {
    const snap = await liveSnapshot(belo);
    const rules = ruleCards(snap);
    res.json({
      mode: snap.mode,
      humanApproval: true,
      can: ["Leer saldos, alcancías y movimientos", "Calcular tu gasto contra el presupuesto", "Proponer un ahorro con la razón y la regla", "Explicarte por qué propuso algo"],
      cannot: ["Mover dinero sin tu aprobación", "Aprobar sus propias propuestas", "Pasar los topes que definiste", "Pedir ni guardar tus claves"],
      limits: {
        perProposal: snap.rules.map((rule) => `${cop(rule.max_transfer)} en ${rule.category}`).join(" y ") || "sin topes",
        perMonth: cop(snap.goal),
        approval: "toda propuesta",
      },
      belo: { access: snap.mode === "mcp" ? "conectado" : "simulado", canMoveMoney: false },
      rules: rules.map((rule) => ({ id: rule.id, title: rule.title, enabled: rule.enabled })),
    });
  }));

  r.get("/activity", wrap(async (req: any, res: any) => {
    const snap = await opened(belo);
    const category = typeof req.query.category === "string" ? req.query.category : "";
    const entries = activityCards(snap).filter((entry) => !category || category === "Todo" || entry.category === category);
    res.json({ entries, summary: monthSummary(snap) });
  }));

  r.get("/chat", wrap(async (_req: any, res: any) => {
    const snap = await liveSnapshot(belo);
    res.json({ messages, rule: { percent: rulePercent(snap), confirmed: true } });
  }));
  r.post("/chat", wrap(async (req: any, res: any) => {
    const { text } = z.object({ text: z.string().min(1).max(500) }).parse(req.body);
    const time = hhmm();
    const snap = await liveSnapshot(belo);
    const user = { id: Date.now(), from: "user", text, time };
    const reply = frontReply(text, viewOf(snap), await liveBelo()) ?? "Tomé nota. Puedo contarte tu saldo, tus categorías de presupuesto, tus reglas de ahorro y tus aprobaciones pendientes.";
    const agent = { id: Date.now() + 1, from: "agent", text: reply, time };
    messages.push(user, agent);
    res.json({ user, agent });
  }));
  r.put("/chat/rule", requireAuth, (req, res) => {
    const body = z.object({ percent: z.number().int().min(1).max(100).optional(), confirmed: z.boolean().optional() }).parse(req.body);
    if (body.percent !== undefined) db.prepare("UPDATE budget_rules SET alert_at=?").run(body.percent / 100);
    res.json({ percent: body.percent, confirmed: body.confirmed ?? true });
  });
  return r;
}

function titleCase(value: string) {
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : value;
}
