export {};
process.env.DB_PATH = ":memory:";
const { app } = await import("./server.js");
const srv = app.listen(0);
const base = `http://localhost:${(srv.address() as any).port}`;
const j = async (m: string, p: string, b?: unknown) => (await fetch(base + p, { method: m, headers: { "content-type": "application/json" }, body: b ? JSON.stringify(b) : undefined })).json() as Promise<any>;
const ok = (c: boolean, m: string) => { console.log((c ? "OK   " : "FAIL ") + m); if (!c) process.exitCode = 1; };

const home = await j("GET", "/api/home");
ok(home.budget.find((b: any) => b.category === "comida").percent === 93, "comida va en 93%");
const run = await j("POST", "/api/agents/savings/run");
ok(run.created.length === 1, "agente crea 1 propuesta (comida; transporte 65% no alcanza umbral)");
ok((await j("POST", "/api/agents/savings/run")).created.length === 0, "no duplica propuesta");
const pend = await j("GET", "/api/approvals");
ok(pend.length === 1 && pend[0].amount === 50000, "propuesta pendiente de $50.000");
const before = (await j("GET", "/api/home")).balances[0].amount;
ok((await j("POST", `/api/approvals/${pend[0].id}/approve`)).status === "executed", "aprobar ejecuta");
ok(before - (await j("GET", "/api/home")).balances[0].amount === 50000, "saldo bajó 50.000");
ok((await j("POST", `/api/approvals/${pend[0].id}/approve`)).error !== undefined, "no se aprueba dos veces");
ok((await j("GET", "/api/activity"))[0].message.includes("Aprobado por ti"), "actividad registra aprobación");
await j("PUT", "/api/budget/rules", { category: "comida", monthly_limit: 250000, max_transfer: 40000, target_pot: "pot-viaje" });
const r2 = await j("POST", "/api/agents/savings/run");
ok(r2.created.length === 0, "sin duplicar aún en el mismo mes");
console.log((await j("POST", "/api/chat", { text: "cuánto gasté en comida" })).reply);
const fa = await j("GET", "/api/front/approvals");
ok(fa.pending.length === 3 && fa.pending[0].id === "transfer", "front: 3 aprobaciones pendientes");
ok((await j("POST", "/api/front/approvals/transfer/approve")).status === "approved", "front: aprobar transfer");
ok((await j("GET", "/api/front/approvals")).pending.length === 2, "front: quedan 2");
ok((await j("GET", "/api/front/budget")).categories.length === 6, "front: 6 categorias");
ok((await j("GET", "/api/front/agents")).length === 4, "front: 4 agentes");
ok((await j("GET", "/api/front/activity")).entries[0].title === "Transferencia a ahorro", "front: actividad con aprobacion");
ok((await j("POST", "/api/front/chat", { text: "saldo" })).agent.from === "agent", "front: chat");
ok((await j("POST", "/api/front/chat", { text: "cuánto gasté en comida" })).agent.text.startsWith("En Comida llevas $450.000 de $600.000 (75%)"), "front: chat alineado con front");
ok((await j("GET", "/api/front/belo")).connected === false, "front: /belo sin token -> connected:false");
const why = (await j("POST", "/api/front/chat", { text: "por qué me propusiste eso" })).agent.text; console.log(why); ok(why.includes("Regla") || why.includes("regla"), "front: chat explica razón y regla");
{
  const bad = await fetch(base + "/api/front/auth/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: "demo@fincrew.app", password: "mal" }) });
  ok(bad.status === 401, "auth: clave incorrecta -> 401");
  const login = await j("POST", "/api/front/auth/login", { email: "demo@fincrew.app", password: "Demo1234" });
  ok(!!login.token && login.user.email === "demo@fincrew.app", "auth: login demo");
  const me = await (await fetch(base + "/api/front/auth/me", { headers: { authorization: "Bearer " + login.token } })).json() as any;
  ok(me.user.name === "Demo Fincrew", "auth: me");
  const reg = await j("POST", "/api/front/auth/register", { name: "Juez", email: "juez@test.co", password: "secreto1" });
  ok(!!reg.token, "auth: registro");
}
{
  const au = await j("GET", "/api/front/audit");
  ok(au.summary.proposals === 3 && au.summary.moneyMoved === 0 && au.entries[0].dataSeen.length > 0, "audit: 3 propuestas con datos vistos");
  const lim = await j("GET", "/api/front/limits");
  ok(lim.humanApproval === true && lim.cannot.length > 0 && lim.belo.canMoveMoney === false, "limits: no mueve dinero");
  await j("POST", "/api/front/approvals/shopping/reject");
  const au2 = await j("GET", "/api/front/audit");
  ok(au2.entries[0].event === "rechazada" && au2.entries[0].by === "usuario" && au2.summary.rejected === 1, "audit: registra decisión humana");
}
srv.close();
