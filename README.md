# Fincrew

El agente de presupuesto y ahorro del reto de banca agéntica (30X x Makers, Belo). Vigila el gasto de comida y transporte. Si una categoría se acerca al tope, propone apartar plata hacia una alcancía. La persona aprueba o rechaza. Sin ese sí, no se mueve nada.

Las pantallas que usa la persona están en el otro proyecto, BancaAgentica-front. Las fotos de inicio, presupuesto, aprobaciones, chat y categorizar están en el README de ese proyecto. La versión de teléfono está en `fincrew_movil`.

## Demo para el jurado
- Front: https://fincrew-app.onrender.com
- Backend: https://fincrew-b4u7.onrender.com (despertarlo: abrir https://fincrew-b4u7.onrender.com/health)

Cómo entrar (3 pasos):
1. Abre el backend en `/health` y espera el `{"ok":true...}` (el plan gratis se duerme: el primer arranque tarda ~50 s).
2. Abre el front e inicia sesión con la cuenta demo: `demo@fincrew.app` / `Demo1234` (o crea una cuenta con cualquier correo en "Crear cuenta").
3. Recorre Inicio, Presupuesto, Aprobaciones y el chat; aprueba o rechaza una propuesta del agente.

Aviso: los datos financieros de la demo son simulados y compartidos entre las cuentas. Los usuarios y las sesiones se guardan en SQLite (`DB_PATH`); su persistencia depende de que el servidor conserve ese archivo. La cuenta demo es inventada. Nada mueve dinero real: el agente solo crea propuestas y la conexión con Belo (MCP) es de solo lectura. No hay credenciales privadas en el repo.

## Qué lo hace distinto (banca agéntica con control humano)
- Auditoría con el porqué: `GET /api/front/audit`. Cada propuesta guarda la regla que la activó, los datos que vio y quién decidió. Al aprobar o rechazar queda la decisión de la persona. `moneyMoved` cuenta cuántas propuestas llegaron a ejecutarse.
- Límites del agente: `GET /api/front/limits`. Qué puede hacer (leer, calcular, proponer), qué no (mover dinero sin aprobación, aprobar sus propias propuestas, pasar tus topes) y los topes por propuesta y por mes.
- Belo real por MCP, solo lectura: `GET /api/front/belo` lee saldos, alcancías y movimientos en vivo cuando hay un token local (`npm run belo:login` en el computador de la persona). Sin token responde `{"connected":false}`. El demo público no lleva token y es 100% simulado.

## Correr
    npm install
    npm run dev          # :3000, Belo simulado
    npm run smoke        # prueba de punta a punta en memoria
    npm run auth:smoke   # registro, login y recuperación con SMTP de prueba

Variables: PORT, DB_PATH, CORS_ORIGIN, BELO_MODE=mock|mcp, BELO_MCP_URL, BELO_MCP_TOKEN (solo modo mcp; nunca en el repo).

El registro y las sesiones funcionan sin correo. Para habilitar "Olvidé mi contraseña", configura `FRONTEND_URL`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` y `MAIL_FROM` como indica `.env.example`. Sin SMTP, esa ruta responde 503.

## API (ver API.md para request/response)
- GET /home: saldos, alcancías, gasto vs presupuesto, aprobaciones pendientes, actividad reciente
- GET /budget, PUT /budget/rules, DELETE /budget/rules/:category, PUT /budget/savings-goal
- GET /agents, PATCH /agents/:id {enabled}, POST /agents/savings/run
- GET/POST /chat
- GET /approvals?status=pending|all, POST /approvals/:id/approve, POST /approvals/:id/reject
- GET /activity

## Reglas de seguridad
- El agente solo crea propuestas `pending`.
- Al aprobar se revalidan el tope por propuesta (max_transfer) y el saldo.
- Con la conexión actual de Belo no se puede mover plata a una alcancía. Si se aprueba en ese modo, la propuesta queda pendiente para hacerla en la app de Belo. No se simula un código al correo.

## Conectar el MCP real de Belo (lo hace la persona, en su compu)
1. `npm run belo:login`: abre el navegador, entras con tu cuenta de Belo (Google o código al correo) y apruebas. Por defecto solo lectura. El token queda en `.belo-token.json` (no se sube a git).
2. `npm run belo:tools`: lista las tools del MCP para confirmar nombres.
3. `BELO_MODE=mcp npm run dev`.
Pedir permiso de escritura no alcanza para fondear una alcancía con esta conexión. Si la persona aprueba, el movimiento queda para hacerlo en la app de Belo.

## Estado del MCP de Belo
La conexión autorizada expone 11 tools de solo lectura (belo_get_balances, belo_list_transactions, belo_list_vaults, etc.). Ninguna mueve plata, así que en modo `mcp` una propuesta aprobada queda en estado `approved` con el aviso de ejecutarla en la app de Belo. La demo con la historia completa usa el modo simulado (la cuenta real está en 0 y sin movimientos).
