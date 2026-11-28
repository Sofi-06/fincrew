// Adapter between the agent and Belo. The agent only talks to the BeloClient interface.
// MockBelo: simulated data (allowed by the challenge). McpBelo: real MCP at https://b2b.belo.app/mcp.

import { existsSync, readFileSync } from "node:fs";
const TOKEN_FILE = process.env.BELO_TOKEN_FILE ?? ".belo-token.json";

export type Balance = { currency: string; amount: number };
export type Tx = { id: string; date: string; description: string; category: string; amount: number; currency: string }; // amount > 0 = spent
export type Pot = { id: string; name: string; currency: string; balance: number };
export type TransferResult =
  | { status: "executed"; reference: string }
  | { status: "needs_user_code"; reference: string; message: string }; // Belo asks the person for an email code

export interface BeloClient {
  readonly mode: "mock" | "mcp";
  getBalances(): Promise<Balance[]>;
  getTransactions(sinceISO: string): Promise<Tx[]>;
  getPots(): Promise<Pot[]>;
  transferToPot(potId: string, amount: number, currency: string): Promise<TransferResult>;
}

export class MockBelo implements BeloClient {
  readonly mode = "mock" as const;
  private balance = 1_250_000;
  private pots: Pot[] = [
    { id: "pot-viaje", name: "Viaje", currency: "COP", balance: 200_000 },
    { id: "pot-emergencia", name: "Emergencias", currency: "COP", balance: 500_000 },
  ];
  async getBalances() { return [{ currency: "COP", amount: this.balance }]; }
  async getPots() { return this.pots.map((p) => ({ ...p })); }
  async getTransactions(sinceISO: string): Promise<Tx[]> {
    const d = new Date();
    const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const rows: [string, string, string, number][] = [
      ["01", "Éxito supermercado", "comida", 120_000],
      ["04", "Restaurante El Fogón", "comida", 65_000],
      ["09", "Rappi", "comida", 48_000],
      ["13", "Domicilio pizza", "comida", 47_000],
      ["03", "Transmilenio recarga", "transporte", 60_000],
      ["11", "Uber", "transporte", 38_000],
      ["07", "Netflix", "suscripciones", 38_900],
    ];
    return rows
      .map(([day, description, category, amount], i) => ({ id: `tx-${i + 1}`, date: `${ym}-${day}`, description, category, amount, currency: "COP" }))
      .filter((t) => t.date >= sinceISO.slice(0, 10));
  }
  async transferToPot(potId: string, amount: number, currency: string): Promise<TransferResult> {
    const pot = this.pots.find((p) => p.id === potId);
    if (!pot) throw new Error(`Alcancía ${potId} no existe`);
    if (currency !== "COP") throw new Error("Solo COP en modo simulado");
    if (amount > this.balance) throw new Error("Saldo insuficiente");
    this.balance -= amount;
    pot.balance += amount;
    return { status: "executed", reference: `mock-${Date.now()}` };
  }
}

