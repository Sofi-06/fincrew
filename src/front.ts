import { Router } from "express";
import { z } from "zod";
import { agents as homeAgents, activities as homeActivities, agentProfiles, budgetCategories, approvalExamples, activityEntries } from "./frontData.js";
import type { BeloClient as Belo } from "./belo.js";

// Vistas con la forma exacta que usa el front. Todo simulado y en memoria: ninguna ruta mueve dinero.
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
const hhmm = () => new Intl.DateTimeFormat("es-CO", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "America/Bogota" }).format(new Date());


const cop = (n: number) => "$" + new Intl.NumberFormat("es-CO").format(n);
const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
// Respuestas del chat con las mismas cifras que muestra el front (categorías, saldo, agentes, aprobaciones).
function frontReply(text: string, s: any): string | null {
  const t = norm(text);
  const cat = s.categories.find((c: any) => t.includes(norm(c.name)) || (c.name === "Suscripciones" && t.includes("suscrip")));
  if (cat) return `${cat.name}: ${cop(cat.spent)} de ${cop(cat.limit)} (${Math.round((cat.spent / cat.limit) * 100)}%).`;
  if (/(gast|presupuesto|categor)/.test(t)) return s.categories.map((c: any) => `${c.name}: ${cop(c.spent)} de ${cop(c.limit)} (${Math.round((c.spent / c.limit) * 100)}%)`).join("; ") + ".";
  if (/(saldo|cuanto tengo|dinero)/.test(t)) return "Saldo total: $8.450.000. Ahorrado: $2.300.000. Disponible: $6.150.000.";
  if (/(pendiente|aprobaci)/.test(t)) { const n = s.approvals.filter((a: any) => a.status === "pending"); return n.length ? `Tienes ${n.length} pendiente(s): ` + n.map((a: any) => `${a.title} ${a.amount}`).join(", ") + ". Nada se mueve sin tu aprobación." : "No tienes aprobaciones pendientes."; }
  if (/(regla|ahorro|ahorrar)/.test(t)) return `Regla de ahorro: separar el ${s.chatRule.percent}% de cada ingreso${s.chatRule.confirmed ? " (confirmada)" : " (sin confirmar)"}. Meta: $400.000 de $1.000.000.`;
  if (/(agente|equipo)/.test(t)) return s.agents.map((a: any) => `${a.name}: ${a.status}`).join("; ") + ".";
  return null;
}

