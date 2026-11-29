import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { agentProfiles, approvalExamples, budgetCategories } from "../src/data/finance.js";

const page = (name) => readFileSync(new URL(`../src/pages/${name}`, import.meta.url), "utf8");

test("comida y transporte coinciden con el agente", () => {
  const comida = budgetCategories.find((item) => item.name === "Comida");
  const transporte = budgetCategories.find((item) => item.name === "Transporte");
  assert.equal(comida.spent, 280000);
  assert.equal(comida.limit, 300000);
  assert.equal(transporte.spent, 98000);
  assert.equal(transporte.limit, 150000);
});

test("la propuesta visible es de 50.000 hacia Viaje, no el 20% de un ingreso", () => {
  assert.equal(approvalExamples[0].amount, "$50.000 COP");
  assert.match(approvalExamples[0].rule, /80%/);
  assert.equal(approvalExamples[0].account, "Alcancía Viaje");
  assert.doesNotMatch(approvalExamples[0].description, /20%/);
});

test("solo el agente de ahorro figura como activo", () => {
  assert.deepEqual(agentProfiles.filter((agent) => agent.status === "Activo").map((agent) => agent.id), ["savings"]);
});

test("la pantalla no repite las cifras viejas ni un conteo fijo de agentes", () => {
  const home = page("Home/Home.jsx");
  const agents = page("Agentes/Agentes.jsx");
  const activity = page("Actividad/Actividad.jsx");
  const chat = page("ChatAgente/ChatAgente.jsx");
  assert.equal(home.includes("8.450.000"), false);
  assert.equal(home.includes("/api/front/home"), true);
  assert.equal(agents.includes("3 agentes activos"), false);
  assert.equal(agents.includes("agent.status === 'Activo'"), true);
  assert.equal(agents.includes("selected.id === 'savings'"), true);
  assert.equal(activity.includes("2.850.000"), false);
  assert.equal(activity.includes("/api/front/activity"), true);
  assert.equal(chat.includes("lo moveré"), false);
  assert.equal(chat.includes("$400.000 / $1.000.000"), false);
  assert.equal(chat.includes("useState(80)"), true);
  assert.equal(chat.includes("/api/front/chat"), true);
  const classify = page("Categorizar/Categorizar.jsx");
  assert.equal(classify.includes("comida"), true);
  assert.equal(classify.includes("transporte"), true);
  assert.equal(classify.includes("suscripciones"), true);
  assert.equal(classify.includes("/api/merchants/categorize"), true);
});