// Real MCP adapter (Belo, https://b2b.belo.app/mcp). The connection Dani authorized exposes 11 READ-ONLY tools:
// belo_get_balances, belo_list_transactions, belo_get_transaction, belo_get_deposit_addresses, belo_get_transfer_networks,
// belo_list_contacts, belo_get_contact, belo_list_vaults, belo_get_vault, belo_find_pix_recipient, belo_get_pix_payout_price.
// No tool moves money, so transferToPot never calls Belo: the approved proposal waits for the person to execute it in the Belo app.
// Response shapes were only seen as human-readable summaries, so parsing below is defensive (several field-name variants).
// Verify with `npm run belo:tools` and a real call once the token exists.
export class McpBelo implements BeloClient {
  readonly mode = "mcp" as const;
  private id = 0;
  private session: string | null = null;
  private ready = false;
  constructor(private url = process.env.BELO_MCP_URL ?? "https://b2b.belo.app/mcp", private token = process.env.BELO_MCP_TOKEN ?? "") {
    if (!this.token && existsSync(TOKEN_FILE)) this.token = JSON.parse(readFileSync(TOKEN_FILE, "utf8")).access_token ?? "";
    if (!this.token) throw new Error("Sin token de Belo: corre `npm run belo:login` (o define BELO_MCP_TOKEN)");
  }
  private async post(body: unknown) {
    const res = await fetch(this.url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
        authorization: `Bearer ${this.token}`,
        ...(this.session ? { "mcp-session-id": this.session } : {}),
      },
      body: JSON.stringify(body),
    });
    const sid = res.headers.get("mcp-session-id");
    if (sid) this.session = sid;
    if (!res.ok) throw new Error(`MCP -> HTTP ${res.status}`);
    const text = await res.text();
    if (!text.trim()) return null;
    const dataLine = text.split("\n").find((l) => l.startsWith("data:"));
    const json = JSON.parse(dataLine ? dataLine.slice(5) : text);
    if (json.error) throw new Error(`MCP error: ${json.error.message}`);
    return json.result;
  }
  private async init() {
    if (this.ready) return;
    await this.post({ jsonrpc: "2.0", id: ++this.id, method: "initialize", params: { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "fincrew", version: "0.1.0" } } });
    await this.post({ jsonrpc: "2.0", method: "notifications/initialized" });
    this.ready = true;
  }
  private async rpc(method: string, params: unknown) {
    await this.init();
    return this.post({ jsonrpc: "2.0", id: ++this.id, method, params });
  }
  private async call(name: string, args: Record<string, unknown> = {}): Promise<any> {
    const r = await this.rpc("tools/call", { name, arguments: args });
    if (r?.isError) throw new Error(`Belo ${name}: ${r.content?.[0]?.text ?? "error"}`);
    if (r?.structuredContent) return r.structuredContent;
    const t = r?.content?.find((c: { type: string }) => c.type === "text")?.text;
    try { return t ? JSON.parse(t) : r; } catch { return { text: t }; }
  }
  listTools() { return this.rpc("tools/list", {}); }

  private list(x: any, ...keys: string[]): any[] {
    if (Array.isArray(x)) return x;
    for (const k of [...keys, "data", "items", "results"]) if (Array.isArray(x?.[k])) return x[k];
    return [];
  }
  async getBalances(): Promise<Balance[]> {
    const r = await this.call("belo_get_balances");
    return this.list(r, "balances").map((b) => ({
      currency: String(b.currency ?? b.symbol ?? b.code ?? "").toUpperCase(),
      amount: Number(b.available ?? b.amount ?? b.balance ?? 0),
    }));
  }
  async getTransactions(sinceISO: string): Promise<Tx[]> {
    const r = await this.call("belo_list_transactions", { from: sinceISO, start_date: sinceISO });
    return this.list(r, "transactions").map((t, i) => ({
      id: String(t.id ?? t.transaction_id ?? i),
      date: String(t.created_at ?? t.date ?? t.timestamp ?? "").slice(0, 10),
      description: String(t.description ?? t.counterparty ?? t.type ?? ""),
      // Belo has no budget categories: use its own category/type, or "otros". Map to budget categories by keyword if needed.
      category: String(t.category ?? t.type ?? "otros").toLowerCase(),
      amount: Math.abs(Number(t.amount ?? 0)),
      currency: String(t.currency ?? "").toUpperCase(),
    }));
  }
  async getPots(): Promise<Pot[]> {
    const r = await this.call("belo_list_vaults");
    return this.list(r, "vaults").map((v) => ({
      id: String(v.id ?? v.vault_id ?? v.name),
      name: String(v.name ?? v.currency ?? v.id),
      currency: String(v.currency ?? "").toUpperCase(),
      balance: Number(v.balance ?? v.amount ?? 0),
    }));
  }
  async transferToPot(_potId: string, _amount: number, _currency: string): Promise<TransferResult> {
    // This Belo connection is read-only: no transfer tool exists. Never fake an execution.
    return { status: "needs_user_code", reference: "manual", message: "Aprobada. Esta conexión de Belo es solo de lectura: haz el movimiento tú en la app de Belo (te llega un código al correo)." };
  }
}

export function makeBelo(): BeloClient {
  return process.env.BELO_MODE === "mcp" ? new McpBelo() : new MockBelo();
}
