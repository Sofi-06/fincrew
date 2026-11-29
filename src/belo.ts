// Adapter between the agent and Belo. The agent only talks to the BeloClient interface.
// MockBelo: simulated data (allowed by the challenge). McpBelo: real MCP at https://b2b.belo.app/mcp.

import { existsSync, readFileSync } from "node:fs";
const TOKEN_FILE = process.env.BELO_TOKEN_FILE ?? ".belo-token.json";

export type Balance = { currency: string; amount: number };
export type Tx = {
  id: string
  date: string
  description: string
  category: string // budget category only when the movement already brings one
  amount: number
  currency: string
  movementType?: string
  suggestion?: string // hint from the merchant name; it does not classify by itself
}
export type Pot = { id: string; name: string; currency: string; balance: number };
export type TransferResult =
  | { status: "executed"; reference: string }
  | { status: "needs_user_code"; reference: string; message: string };

// Belo names local pesos as tokens (COLt), not as COP. Comparison uses the token code.
const FIAT_ALIAS: Record<string, string> = {
  COP: "COLT", ARS: "ARGT", BRL: "BRAT", MXN: "MEXT", CLP: "CHLT", BOB: "BOLT", PEN: "PERT",
};
const TX_TYPES = new Set(["deposit", "withdrawal", "swap", "transfer", "pix_payout"]);
const NOT_SPEND = new Set(["deposit", "swap"]);
const MERCHANT_CATEGORY: [RegExp, string][] = [
  [/rappi|éxito|exito|restaurante|supermercado|pizza|fog[oó]n|domicilio/i, "comida"],
  [/uber|didi|cabify|transmilenio|indriver/i, "transporte"],
  [/netflix|spotify|disney|hbo|youtube/i, "suscripciones"],
  [/avianca|booking|latam|hotel/i, "viajes"],
];

export function canonicalCurrency(code: string): string {
  const u = code.trim().toUpperCase();
  return FIAT_ALIAS[u] ?? u;
}

export function sameCurrency(a: string, b: string): boolean {
  return canonicalCurrency(a) === canonicalCurrency(b);
}

export function parseMoney(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const n = Number(value);
    if (Number.isFinite(n)) return n;
  }
  return 0;
}

// belo_list_transactions rejects a bare date. "2026-11-01" has to become a full instant.
export function toBeloFrom(since: string): string {
  const s = since.trim();
  if (s.includes("T")) return s;
  return `${s.slice(0, 10)}T00:00:00.000Z`;
}

export function explicitCategory(value: unknown): string {
  const given = String(value ?? "").trim().toLowerCase();
  if (!given || TX_TYPES.has(given) || given === "otros" || given === "sin_clasificar") return "";
  return given;
}

export function suggestCategory(description: string): string {
  for (const [re, category] of MERCHANT_CATEGORY) if (re.test(description)) return category;
  return "";
}

export function merchantKey(name: string): string {
  return name.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

// A deposit or a swap is not spending. A transfer counts only when the receipt shows money leaving.
export function isBudgetSpend(type: string, debits: unknown): boolean {
  const t = type.toLowerCase();
  if (!t) return true;
  if (NOT_SPEND.has(t)) return false;
  if (t === "withdrawal" || t === "pix_payout") return true;
  if (t === "transfer") return Array.isArray(debits) && debits.length > 0;
  return false;
}

export function mapBalance(b: any): Balance {
  return {
    currency: String(b.currencyCode ?? b.currency ?? b.symbol ?? b.code ?? ""),
    amount: parseMoney(b.available ?? b.amount ?? b.balance ?? 0),
  };
}

export function mapTransaction(t: any, index = 0): Tx | null {
  const receipt = t.receipt ?? {};
  const who = receipt.counterparty;
  const description = String(t.description ?? (typeof who === "string" ? who : who?.name) ?? t.counterparty ?? "");
  const type = String(t.type ?? "");
  const debits = receipt.debits ?? t.debits;
  if (!isBudgetSpend(type, debits)) return null;
  const amount = Math.abs(parseMoney(t.amount ?? receipt.netAmount ?? 0));
  if (amount === 0) return null;
  return {
    id: String(t.id ?? t.transaction_id ?? index),
    date: String(t.created_at ?? t.date ?? t.timestamp ?? "").slice(0, 10),
    description,
    category: explicitCategory(t.category),
    suggestion: suggestCategory(description),
    movementType: type.toLowerCase(),
    amount,
    currency: String(t.currencyCode ?? t.currency ?? receipt.currency ?? ""),
  };
}

export function mapVault(v: any): Pot {
  const details = v.details ?? {};
  return {
    id: String(v.id ?? v.vault_id ?? ""),
    name: String(details.name ?? v.name ?? v.id ?? ""),
    currency: String(v.currencyCode ?? details.currencyCode ?? v.currency ?? ""),
    balance: parseMoney(v.balance ?? v.amount ?? 0),
  };
}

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
      ["18", "Farmatodo", "", 22_000],
    ];
    return rows
      .map(([day, description, category, amount], i) => ({
        id: `tx-${i + 1}`, date: `${ym}-${day}`, description, category, amount, currency: "COP",
        movementType: "withdrawal", suggestion: suggestCategory(description),
      }))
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
    return this.list(r, "balances").map(mapBalance);
  }
  async getTransactions(sinceISO: string): Promise<Tx[]> {
    const from = toBeloFrom(sinceISO);
    const r = await this.call("belo_list_transactions", { from });
    return this.list(r, "transactions").map(mapTransaction).filter((t): t is Tx => t !== null);
  }
  async getPots(): Promise<Pot[]> {
    const r = await this.call("belo_list_vaults");
    return this.list(r, "vaults").map(mapVault);
  }
  async transferToPot(_potId: string, _amount: number, _currency: string): Promise<TransferResult> {
    // Vault deposits are not a tool on this server. Never fake an execution or an email code.
    return { status: "needs_user_code", reference: "manual", message: "Aprobada en Fincrew. Esta conexión no puede mover plata a una alcancía. Queda pendiente para que la hagas en la app de Belo." };
  }
}

export function makeBelo(): BeloClient {
  return process.env.BELO_MODE === "mcp" ? new McpBelo() : new MockBelo();
}
