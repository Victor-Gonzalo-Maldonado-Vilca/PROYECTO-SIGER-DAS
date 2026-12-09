# SIGER — Sistema Integral de Gestión Rider

Sistema para **Moto Repuestos Rider Soluciones E.I.R.L.**, del curso Diseño y Arquitectura de Software 2026-B (UNSA), desarrollado por el equipo Dev. Siger.

## Inicio rápido

Necesitas Node.js 22.13 o superior, Docker y pnpm 11.1.1 (`corepack enable pnpm`). No uses `npm`.

### 1. Archivos `.env` (no se suben a git)

| Archivo | Para qué | ¿Obligatorio? |
|---|---|---|
| `backend/.env` | Conexión a la base y clave JWT; cópialo de `backend/.env.example` | Sí |
| `.env` (raíz) | Puerto de PostgreSQL en tu máquina, para Docker; cópialo de `.env.example` | Solo si el 5432 está ocupado |

Si el puerto 5432 está ocupado, el `.env` de la raíz lleva una línea y `DB_PORT` de `backend/.env` debe tener el mismo número:

```
SIGER_DB_PORT=5433
```

### 2. Levantar el sistema

```bash
docker compose up -d            # PostgreSQL 15

cd backend                      # terminal 1
cp .env.example .env            # solo la primera vez
pnpm install
pnpm dev                        # API en http://localhost:3000/api

cd frontend                     # terminal 2, desde la raíz
pnpm install
pnpm dev                        # http://localhost:5173
```

Usuarios de prueba (solo desarrollo): `gerente`, `vendedor` y `mecanico`, definidos en [002_datos_iniciales.sql](db/init/002_datos_iniciales.sql). La contraseña se pide al equipo.

Datos demo, SUNAT simulada y pruebas: [Docs/ejecucion.md](Docs/ejecucion.md).

## Trabajo en equipo

Cada integrante trabaja en su rama `integrante-1`, `integrante-2` o `integrante-3`, trae `main` cada día y entrega por Pull Request. Detalle en [ACUERDOS.md](ACUERDOS.md).

## Documentación

| Tema | Documento |
|---|---|
| Índice general | [Docs/](Docs/README.md) |
| Despliegue (Vercel, Render y Neon) | [Docs/despliegue.md](Docs/despliegue.md) |
| Arquitectura | [Docs/arquitectura.md](Docs/arquitectura.md) |
| Decisiones (ADR) | [Docs/adr/](Docs/adr/README.md) |
| Avance por caso de uso | [Docs/avance.md](Docs/avance.md) |
| Requisitos | [Docs/requisitos/](Docs/requisitos/README.md) |
| Convenciones de código y flujo de trabajo | [AGENTS.md](AGENTS.md) |
| Diseño de la interfaz | [DESIGN.md](DESIGN.md) |
| Reparto y ramas del equipo | [ACUERDOS.md](ACUERDOS.md) |
