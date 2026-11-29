# Fincrew

Fincrew es un equipo de agentes de IA que cuida tu plata sobre tu cuenta de Belo. Tú pones el presupuesto, los topes por movimiento y por mes, y la meta de ahorro. El agente vigila el gasto y, si una categoría se acerca al límite, te propone apartar plata en una alcancía. Nada se mueve sin tu aprobación: el agente propone y la persona decide.

Cada propuesta te explica en palabras simples qué quiere hacer, qué regla la activó y qué datos vio, y todo queda en la auditoría: la regla, los datos y quién decidió.

Proyecto del reto de banca agéntica (30X x Makers, con Belo).

## Qué hay en este repo

Tres proyectos, cada uno en su carpeta, con su historial de commits conservado (se unieron con `git subtree`):

| Carpeta | Qué es | Repo original |
| --- | --- | --- |
| `front/` | La app web que se abre en el navegador. El diseño es el de Sofi. | [Sofi-06/BancaAgentica-front](https://github.com/Sofi-06/BancaAgentica-front) |
| `back/` | El agente de presupuesto y ahorro (el de Dani). Corre en el puerto 3000 y lee Belo por MCP, solo lectura. | [danimorenocr/fincrew](https://github.com/danimorenocr/fincrew) |
| `movil/` | La app de teléfono en Flutter, con la cara de la pantalla de inicio de Belo, sobre el mismo agente. | [manuelcastrobarinas/fincrew_movil](https://github.com/manuelcastrobarinas/fincrew_movil) |

Cada carpeta tiene su propio README con pantallazos y el detalle de su parte.

## Cómo funciona

1. **Tú pones las reglas.** En Presupuesto configuras el tope por movimiento, el tope del mes y tu meta de ahorro.
2. **El agente solo propone.** Revisa tu actividad y crea propuestas que llegan a Aprobaciones con su explicación. Tú decides: aprobar o rechazar. Sin ese sí, no se mueve nada.
3. **Todo queda registrado.** La auditoría guarda cada propuesta con la regla que la activó, los datos que vio y quién decidió.

Un detalle de la conexión con Belo: la API de Belo no manda la categoría del movimiento (comida, transporte, etc.), solo el tipo (retiro o depósito), el monto, la moneda y, a veces, el comercio. Por eso, si un movimiento no trae categoría, la persona la elige una vez y eso queda guardado para los próximos movimientos de ese comercio, con la fecha, el monto y quién lo decidió.

Recargar, intercambiar y transferir siguen en la app de Belo. La conexión actual es de solo lectura: si una propuesta se aprueba en ese modo, queda pendiente para hacerla en Belo.

## Demo en vivo

- Front: https://fincrew-app.onrender.com
- Back: https://fincrew-b4u7.onrender.com (el plan gratis se duerme; despiértalo abriendo https://fincrew-b4u7.onrender.com/health y esperando el `{"ok":true}`, tarda unos 50 s)
- Cuenta demo: `demo@fincrew.app` / `Demo1234`

Los datos financieros de la demo son simulados y compartidos entre las cuentas. Nada mueve dinero real.

## Cómo correrlo en tu compu

**El agente (back):**

```bash
cd back
npm install
npm run dev   # queda en el puerto 3000
```

**La app web (front):** en otra terminal,

```bash
cd front
npm install
npm run dev   # abre http://127.0.0.1:5173
```

Entra con `demo@fincrew.app` / `Demo1234`, o crea una cuenta.

**La app de teléfono (movil):** con el agente corriendo,

```bash
cd movil
flutter pub get
flutter run   # en el navegador: flutter run -d chrome
```

Necesitas una versión reciente de Flutter (Dart ^3.14; si tu Flutter es viejo, corre `flutter upgrade` primero). En el emulador de Android el teléfono llega al agente por `10.0.2.2:3000`; en escritorio y web usa `127.0.0.1:3000`.

## El equipo

- **Sofi**: el diseño y el front web.
- **Dani**: el agente y el backend.
- **Manuel**: unió las pantallas con los datos de Belo y armó la app de teléfono.
