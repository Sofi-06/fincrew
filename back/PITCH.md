# Guion del pitch (3 min) - Fincrew

Tiempo total: 3:00. Hablado a ritmo normal (~130 palabras por minuto, unas 390 palabras).
Los montos de la demo son inventados.

## 1. El problema (0:00 - 0:40)
[Pantalla: Inicio de Fincrew]

"Casi todos nos pasamos del presupuesto sin darnos cuenta. Revisamos varias apps, se nos olvida ahorrar y, cuando miramos, el mes ya se acabó.

Un agente de inteligencia artificial puede vigilar eso por nosotros. Pero hay un miedo normal: ¿y si la IA me mueve la plata sola?"

## 2. La solución (0:40 - 1:20)
[Pantalla: Presupuesto]

"Fincrew es un equipo de agentes que cuida tu plata sobre tu cuenta de Belo, con tres reglas que no se negocian.

Uno: tú pones los límites. Aquí escribo que en comida gasto máximo 300.000 pesos al mes y que el agente nunca puede proponer mover más de 50.000.
Dos: el agente propone, tú decides. Nada se mueve sin tu aprobación, y en Belo se confirma con un código al correo.
Tres: todo te lo explica en palabras simples, sin lenguaje técnico."

## 3. Cómo funciona (1:20 - 1:50)
[Pantalla: diagrama o Agentes]

"Por debajo, el agente de ahorro se conecta a Belo por el MCP: lee saldos, movimientos y alcancías. Compara lo que gastaste con tus reglas y, si te acercas al límite, crea una propuesta con su motivo.

Antes de ejecutar, el backend revisa otra vez tu tope y tu saldo. Y si Belo pide el código, la propuesta queda esperando hasta que tú lo confirmes."

## 4. Demo (1:50 - 2:45)
[Grabar esta historia completa, sin cortes]

1. Presupuesto: "Comida máximo 300.000, ahorrar 100.000."
2. Agentes: pulso "Revisar ahora" en el agente de ahorro. Lee los movimientos y ve que ya gastó 280.000 en comida.
3. Conversación: el agente dice "Ya vas en el 93% de comida. Te sugiero pasar 50.000 a tu alcancía Viaje."
4. Aprobaciones: aparece la propuesta con su motivo. Aprieto Aprobar.
5. (Si hay MCP real) Llega el código al correo y lo confirmo en Belo.
6. Actividad: queda "Se movieron 50.000 a Viaje. Aprobado por ti." Y en Inicio la alcancía Viaje subió.
7. Opcional, 5 segundos: rechazo otra propuesta y queda registrado que no se movió nada.

## 5. Cierre (2:45 - 3:00)
"Fincrew muestra que un agente puede cuidar tu plata sin quitarte el control: reglas tuyas, aprobación tuya, explicaciones claras. El código es público y se conecta al MCP de Belo. Gracias."

## Notas para grabar
- Las fotos de esas pantallas, tomadas con el agente en marcha, están en el README de BancaAgentica-front. Las del teléfono están en el README de `fincrew_movil`.
- Después de esas fotos, Farmatodo (un retiro de $22.000 sin categoría) se mandó a comida. El presupuesto pasó a $302.000 de $300.000, el 101%. La propuesta de $50.000 sigue escrita con el 93% de cuando se creó.
- Mostrar el repo público y la URL del demo desplegado en los últimos segundos o en la descripción.
- Si el MCP real no queda listo, decir con honestidad que la demo usa datos simulados (el reto lo permite) y mostrar el MCP funcionando en Claude, si se alcanza.
- Cubre los criterios: Impacto (problema real y miedo a la IA), Innovación (agente con límites y aprobación), Técnica (MCP + guardrails), Implementación (flujo completo), Presentación (3 partes claras).
