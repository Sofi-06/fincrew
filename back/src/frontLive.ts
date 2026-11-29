import { db } from "./db.js";
import { runSavingsAgent, spendByCategory } from "./agent.js";
import { agentProfiles, budgetCategories } from "./frontData.js";
import type { BeloClient } from "./belo.js";

const cop = (n: number) => "$" + new Intl.NumberFormat("es-CO").format(Math.round(n));
const title = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
const lookAgent = Object.fromEntries(agentProfiles.map((agent) => [agent.id, agent]));
const lookCategory = Object.fromEntries(budgetCategories.map((item) => [item.name.toLowerCase(), item]));

function when(iso?: string) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "America/Bogota" }).format(date);
}

export async function liveSnapshot(belo: BeloClient) {
  const [balances, pots, spent] = await Promise.all([belo.getBalances(), belo.getPots(), spendByCategory(belo)]);
  const rules = db.prepare("SELECT * FROM budget_rules ORDER BY id").all() as any[];
  const proposals = db.prepare("SELECT * FROM proposals ORDER BY id DESC").all() as any[];
  const activity = db.prepare("SELECT * FROM activity ORDER BY id DESC LIMIT 40").all() as any[];
  const agents = db.prepare("SELECT * FROM agents").all() as any[];
  const goal = Number((db.prepare("SELECT value FROM settings WHERE key='monthly_savings_goal'").get() as { value: string } | undefined)?.value ?? 0);
  const peso = balances.find((item) => item.currency === "COP" || item.currency === "COLt") ?? balances[0];
  const available = peso?.amount ?? 0;
  const saved = pots.reduce((sum, pot) => sum + pot.balance, 0);
  return { mode: belo.mode, balances, pots, spent, rules, proposals, activity, agents, goal, available, saved, currency: peso?.currency ?? "COP" };
}

export async function opened(belo: BeloClient) {
  await runSavingsAgent(belo);
  return liveSnapshot(belo);
}

function categoryLook(name: string) {
  return lookCategory[name] ?? { icon: "budget", tone: "blue", color: "blue" };
}

export function categoryCards(snap: Awaited<ReturnType<typeof liveSnapshot>>) {
  return snap.rules.map((rule) => {
    const look = categoryLook(rule.category);
    return {
      name: title(rule.category),
      key: rule.category,
      icon: look.icon,
      tone: look.tone,
      color: look.color,
      spent: snap.spent[rule.category] ?? 0,
      limit: rule.monthly_limit,
    };
  });
}

function potName(snap: Awaited<ReturnType<typeof liveSnapshot>>, id?: string) {
  return snap.pots.find((pot) => pot.id === id)?.name ?? id ?? "la alcancía";
}

export function ruleCards(snap: Awaited<ReturnType<typeof liveSnapshot>>) {
  const fromRules = snap.rules.map((rule) => {
    const look = categoryLook(rule.category);
    const percent = Math.round(rule.alert_at * 100);
    return {
      id: rule.category,
      icon: look.icon,
      tone: look.tone,
      title: `${title(rule.category)}: aviso al ${percent}%`,
      description: `Tope ${cop(rule.monthly_limit)}. Al ${percent}% el agente propone pasar hasta ${cop(rule.max_transfer)} a la alcancía ${potName(snap, rule.target_pot)}.`,
      enabled: rule.alert_at <= 1,
    };
  });
  return [
    ...fromRules,
    { id: "approval", icon: "budget", tone: "green", title: "Nada se mueve sin tu aprobación", description: "El agente solo crea propuestas. Tú apruebas o rechazas.", enabled: true },
    { id: "goal", icon: "bell", tone: "blue", title: "Meta de ahorro del mes", description: `Entre todas las propuestas, el agente no pasa de ${cop(snap.goal)} este mes.`, enabled: snap.goal > 0 },
  ];
}

