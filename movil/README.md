# Fincrew en el teléfono

La misma idea, con la cara de la pantalla de inicio de Belo. Arriba está la cuenta, la recarga de pesos y el disponible. Encima de eso se apoya el agente: si hay una propuesta, se ve en el inicio, y si un comercio no tiene categoría, también.

Recargar, intercambiar, transferir, el QR y la promoción de USDT no mueven plata desde aquí. Esas acciones siguen en Belo. El gasto con tarjeta tampoco entra en lo que lee el agente.

## Cómo abrirla

El agente tiene que estar corriendo en el puerto 3000 (`npm run dev` dentro de `fincrew`). Después, en esta carpeta:

```bash
flutter run
```

En el navegador se puede ver con `flutter run -d chrome`. En el emulador de Android el teléfono llega al agente por `10.0.2.2:3000`. En el escritorio y en la web usa `127.0.0.1:3000`. Estas fotos se tomaron en el navegador, con el tamaño de un teléfono. Todavía no se probó en un aparato físico.

## Inicio

El disponible es el del agente: $1.250.000. El nombre de la cuenta es el de la pantalla de Belo que se usó de referencia.

![Inicio del teléfono, con el disponible](docs/capturas/movil-inicio.png)

Al bajar, el agente propone pasar $50.000 a la alcancía Viaje. Esa tarjeta se escribió cuando comida iba en 93% y no se reescribe sola. Ahí mismo se aprueba o se rechaza.

![La propuesta de $50.000 en el inicio](docs/capturas/movil-propuesta.png)

## Fondos

Viaje tiene $200.000 y Emergencias $500.000. Comida ya va en $302.000 de $300.000, el 101%, porque Farmatodo entró en esa categoría. Transporte sigue en 65%.

![Alcancías y presupuesto en Fondos](docs/capturas/movil-fondos.png)

## Categorizar

Desde Más se abre la lista. Farmatodo ya está en comida. Lo decidió la cuenta demo, y debajo queda el movimiento que trajo Belo: 18 de noviembre, retiro, $22.000 COP. No quedan comercios pendientes.

![Farmatodo ya clasificado en comida](docs/capturas/movil-categorizar.png)

## Hablar con el agente

También está en Más. «Cuánto tengo en comida» responde el gasto de esa categoría: $302.000 de $300.000, se pasó $2.000 y ya pasó el tope. El saldo de la cuenta solo sale si la pregunta no nombra una categoría.

![El chat del teléfono responde el gasto de comida](docs/capturas/movil-chat.png)
