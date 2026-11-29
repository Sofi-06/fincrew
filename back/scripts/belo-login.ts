// Login OAuth (PKCE + registro dinámico, sin secreto) contra Belo. Lo corre la PERSONA en su compu:
//   npm run belo:login            -> solo lectura (por defecto)
//   npm run belo:login -- --write -> además pide permiso para iniciar transferencias
// Abre el navegador, la persona entra con su cuenta de Belo y aprueba. El token queda en .belo-token.json (gitignored).
import http from "node:http";
import crypto from "node:crypto";
import { writeFileSync } from "node:fs";
import { exec } from "node:child_process";

const AS = "https://bifrost.belo.app";
const PORT = 8976;
const REDIRECT = `http://127.0.0.1:${PORT}/callback`;
const READ = ["account:read", "transactions:read", "vaults:read", "transfers:read", "end-users:read"];
const WRITE = ["transfers:initiate"];
const scopes = [...READ, ...(process.argv.includes("--write") ? WRITE : []), "offline_access"].join(" ");
const b64 = (b: Buffer) => b.toString("base64url");

const reg = await (await fetch(`${AS}/oauth/register`, {
  method: "POST", headers: { "content-type": "application/json" },
  body: JSON.stringify({ client_name: "Fincrew", redirect_uris: [REDIRECT], grant_types: ["authorization_code", "refresh_token"], response_types: ["code"], token_endpoint_auth_method: "none" }),
})).json() as { client_id?: string };
if (!reg.client_id) throw new Error("Registro de cliente falló: " + JSON.stringify(reg));

const verifier = b64(crypto.randomBytes(32));
const challenge = b64(crypto.createHash("sha256").update(verifier).digest());
const state = b64(crypto.randomBytes(16));
const url = `${AS}/oauth/authorize?` + new URLSearchParams({ response_type: "code", client_id: reg.client_id, redirect_uri: REDIRECT, scope: scopes, state, code_challenge: challenge, code_challenge_method: "S256", resource: "https://b2b.belo.app" });

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url!, REDIRECT);
  if (u.pathname !== "/callback") { res.writeHead(404).end(); return; }
  if (u.searchParams.get("state") !== state || !u.searchParams.get("code")) { res.writeHead(400).end("state/code inválido"); return; }
  const tok = await (await fetch(`${AS}/oauth/token`, {
    method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "authorization_code", code: u.searchParams.get("code")!, redirect_uri: REDIRECT, client_id: reg.client_id!, code_verifier: verifier }),
  })).json() as any;
  if (!tok.access_token) { res.writeHead(500).end("Error: " + JSON.stringify(tok)); console.error(tok); process.exit(1); }
  writeFileSync(".belo-token.json", JSON.stringify({ client_id: reg.client_id, ...tok, obtained_at: Date.now() }, null, 2), { mode: 0o600 });
  res.end("Listo. Ya puedes cerrar esta pestaña.");
  console.log("Token guardado en .belo-token.json. Scopes:", scopes);
  server.close(); process.exit(0);
});
server.listen(PORT, "127.0.0.1", () => {
  console.log("Abre este link si no se abre solo:\n" + url);
  exec(`${process.platform === "darwin" ? "open" : process.platform === "win32" ? "start \"\"" : "xdg-open"} "${url}"`);
});