export function proposalCards(snap: Awaited<ReturnType<typeof liveSnapshot>>) {
  return snap.proposals.map((proposal) => {
    const rule = snap.rules.find((item) => item.category === proposal.category);
    const spent = snap.spent[proposal.category] ?? 0;
    const limit = rule?.monthly_limit ?? 0;
    const percent = limit > 0 ? Math.round((spent / limit) * 100) : 0;
    const status = proposal.status === "pending" ? "pending" : proposal.status === "rejected" ? "rejected" : "approved";
    return {
      id: String(proposal.id),
      title: "Transferencia a ahorro",
      amount: `${cop(proposal.amount)} COP`,
      agent: "Savings Agent",
      agentIcon: "savings",
      icon: "payment",
      tone: "peach",
      reason: `${title(proposal.category)} va en ${percent}% del tope`,
      rule: rule ? `Aviso al ${Math.round(rule.alert_at * 100)}% de ${cop(limit)}. Propuesta máxima ${cop(rule.max_transfer)} hacia la alcancía ${proposal.to_pot_name}.` : proposal.reason,
      time: when(proposal.created_at),
      limit: `${cop(rule?.max_transfer ?? proposal.amount)} COP`,
      account: `Alcancía ${proposal.to_pot_name}`,
      description: proposal.reason,
      status,
      rawStatus: proposal.status,
    };
  });
}

function agentShell(id: string, snap: Awaited<ReturnType<typeof liveSnapshot>>, extra: Record<string, unknown>) {
  const look = lookAgent[id] ?? {};
  const comida = snap.rules.find((rule) => rule.category === "comida");
  const transporte = snap.rules.find((rule) => rule.category === "transporte");
  const viaje = snap.pots.find((pot) => pot.id === comida?.target_pot) ?? snap.pots[0];
  const percent = comida ? Math.round(comida.alert_at * 100) : 80;
  return {
    ...look,
    id,
    alertLabel: comida ? `${percent}% del tope` : "Sin regla",
    alertDetail: comida ? `Comida: aviso al ${percent}% de ${cop(comida.monthly_limit)}. La propuesta máxima es ${cop(comida.max_transfer)} hacia la alcancía ${viaje?.name ?? "destino"}.` : "No hay una regla de comida.",
    capLabel: comida ? `${cop(comida.max_transfer)} COP` : "—",
    capDetail: `Comida propone hasta ${cop(comida?.max_transfer ?? 0)}. Transporte propone hasta ${cop(transporte?.max_transfer ?? 0)}. La meta del mes es ${cop(snap.goal)} entre todas.`,
    destination: viaje ? `Alcancía ${viaje.name}` : "Sin alcancía",
    destinationDetail: viaje ? `El destino es la alcancía ${viaje.name}. Nada se mueve hasta que tú apruebes.` : "No hay alcancía de destino.",
    ...extra,
  };
}

export function agentCards(snap: Awaited<ReturnType<typeof liveSnapshot>>) {
  const enabled = (id: string) => snap.agents.find((agent) => agent.id === id)?.enabled === 1;
  const viaje = snap.pots.find((pot) => pot.id === "pot-viaje") ?? snap.pots[0];
  const comida = snap.rules.find((rule) => rule.category === "comida");
  const subs = snap.spent.suscripciones ?? 0;
  return [
    agentShell("savings", snap, {
      status: enabled("savings") ? "Activo" : "Pendiente",
      description: enabled("savings") ? "Propone apartar plata cuando una categoría pasa el aviso. Tú apruebas." : "El agente de ahorro está pausado.",
      detail: comida ? `Si comida llega al ${Math.round(comida.alert_at * 100)}% de ${cop(comida.monthly_limit)}, propone pasar hasta ${cop(comida.max_transfer)} a la alcancía ${viaje?.name ?? "destino"}. No mueve la plata solo.` : "No hay una regla de comida.",
      metaLabel: viaje ? `Alcancía ${viaje.name}` : "Alcancía",
      metaValue: viaje ? cop(viaje.balance) : "—",
      metaTotal: "",
      progress: null,
    }),
    agentShell("payment", snap, {
      status: enabled("payments") ? "Activo" : "Pendiente",
      description: "Ve suscripciones ya hechas y no programa cobros.",
      metaLabel: subs > 0 ? "Suscripciones ya hechas" : "Estado",
      metaValue: subs > 0 ? cop(subs) : "Sin ejecutar",
      tags: ["Pagos"],
    }),
    agentShell("budget", snap, {
      status: "Pendiente",
      description: "Todavía no organiza el presupuesto por su cuenta.",
      metaLabel: "Estado",
      metaValue: "Sin ejecutar",
    }),
    agentShell("audit", snap, {
      status: "Pendiente",
      description: "Todavía no revisa movimientos por su cuenta.",
      metaLabel: "Estado",
      metaValue: "Sin ejecutar",
    }),
  ];
}

