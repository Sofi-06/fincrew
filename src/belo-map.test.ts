import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { McpBelo, mapBalance, mapTransaction, mapVault, sameCurrency, toBeloFrom } from "./belo.js";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  delete process.env.BELO_MCP_TOKEN;
});

test("la fecha del mes se manda como instante completo", () => {
  assert.equal(toBeloFrom("2026-11-01"), "2026-11-01T00:00:00.000Z");
  assert.equal(toBeloFrom("2026-11-01T05:00:00.000Z"), "2026-11-01T05:00:00.000Z");
});

test("el saldo lee currencyCode y available como string", () => {
  assert.deepEqual(mapBalance({ currencyCode: "COLt", available: "0" }), { currency: "COLt", amount: 0 });
  assert.deepEqual(mapBalance({ currencyCode: "USDT", available: "1500.50" }), { currency: "USDT", amount: 1500.5 });
});

test("COP y COLt son la misma moneda", () => {
  assert.equal(sameCurrency("COP", "COLt"), true);
  assert.equal(sameCurrency("USDT", "BTC"), false);
});

test("un depósito, un swap o una transferencia sin débito no son gasto, y el tipo no es la categoría", () => {
  assert.equal(mapTransaction({ id: "1", type: "deposit", amount: "100", description: "Rappi", created_at: "2026-11-01T00:00:00.000Z" }), null);
  assert.equal(mapTransaction({ id: "2", type: "swap", amount: "100", description: "USDT/ARGt" }), null);
  assert.equal(mapTransaction({ id: "3", type: "transfer", amount: "40", description: "Rappi" }), null);
  const spent = mapTransaction({ id: "4", type: "withdrawal", amount: "48000", description: "Rappi", currencyCode: "COLt", created_at: "2026-11-09T12:00:00.000Z" });
  assert.equal(spent?.category, "");
  assert.equal(spent?.suggestion, "comida");
  assert.equal(spent?.movementType, "withdrawal");
  assert.equal(spent?.amount, 48000);
  assert.equal(spent?.currency, "COLt");
  const named = mapTransaction({ id: "7", type: "withdrawal", amount: "10", description: "Uber", category: "comida" });
  assert.equal(named?.category, "comida");
  assert.equal(named?.suggestion, "transporte");
  const pix = mapTransaction({ id: "5", type: "pix_payout", amount: "10", description: "alguien", category: "pix_payout" });
  assert.equal(pix?.category, "");
  const debit = mapTransaction({ id: "6", type: "transfer", amount: "20", description: "Uber", receipt: { debits: [{ amount: "20" }], counterparty: { name: "Uber" } } });
  assert.equal(debit?.category, "");
  assert.equal(debit?.suggestion, "transporte");
  assert.equal(debit?.description, "Uber");
});

test("la alcancía toma el nombre desde details", () => {
  assert.deepEqual(mapVault({ id: "1295", details: { name: "Viaje" }, currencyCode: "COLt", balance: "200000" }), {
    id: "1295", name: "Viaje", currency: "COLt", balance: 200000,
  });
});

test("la llamada real manda from con hora y descarta lo que no es gasto", async () => {
  const seen: any[] = [];
  process.env.BELO_MCP_TOKEN = "test-token";
  globalThis.fetch = async (_url, init) => {
    const body = JSON.parse(String(init?.body));
    if (body.method === "initialize") return Response.json({ result: {} });
    if (body.method === "notifications/initialized") return new Response("");
    seen.push(body.params);
    return Response.json({ result: { structuredContent: { data: [
      { id: "d", type: "deposit", amount: "500", description: "Nomina", created_at: "2026-11-02T00:00:00.000Z" },
      { id: "w", type: "withdrawal", amount: "48000", description: "Rappi", currencyCode: "COLt", created_at: "2026-11-09T00:00:00.000Z" },
    ] } } });
  };
  const txs = await new McpBelo().getTransactions("2026-11-01");
  assert.equal(seen[0].name, "belo_list_transactions");
  assert.equal(seen[0].arguments.from, "2026-11-01T00:00:00.000Z");
  assert.equal(seen[0].arguments.start_date, undefined);
  assert.equal(txs.length, 1);
  assert.equal(txs[0].category, "");
  assert.equal(txs[0].suggestion, "comida");
  assert.equal(txs[0].description, "Rappi");
});
