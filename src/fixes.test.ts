import assert from "node:assert/strict";
import { after, test } from "node:test";
import type { BeloClient } from "./belo.js";

process.env.DB_PATH = ":memory:";
process.env.BELO_MODE = "mock";

const { app } = await import("./server.js");
const { approveProposal, runSavingsAgent } = await import("./agent.js");

const server = app.listen(0);
const base = `http://127.0.0.1:${(server.address() as any).port}`;
let token = "";

after(() => server.close());

async function j(method: string, path: string, body?: unknown, auth = true) {
  const res = await fetch(base + path, {
    method,
    headers: { "content-type": "application/json", ...(auth && token ? { authorization: "Bearer " + token } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json };
}

function fake(over: Partial<BeloClient>): BeloClient {
  return {
    mode: "mock",
    getBalances: async () => [{ currency: "COP", amount: 0 }],
    getTransactions: async () => [],
    getPots: async () => [{ id: "pot-viaje", name: "Viaje", currency: "COP", balance: 0 }],
    transferToPot: async () => { throw new Error("no debió transferir"); },
    ...over,
  };
}

test("los bugs del agente, del saldo y de las cifras quedan cubiertos", async () => {
  const login = await j("POST", "/api/front/auth/login", { email: "demo@fincrew.app", password: "Demo1234" }, false);
  assert.equal(login.status, 200);
  token = login.json.token;

  const noAuth = await j("POST", "/api/approvals/1/approve", undefined, false);
  assert.equal(noAuth.status, 401);

  const home = await j("GET", "/api/home", undefined, false);
  const comida = home.json.budget.find((b: { category: string }) => b.category === "comida");
  assert.equal(comida.spent, 280000);
  assert.equal(comida.percent, 93);
  assert.equal(home.json.balances[0].currency, "COP");
  assert.equal(home.json.balances[0].amount, 1_250_000);

  const sobreComida = await j("POST", "/api/chat", { text: "cuánto tengo en comida" });
  assert.match(sobreComida.json.reply, /^comida:/);
  assert.match(sobreComida.json.reply, /280\.000 de \$300\.000 \(93%\)/);
  assert.doesNotMatch(sobreComida.json.reply, /disponibles/);

  const saldo = await j("POST", "/api/chat", { text: "cuánto tengo" });
  assert.match(saldo.json.reply, /1\.250\.000 COP/);

  const run = await j("POST", "/api/agents/savings/run");
  assert.equal(run.json.created.length, 1);
  const pend = await j("GET", "/api/approvals?status=pending", undefined, false);
  assert.equal(pend.json[0].amount, 50000);
  const id = pend.json[0].id;

  const failed = await approveProposal(fake({
    getBalances: async () => [{ currency: "BTC", amount: 999999 }],
  }), id);
  assert.equal(failed.status, "failed");
  assert.match(failed.message ?? "", /insuficiente/);

  const otra = await j("POST", "/api/agents/savings/run");
  assert.equal(otra.json.created.length, 1);
  const pend2 = await j("GET", "/api/approvals?status=pending", undefined, false);
  const approved = await approveProposal(fake({
    mode: "mcp",
    getBalances: async () => [{ currency: "BTC", amount: 0 }, { currency: "COLt", amount: 80000 }],
    transferToPot: async () => ({ status: "needs_user_code", reference: "manual", message: "Aprobada en Fincrew. Esta conexión no puede mover plata a una alcancía. Queda pendiente para que la hagas en la app de Belo." }),
  }), pend2.json[0].id);
  assert.equal(approved.status, "approved");
  assert.doesNotMatch(approved.message ?? "", /código/);
  const activity = await j("GET", "/api/activity", undefined, false);
  assert.equal(activity.json.some((row: { message: string }) => /código que Belo te envió/.test(row.message)), false);

  await j("PUT", "/api/budget/rules", { category: "viajes", monthly_limit: 100000, alert_at: 0.5, max_transfer: 10000, target_pot: "no-existe" });
  const missed = await runSavingsAgent(fake({
    getTransactions: async () => [{ id: "1", date: "2026-11-02", description: "Avianca", category: "viajes", amount: 80000, currency: "COP" }],
  }));
  assert.deepEqual(missed.created, []);
  assert.match(missed.notes.join(" "), /no encontré la alcancía no-existe/);
  assert.doesNotMatch(missed.notes.join(" "), /todo dentro del presupuesto/);

  await j("PUT", "/api/budget/savings-goal", { amount: 60000 });
  await j("PUT", "/api/budget/rules", { category: "comidaextra", monthly_limit: 1000, alert_at: 0.5, max_transfer: 50000, target_pot: "pot-viaje" });
  const capped = await runSavingsAgent(fake({
    getTransactions: async () => [{ id: "2", date: "2026-11-03", description: "x", category: "comidaextra", amount: 900, currency: "COP" }],
  }));
  assert.equal(capped.created.length, 1);
  const all = await j("GET", "/api/approvals?status=all", undefined, false);
  const extra = all.json.find((p: { category: string }) => p.category === "comidaextra");
  assert.equal(extra.amount, 10000);

  await j("PATCH", "/api/agents/payments", { enabled: true });
  const pay = await j("POST", "/api/agents/payments/run");
  assert.deepEqual(pay.json.created, []);
  assert.match(pay.json.message, /38\.900/);
  assert.match(pay.json.message, /no propuse nada/);

  const pending = await j("GET", "/api/merchants/pending", undefined, false);
  const farmatodo = pending.json.merchants.find((item: { label: string }) => item.label === "Farmatodo");
  assert.ok(farmatodo);
  assert.equal(farmatodo.suggestion, "");
  assert.equal(farmatodo.movements[0].movementType, "withdrawal");
  assert.equal(farmatodo.movements[0].currency, "COP");
  assert.equal(home.json.budget.find((item: { category: string }) => item.category === "comida").spent, 280000);

  const saved = await j("POST", "/api/merchants/categorize", { merchant: "Farmatodo", category: "comida", suggestion: "" });
  assert.equal(saved.json.category, "comida");
  assert.equal(saved.json.decidedBy, "demo@fincrew.app");
  assert.equal(saved.json.movements[0].description, "Farmatodo");
  const after = await j("GET", "/api/home", undefined, false);
  assert.equal(after.json.budget.find((item: { category: string }) => item.category === "comida").spent, 302000);
  const trail = await j("GET", "/api/merchants", undefined, false);
  const assigned = trail.json.assigned.find((item: { merchant: string }) => item.merchant === "farmatodo");
  assert.equal(assigned.category, "comida");
  assert.equal(assigned.decided_by, "demo@fincrew.app");
  assert.equal(assigned.movements.length, 1);

  const front = await j("POST", "/api/front/chat", { text: "cuánto gasté en comida" }, false);
  assert.match(front.json.agent.text, /302\.000 de \$300\.000 \(101%\)/);
  const frontHome = await j("GET", "/api/front/budget", undefined, false);
  const frontComida = frontHome.json.categories.find((c: { name: string }) => c.name === "Comida");
  const comidaAhora = after.json.budget.find((item: { category: string }) => item.category === "comida");
  assert.equal(frontComida.spent, comidaAhora.spent);
  assert.equal(frontComida.limit, comidaAhora.limit);
});
