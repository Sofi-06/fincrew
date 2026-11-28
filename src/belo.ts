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

// Real MCP adapter. Needs OAuth (dynamic client registration, no secret) done by the person:
// the access token is provided via BELO_MCP_TOKEN. Tool names must be confirmed against the
// MCP's tool list (tools/list) once access exists; mapped below by name lookup.
export class McpBelo implements BeloClient {
  readonly mode = "mcp" as const;
  private id = 0;
  constructor(private url = process.env.BELO_MCP_URL ?? "https://b2b.belo.app/mcp", private token = process.env.BELO_MCP_TOKEN ?? "") {
    if (!this.token && existsSync(TOKEN_FILE)) this.token = JSON.parse(readFileSync(TOKEN_FILE, "utf8")).access_token ?? "";
    if (!this.token) throw new Error("Sin token de Belo: corre `npm run belo:login` (o define BELO_MCP_TOKEN)");
  }
  private async rpc(method: string, params: unknown) {
    const res = await fetch(this.url, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json, text/event-stream", authorization: `Bearer ${this.token}` },
      body: JSON.stringify({ jsonrpc: "2.0", id: ++this.id, method, params }),
    });
    if (!res.ok) throw new Error(`MCP ${method} -> HTTP ${res.status}`);
    const text = await res.text();
    const line = text.startsWith("event:") || text.includes("\ndata:") ? text.split("\n").find((l) => l.startsWith("data:"))!.slice(5) : text;
    const json = JSON.parse(line);
    if (json.error) throw new Error(`MCP error: ${json.error.message}`);
    return json.result;
  }
  private async call(name: string, args: Record<string, unknown> = {}) {
    const r = await this.rpc("tools/call", { name, arguments: args });
    const t = r.content?.find((c: { type: string }) => c.type === "text")?.text;
    return t ? JSON.parse(t) : r;
  }
  listTools() { return this.rpc("tools/list", {}); }
  // TODO(access): confirm tool names/shapes from tools/list and map responses below.
  async getBalances(): Promise<Balance[]> { return this.call("get_balances"); }
  async getTransactions(sinceISO: string): Promise<Tx[]> { return this.call("get_transactions", { since: sinceISO }); }
  async getPots(): Promise<Pot[]> { return this.call("get_pots"); }
  async transferToPot(potId: string, amount: number, currency: string): Promise<TransferResult> {
    const r = await this.call("transfer", { to: potId, amount, currency });
    return { status: "needs_user_code", reference: String(r.id ?? r.reference ?? ""), message: "Belo envió un código a tu correo para confirmar." };
  }
}

export function makeBelo(): BeloClient {
  return process.env.BELO_MODE === "mcp" ? new McpBelo() : new MockBelo();
}
