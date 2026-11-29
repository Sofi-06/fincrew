import { Router } from "express";
import crypto from "node:crypto";
import { z } from "zod";

// Acceso de la demo: cuentas en memoria (se borran al dormir o reiniciar). No hay datos reales ni correos.
// La cuenta demo es inventada y pública a propósito, para que cualquier juez pueda entrar.
export const DEMO_EMAIL = "demo@fincrew.app";
export const DEMO_PASSWORD = "Demo1234";

type User = { id: number; name: string; email: string; avatarUrl: string | null; hash: string; salt: string };
const hash = (pw: string, salt: string) => crypto.scryptSync(pw, salt, 32).toString("hex");

const users = new Map<string, User>();
const tokens = new Map<string, string>();
let nextId = 1;
const add = (name: string, email: string, pw: string) => {
  const salt = crypto.randomBytes(8).toString("hex");
  const u: User = { id: nextId++, name, email: email.toLowerCase(), avatarUrl: null, salt, hash: hash(pw, salt) };
  users.set(u.email, u); return u;
};
add("Demo Fincrew", DEMO_EMAIL, DEMO_PASSWORD);
const pub = (u: User) => ({ id: u.id, name: u.name, email: u.email, avatarUrl: u.avatarUrl });
const session = (u: User) => { const token = crypto.randomBytes(24).toString("hex"); tokens.set(token, u.email); return { token, user: pub(u) }; };

export function currentUser(req: { headers: { authorization?: string } }): User | null {
  const m = /^Bearer (.+)$/.exec(req.headers.authorization || "");
  const e = m && tokens.get(m[1]);
  return (e && users.get(e)) || null;
}

export function requireAuth(req: any, res: any, next: any) {
  if (!currentUser(req)) return res.status(401).json({ error: "Sesión no válida." });
  next();
}

export function authRouter() {
  const r = Router();

  r.post("/auth/register", (req, res) => {
    const p = z.object({ name: z.string().trim().min(1).max(80), email: z.string().trim().email(), password: z.string().min(6).max(100) }).safeParse(req.body);
    if (!p.success) return res.status(400).json({ error: "Revisa tu nombre, correo y una contraseña de mínimo 6 caracteres." });
    if (users.has(p.data.email.toLowerCase())) return res.status(409).json({ error: "Ese correo ya tiene una cuenta. Inicia sesión." });
    res.status(201).json(session(add(p.data.name, p.data.email, p.data.password)));
  });
  r.post("/auth/login", (req, res) => {
    const email = String(req.body?.email || "").trim().toLowerCase(), pw = String(req.body?.password || "");
    const u = users.get(email);
    if (!u || hash(pw, u.salt) !== u.hash) return res.status(401).json({ error: "Correo o contraseña incorrectos." });
    res.json(session(u));
  });
  r.get("/auth/me", (req, res) => { const u = currentUser(req); return u ? res.json({ user: pub(u) }) : res.status(401).json({ error: "Sesión no válida." }); });
  r.post("/auth/logout", (req, res) => { const m = /^Bearer (.+)$/.exec(req.headers.authorization || ""); if (m) tokens.delete(m[1]); res.json({ ok: true }); });
  r.patch("/auth/profile", (req, res) => {
    const u = currentUser(req); if (!u) return res.status(401).json({ error: "Sesión no válida." });
    const a = req.body?.avatarUrl;
    if (a !== null && (typeof a !== "string" || a.length > 400000)) return res.status(400).json({ error: "Imagen no válida." });
    u.avatarUrl = a; res.json({ user: pub(u) });
  });
  // Demo: no se envían correos.
  r.post("/auth/forgot-password", (_, res) => res.json({ ok: true }));
  r.get("/auth/reset-password/validate", (_, res) => res.status(400).json({ error: "En la demo no se envían correos de recuperación." }));
  r.post("/auth/reset-password", (_, res) => res.status(400).json({ error: "En la demo no se envían correos de recuperación." }));
  return r;
}
