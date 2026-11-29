# Landing de Fincrew

Sitio estático para Cloudflare Pages. No tiene build ni dependencias.

## Ver en local

    npx wrangler pages dev

## Desplegar desde la terminal

    npx wrangler login
    npx wrangler pages deploy

Los dos comandos se corren dentro de `landing/`.

## Desplegar conectando GitHub

En Cloudflare: Workers & Pages, crear un proyecto de Pages y elegir el repo.

- Root directory: `landing`
- Build command: vacío
- Build output directory: `public`

## Pendiente antes de publicar

- Video: poner el ID de YouTube en `data-youtube`, en `public/index.html`.
- Equipo: completar el aporte de Juliana y revisar los demás.
- Contacto: hoy apunta a los issues del repo; cambiar por un correo si el equipo prefiere.
