// Lista las tools reales del MCP (para confirmar nombres y mapear McpBelo). Requiere .belo-token.json.
import { McpBelo } from "../src/belo.js";
const m = new McpBelo();
const r = await m.listTools();
for (const t of r.tools) console.log(`- ${t.name}: ${(t.description ?? "").slice(0, 120)}\n  ${JSON.stringify(t.inputSchema?.properties ?? {})}`);
