# Landing de Fincrew

Sitio estático para Cloudflare Workers (archivos estáticos). No tiene build ni dependencias.

Todos los comandos se corren dentro de `landing/`.

## Ver en local

    npx wrangler dev

## Desplegar desde la terminal

    npx wrangler login
    npx wrangler deploy

## Desplegar conectando GitHub

En Cloudflare: Workers & Pages, crear un Worker desde el repo.

- Root directory: `landing`
- Build command: vacío
- Deploy command: `npx wrangler deploy`

## Pendiente antes de publicar

- Video: poner el ID de YouTube en `data-youtube`, en `public/index.html`.
- Equipo: completar el aporte de Juliana y revisar los demás.
- Contacto: hoy apunta a los issues del repo; cambiar por un correo si el equipo prefiere.