export function homeAgents(snap: Awaited<ReturnType<typeof liveSnapshot>>) {
  return agentCards(snap).map((agent) => ({
    name: agent.name,
    description: agent.id === "savings" ? (agent.status === "Activo" ? "Propone ahorro y espera tu aprobación" : "Agente de ahorro pausado") : agent.description,
    status: agent.status,
    tone: agent.tone,
    icon: agent.icon,
  }));
}

function kindTitle(kind: string) {
  if (kind === "proposal_created") return "Propuesta de ahorro";
  if (kind === "approved") return "Transferencia a ahorro";
  if (kind === "rejected") return "Propuesta rechazada";
  if (kind === "categorized") return "Comercio clasificado";
  if (kind === "failed") return "No se pudo mover";
  return "Revisión";
}

export function activityCards(snap: Awaited<ReturnType<typeof liveSnapshot>>) {
  return snap.activity.map((row) => {
    const payments = row.agent_id === "payments";
    return {
      id: row.id,
      agent: payments ? "Payment Agent" : row.agent_id === "savings" ? "Savings Agent" : "Fincrew",
      icon: payments ? "payment" : row.kind === "categorized" ? "budget" : "savings",
      tone: payments ? "peach" : "sage",
      title: kindTitle(row.kind),
      description: row.message,
      amount: "—",
      time: when(row.ts),
      status: row.kind === "proposal_created" ? "Pendiente" : "Hecho",
      category: payments ? "Pagos" : row.kind === "categorized" ? "Auditoría" : "Ahorro",
    };
  });
}

export function homeActivity(snap: Awaited<ReturnType<typeof liveSnapshot>>) {
  return activityCards(snap).slice(0, 4).map((item) => ({
    id: item.id,
    title: item.title,
    detail: item.description,
    time: item.time,
    tone: item.tone,
    icon: item.icon === "payment" ? "payment" : item.title === "Transferencia a ahorro" ? "down" : "up",
  }));
}

export function monthSummary(snap: Awaited<ReturnType<typeof liveSnapshot>>) {
  const rows = categoryCards(snap).map((item) => ({
    label: item.name,
    amount: `${cop(item.spent)} COP`,
    delta: `${item.limit > 0 ? Math.round((item.spent / item.limit) * 100) : 0}% del tope`,
    icon: item.icon,
    tone: item.tone,
  }));
  for (const [name, amount] of Object.entries(snap.spent)) {
    if (snap.rules.some((rule) => rule.category === name) || amount <= 0) continue;
    const look = categoryLook(name);
    rows.push({ label: title(name), amount: `${cop(amount)} COP`, delta: "Sin tope en las reglas", icon: look.icon, tone: look.tone });
  }
  rows.push({
    label: "Alcancías",
    amount: `${cop(snap.saved)} COP`,
    delta: snap.pots.map((pot) => pot.name).join(" y ") || "Sin alcancías",
    icon: "audit",
    tone: "green",
  });
  const spentTotal = Object.values(snap.spent).reduce((sum, amount) => sum + amount, 0);
  return { month: "Este mes", total: cop(spentTotal), rows };
}

export function auditView(snap: Awaited<ReturnType<typeof liveSnapshot>>) {
  const cards = proposalCards(snap);
  const entries = snap.proposals.map((proposal, index) => {
    const card = cards[index];
    const event = proposal.status === "pending" ? "propuesta" : proposal.status === "rejected" ? "rechazada" : "aprobada";
    return {
      id: String(proposal.id),
      proposalId: proposal.id,
      event,
      by: proposal.status === "pending" ? "agente" : "usuario",
      agent: "Savings Agent",
      title: card.title,
      amount: card.amount,
      reason: proposal.reason,
      rule: card.rule,
      dataSeen: [proposal.reason, `Destino: ${proposal.to_pot_name}`, `Estado: ${proposal.status}`],
      decision: proposal.status,
      movedMoney: proposal.status === "executed",
      at: when(proposal.decided_at || proposal.created_at),
    };
  });
  const count = (event: string) => entries.filter((entry) => entry.event === event).length;
  return {
    entries,
    summary: { proposals: entries.length, approved: count("aprobada"), rejected: count("rechazada"), pending: count("propuesta"), moneyMoved: entries.filter((entry) => entry.movedMoney).length },
    note: "Cada propuesta guarda la razón, el destino y quién decidió. El agente propone; la persona decide.",
  };
}