export function frontRouter(belo: Belo) {
  const r = Router();
  const s = {
    agents: clone(agentProfiles) as any[],
    categories: clone(budgetCategories) as any[],
    rules: [
      { id: "saving", icon: "savings", tone: "sage", title: "Ahorrar 20% de cada ingreso", description: "Los agentes separan automáticamente el 20% de cada ingreso.", enabled: true },
      { id: "approval", icon: "payment", tone: "blue", title: "Pedir aprobación sobre $200.000", description: "Te notifican para aprobación en gastos mayores a $200.000 COP.", enabled: true },
      { id: "limit", icon: "budget", tone: "green", title: "Límite mensual", description: "Cada agente tiene un límite de $500.000 COP al mes.", enabled: true },
      { id: "alerts", icon: "bell", tone: "blue", title: "Avisar movimientos inusuales", description: "Te alertan sobre transacciones atípicas o fuera de lo normal.", enabled: true },
    ] as any[],
    approvals: clone(approvalExamples).map((a: any) => ({ ...a, status: "pending" })) as any[],
    history: [
      { title: "Ahorro automático", amount: "$250.000 COP", date: "23 de Nov", decision: "approved" },
      { title: "Pago suscripción Spotify", amount: "$19.900 COP", date: "18 de Nov", decision: "approved" },
      { title: "Transferencia a inversión", amount: "$200.000 COP", date: "12 de Nov", decision: "approved" },
    ] as any[],
    activity: clone(activityEntries) as any[],
    chat: [
      { id: 1, from: "user", text: "Separa el 20% de mis próximos ingresos", time: "09:14" },
      { id: 2, from: "agent", text: "¡Listo, Sofía! Puedo ayudarte con eso. 🐷\nCrearé una regla para separar automáticamente el 20% de cada ingreso que recibas, y lo moveré a tu cuenta de ahorro.", time: "09:14" },
      { id: 3, from: "agent", text: "Así tu dinero se ahorra sin que tengas que hacerlo manualmente, y te acercas más rápido a tus metas. ¿Te parece bien?", time: "09:14" },
    ] as any[],
    chatRule: { percent: 20, confirmed: false },
  };
  const find = (list: any[], key: string, v: string) => list.find((x) => String(x[key]) === v);
  const nf = (res: any) => res.status(404).json({ error: "no encontrado" });

  // Inicio (dashboard.js)
  r.get("/home", (_, res) => res.json({ mode: belo.mode, agents: homeAgents, activities: homeActivities, pendingApprovals: s.approvals.filter((a) => a.status === "pending").length }));

  // Agentes (agentProfiles)
  r.get("/agents", (_, res) => res.json(s.agents));
  r.patch("/agents/:id", (req, res) => {
    const { status } = z.object({ status: z.enum(["Activo", "Pendiente", "Pausado"]) }).parse(req.body);
    const a = find(s.agents, "id", req.params.id); if (!a) return nf(res);
    a.status = status; res.json(a);
  });

  // Presupuesto (budgetCategories + reglas)
  r.get("/budget", (_, res) => res.json({ categories: s.categories, rules: s.rules }));
  r.put("/budget/categories/:name", (req, res) => {
    const { limit } = z.object({ limit: z.number().int().positive() }).parse(req.body);
    const c = find(s.categories, "name", req.params.name); if (!c) return nf(res);
    c.limit = limit; res.json(c);
  });
  r.patch("/budget/rules/:id", (req, res) => {
    const { enabled } = z.object({ enabled: z.boolean() }).parse(req.body);
    const x = find(s.rules, "id", req.params.id); if (!x) return nf(res);
    x.enabled = enabled; res.json(x);
  });

  // Aprobaciones (approvalExamples). Aprobar NO mueve dinero: solo registra la decisión.
  r.get("/approvals", (_, res) => res.json({ pending: s.approvals.filter((a) => a.status === "pending"), history: s.history.slice(0, 10) }));
  const decide = (decision: "approved" | "rejected") => (req: any, res: any) => {
    const a = find(s.approvals, "id", req.params.id); if (!a) return nf(res);
    if (a.status !== "pending") return res.status(409).json({ error: "ya decidida" });
    a.status = decision;
    s.history.unshift({ title: a.title, amount: a.amount, date: "Hoy", decision });
    s.activity.unshift({ id: Date.now(), agent: a.agent, icon: a.agentIcon, tone: a.tone, title: a.title, description: decision === "approved" ? "Aprobaste esta solicitud (simulado, no se movió dinero)." : "Rechazaste esta solicitud.", amount: a.amount, time: `Hoy, ${hhmm()}`, status: decision === "approved" ? "Aprobado" : "Rechazado", category: a.agent.startsWith("Savings") ? "Ahorro" : "Pagos" });
    res.json({ ok: true, id: a.id, status: decision });
  };
  r.post("/approvals/:id/approve", decide("approved"));
  r.post("/approvals/:id/reject", decide("rejected"));

  // Actividad (activityEntries); ?category=Ahorro|Pagos|Auditoría
  r.get("/activity", (req, res) => {
    const c = typeof req.query.category === "string" ? req.query.category : "";
    res.json({
      entries: s.activity.filter((e) => !c || c === "Todo" || e.category === c),
      summary: { month: "Noviembre 2026", total: "$2.850.000", rows: [
        { label: "Ahorro", amount: "$2.850.000 COP", delta: "+18%" }, { label: "Pagos", amount: "$1.240.000 COP", delta: "+5%" },
        { label: "Optimización", amount: "$420.000 COP", delta: "+12%" }, { label: "Revisiones", amount: "24 movimientos", delta: "Todo en orden" }] },
    });
  });

  // Conversación con Savings Agent
  r.get("/chat", (_, res) => res.json({ messages: s.chat, rule: s.chatRule }));
  r.post("/chat", async (req, res) => {
    const { text } = z.object({ text: z.string().min(1).max(500) }).parse(req.body);
    const time = hhmm();
    const user = { id: Date.now(), from: "user", text, time };
    let reply: string;
    reply = frontReply(text, s) ?? "Tomé nota. Puedo contarte tu saldo, tus categorías de presupuesto, tus reglas de ahorro y tus aprobaciones pendientes.";
    const agent = { id: Date.now() + 1, from: "agent", text: reply, time };
    s.chat.push(user, agent);
    res.json({ user, agent });
  });
  r.put("/chat/rule", (req, res) => {
    const b = z.object({ percent: z.number().int().min(1).max(100).optional(), confirmed: z.boolean().optional() }).parse(req.body);
    if (b.percent !== undefined) { s.chatRule.percent = b.percent; if (b.confirmed === undefined) s.chatRule.confirmed = false; }
    if (b.confirmed !== undefined) s.chatRule.confirmed = b.confirmed;
    res.json(s.chatRule);
  });
  return r;
}
