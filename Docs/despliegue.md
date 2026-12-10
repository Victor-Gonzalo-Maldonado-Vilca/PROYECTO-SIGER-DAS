# Despliegue de SIGER

SIGER se publica con tres servicios gratis: el frontend en **Vercel**, el backend en **Render** y PostgreSQL en **Neon**.

```mermaid
graph LR
  U[Navegador] --> V[Vercel: frontend]
  V -- "/api/* (rewrite)" --> R[Render: backend]
  R -- SSL --> N[(Neon: PostgreSQL)]
  C[cron-job.org] -- "GET /api/salud cada 10 min" --> R
```

| Pieza | Archivo del repositorio | Qué hace |
|---|---|---|
| Backend | [`render.yaml`](../render.yaml) | Servicio web de Render: build, arranque, health check y variables |
| Frontend | [`frontend/vercel.json`](../frontend/vercel.json) | Build de Vite y reenvío de `/api/*` al backend |
| Base de datos | [`db/cargar-neon.sh`](../db/cargar-neon.sh) | Carga `db/init/*.sql` en orden en una base vacía |

Como el navegador solo habla con Vercel y Vercel reenvía `/api`, el frontend no cambia y no hay problemas de CORS.

## Despliegue actual

| Pieza | URL o lugar |
|---|---|
| Repositorio | [`siger-das-unsa/PROYECTO-SIGER-DAS`](https://github.com/siger-das-unsa/PROYECTO-SIGER-DAS) (organización), rama `main` |
| Frontend (Vercel) | https://siger-frontend-beryl.vercel.app |
| Backend (Render) | https://siger-backend-r3do.onrender.com (salud: `/api/salud`) |
| Base de datos (Neon) | Proyecto en AWS US East 1; la cadena de conexión solo está en Render y en `backend/.env.produccion` |
| Ping (cron-job.org) | `GET https://siger-backend-r3do.onrender.com/api/salud` cada 10 min |

Para cambiar algo en Render, Vercel o la organización hace falta ser admin del repositorio en GitHub.

## Límites del plan gratis

| Servicio | Límite | Cómo se maneja |
|---|---|---|
| Render | Se duerme tras 15 min sin tráfico y tarda ~1 min en despertar | cron-job.org llama a `/api/salud` cada 10 min |
| Neon | 100 horas de cómputo al mes; se suspende tras 5 min sin uso | `/api/salud` no consulta la base y el job SUNAT corre cada 30 min (`JOB_INTERVALO_MS`) |

## 1. Neon (base de datos)

1. Crea una cuenta en [neon.com](https://neon.com) y un proyecto con **PostgreSQL 15** en la región **AWS US East 1 (N. Virginia)**, la misma que usa Render.
2. En *Connect*, desactiva *Connection pooling* y copia la cadena de conexión directa (el host **no** debe tener `-pooler`).
3. Carga los scripts desde la raíz del repositorio (necesitas `psql`). La cadena se pega sin que se vea y no queda en el historial:

   ```bash
   read -rs DATABASE_URL && export DATABASE_URL
   ./db/cargar-neon.sh
   unset DATABASE_URL
   ```

   El script se detiene en el primer error y no carga nada si la base ya tiene el esquema. Si falla a mitad de la carga, borra la base en Neon (*Databases*), créala de nuevo vacía y vuelve a correrlo.

Los usuarios `gerente`, `vendedor` y `mecanico` entran con la misma contraseña que en local. La contraseña se pide al equipo.

## 2. Render (backend)

1. En [render.com](https://render.com): *Blueprints* (barra lateral) → crea uno nuevo → conecta GitHub y elige este repositorio y la rama `main`. Render lee `render.yaml`. Si se crea con la URL pública del repositorio en vez de conectar GitHub, Render no vuelve a desplegar solo.
2. Completa las variables que Render pide (salen de la cadena de Neon `postgresql://USUARIO:CONTRASEÑA@HOST/BASE?sslmode=require`):

   | Variable | Valor |
   |---|---|
   | `DB_HOST` | `HOST` de la cadena |
   | `DB_NAME` | `BASE` de la cadena (por defecto `neondb`) |
   | `DB_USER` | `USUARIO` de la cadena |
   | `DB_PASSWORD` | `CONTRASEÑA` de la cadena |
   | `CORS_ORIGIN` | URL de Vercel, por ejemplo `https://siger-frontend-beryl.vercel.app` (si aún no la tienes, ponla después del paso 3) |

   `render.yaml` ya fija `NODE_ENV=production`, `DB_SSL=true`, `DB_PORT=5432` y `JOB_INTERVALO_MS=1800000`, y Render genera `JWT_SECRET` solo.
3. Espera el despliegue y abre `https://<servicio>.onrender.com/api/salud`: debe responder `{"estado":"ok","sistema":"SIGER"}`.

## 3. Vercel (frontend)

1. Si la URL de Render no es `https://siger-backend-r3do.onrender.com`, cámbiala en `frontend/vercel.json` y súbela a `main`.
2. En [vercel.com](https://vercel.com): *Add New* → *Project* → *Import* este repositorio (no *Clone*, que crea una copia aparte que no recibe los cambios de `main`), con **Root Directory** `frontend`. El resto lo toma de `vercel.json`. Sin ese Root Directory, Vercel responde 404.
3. Abre la URL de Vercel e inicia sesión. Si cambiaste `CORS_ORIGIN`, vuelve a desplegar el backend en Render.

## 4. Mantener despierto el backend

En [cron-job.org](https://cron-job.org) crea un trabajo `GET https://<servicio>.onrender.com/api/salud` cada 10 minutos. Para comprobarlo, mira en *History* que las llamadas respondan 200 y abre la URL de Vercel tras más de 15 min sin uso: debe responder en segundos.

## Modo Prod en local

Sirve para usar la base de Neon desde tu computadora, por ejemplo para revisar datos de producción.

| Comando (en `backend/`) | Modo | Archivo de entorno | Base |
|---|---|---|---|
| `pnpm dev` | Dev | `backend/.env` | Docker local |
| `pnpm dev:prod` | Prod | `backend/.env.produccion` | Neon |

1. Copia `backend/.env` como `backend/.env.produccion` y cambia los datos de la base por los de Neon (`DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`) y agrega `DB_SSL=true`. Git ignora este archivo.
2. Corre `pnpm dev:prod`. La consola avisa `MODO PROD`: **todo lo que guardes es real**.
3. El frontend no cambia: `pnpm dev` en `frontend/` usa el backend que esté corriendo en `localhost:3000`.

Si falta `backend/.env.produccion`, el backend no arranca. `pnpm test:integracion` se niega a correr en modo Prod porque crea y borra datos. En Render no se usa este modo: allí las variables vienen del panel.

## Variables del backend

| Variable | Local (`backend/.env`) | Producción (Render) |
|---|---|---|
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | Base de Docker | Base de Neon |
| `DB_SSL` | Sin definir (sin SSL) | `true` |
| `JWT_SECRET` | Cualquier texto largo | Generado por Render |
| `CORS_ORIGIN` | `http://localhost:5173` | URL de Vercel |
| `NODE_ENV` | Sin definir | `production` |
| `JOB_INTERVALO_MS` | `15000` (por defecto) | `1800000` |

Los secretos (cadena de Neon, `JWT_SECRET`) solo van en el panel de Render. Nunca se escriben en el repositorio: es público.

## Volver a desplegar

- Cada push a `main` despliega solo el backend (Render) y el frontend (Vercel), porque ambos están conectados al repositorio de la organización.
- Para desplegar a mano: en Render, *Manual Deploy* → *Deploy latest commit*; en Vercel, *Deployments* → *Redeploy*.
- Si cambias `CORS_ORIGIN` u otra variable en Render, vuelve a desplegar el backend para que la tome.
- Un script nuevo de `db/init` **no** se aplica solo. Aplícalo a mano en Neon:

  ```bash
  read -rs DATABASE_URL && export DATABASE_URL
  psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/init/0XX_nombre.sql
  unset DATABASE_URL
  ```
