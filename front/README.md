# Fincrew

Esta es la aplicación que se abre en el navegador. El diseño es el de Sofía. Las cifras ya no están escritas a mano en la pantalla: salen del agente de Daniela, que corre al lado, en el puerto 3000.

La persona pone los topes. El agente mira el gasto y, si una categoría se acerca al límite, propone apartar plata. Nada se mueve hasta que alguien pulsa Aprobar.

## Cómo abrirla

En una terminal, dentro de `fincrew`:

```bash
npm install
npm run dev
```

En otra, dentro de esta carpeta:

```bash
npm install
npm run dev
```

Abre http://127.0.0.1:5173 e inicia sesión con `demo@fincrew.app` / `Demo1234`, o crea una cuenta. Los datos financieros son simulados y compartidos entre las cuentas. La recuperación de contraseña requiere configurar SMTP en el backend. Esta conexión no mueve dinero real.

## Inicio

Al entrar se ve el saldo. $1.250.000 es lo que hay disponible. $700.000 es lo que ya está en las alcancías. El total, $1.950.000, es la suma de los dos.

![Inicio de Fincrew, con el saldo y lo ahorrado](docs/capturas/web-inicio.png)

## Presupuesto

Comida lleva $302.000 de un tope de $300.000, el 101%. Se pasó por Farmatodo, un retiro de $22.000 que Belo no trajo con categoría y que la persona mandó a comida. Transporte sigue en $98.000 de $150.000, el 65%. Debajo están las reglas: al 80% el agente puede proponer apartar, y nunca pasa de la meta del mes.

![Presupuesto de comida y transporte](docs/capturas/web-presupuesto.png)

## Aprobaciones

Como comida ya había pasado el aviso, hay una propuesta: pasar $50.000 a la alcancía Viaje. El texto de esa tarjeta se escribió cuando comida iba en 93%, y se queda así: la propuesta no se reescribe sola. Aprobar o rechazar sigue siendo la decisión de la persona.

![Propuesta de $50.000 pendiente de aprobación](docs/capturas/web-aprobaciones.png)

## Conversación

Si se pregunta «cuánto tengo en comida», el agente responde el gasto de comida, no el saldo de la cuenta. Después de clasificar Farmatodo dice que ya van $302.000 de $300.000, que se pasó $2.000 y que ya pasó el tope. Las respuestas de más arriba son de antes, cuando comida iba en 93%. El saldo de la cuenta solo aparece cuando la pregunta no nombra una categoría.

![El chat responde cuánto va en comida](docs/capturas/web-chat.png)

## Categorizar

Belo no trae la categoría de presupuesto. Si un comercio no la tiene, aparece aquí con lo que sí vino: la fecha, el tipo de movimiento, el monto y la moneda. Farmatodo era un retiro de $22.000 el 18 de noviembre. La persona lo mandó a comida. Ya no queda pendiente: queda en «Ya clasificados», con quién decidió y el movimiento que Belo mostró. Los próximos movimientos de ese comercio usan comida.

![Farmatodo ya clasificado en comida](docs/capturas/web-categorizar.png)

## Qué hay en el código

Las pantallas viven en `src/pages`. La barra lateral está en `src/components/Navbar`. Los números que se ven llegan por `src/api.js`, que llama a `/api/front` en el agente. `src/data/finance.js` guarda la referencia visual original; las pantallas ya no la usan para las cifras vivas.
