# Fincrew backend

Agente de presupuesto y ahorro sobre el MCP de Belo (reto Banca agéntica, 30X x Makers).
El agente propone, la persona decide: nada mueve plata sin aprobación.

## Demo para el jurado
- Front: https://fincrew-app.onrender.com
- Backend: https://fincrew-b4u7.onrender.com (despertarlo: abrir https://fincrew-b4u7.onrender.com/health)

Cómo entrar (3 pasos):
1. Abre el backend en `/health` y espera el `{"ok":true...}` (el plan gratis se duerme: el primer arranque tarda ~50 s).
2. Abre el front e inicia sesión con la cuenta demo: `demo@fincrew.app` / `Demo1234` (o crea una cuenta con cualquier correo en "Crear cuenta").
3. Recorre Inicio, Presupuesto, Aprobaciones y el chat; aprueba o rechaza una propuesta del agente.

Aviso: los datos de la demo son simulados y las cuentas viven en memoria (se borran al dormir o reiniciar el servicio). La cuenta demo es inventada. Nada mueve dinero real: el agente solo crea propuestas y la conexión con Belo (MCP) es de solo lectura. No hay credenciales ni claves en el repo.

## Correr
    npm install
    npm run dev          # :3000, Belo simulado
    npm run smoke        # prueba de punta a punta en memoria

Variables: PORT, DB_PATH, CORS_ORIGIN, BELO_MODE=mock|mcp, BELO_MCP_URL, BELO_MCP_TOKEN (solo modo mcp; nunca en el repo).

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
- Con el MCP real, Belo pide además un código al correo; la propuesta queda `approved` hasta confirmar.

## Conectar el MCP real de Belo (lo hace la persona, en su compu)
1. `npm run belo:login`: abre el navegador, entras con tu cuenta de Belo (Google o código al correo) y apruebas. Por defecto solo lectura. El token queda en `.belo-token.json` (no se sube a git).
2. `npm run belo:tools`: lista las tools del MCP para confirmar nombres.
3. `BELO_MODE=mcp npm run dev`.
Para poder pedir transferencias: `npm run belo:login -- --write` (cada una igual se aprueba con código al correo en Belo).

## Estado del MCP de Belo
La conexión autorizada expone 11 tools de solo lectura (belo_get_balances, belo_list_transactions, belo_list_vaults, etc.). Ninguna mueve plata, así que en modo `mcp` una propuesta aprobada queda en estado `approved` con el aviso de ejecutarla en la app de Belo. La demo con la historia completa usa el modo simulado (la cuenta real está en 0 y sin movimientos).
