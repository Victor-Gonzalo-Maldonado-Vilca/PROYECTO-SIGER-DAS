# SIGER — Sistema Integral de Gestión Rider

**Demo en vivo: [siger-frontend-beryl.vercel.app](https://siger-frontend-beryl.vercel.app)** · La contraseña de los usuarios de prueba se pide al equipo.

Sistema web para **Moto Repuestos Rider Soluciones E.I.R.L.**, un taller y tienda de motos y repuestos. Reúne en un solo lugar la atención del taller, el inventario, las ventas, los comprobantes electrónicos y las finanzas del negocio. Proyecto del curso Diseño y Arquitectura de Software 2026-B (UNSA), desarrollado por el equipo Dev. Siger.

## Qué hace

| Módulo | Qué cubre |
|---|---|
| MOD-01 Seguridad y Permisos | Inicio de sesión, perfiles y permisos por módulo |
| MOD-02 Órdenes de Servicio | Recepción y entrega de motos, órdenes de taller, repuestos usados y conformidad del cliente |
| MOD-03 Inventario y Repuestos | Productos, categorías, kardex y alertas de stock mínimo |
| MOD-04 Ventas y Proformas | Venta de motos y repuestos, y proformas |
| MOD-05 Clientes | Registro y consulta de clientes |
| MOD-06 Proveedores | Registro y consulta de proveedores |
| MOD-07 Personal / RR.HH. | Empleados y pago de sueldos |
| MOD-08 Comprobantes de Pago | Boletas y facturas con envío a SUNAT (simulado) y datos fiscales de la empresa |
| MOD-09 Financiero y Reportes | Ingresos, gastos, reportes financieros exportables a PDF y estadísticas de ventas |

Los requisitos de cada módulo (EDU, ILA y ESP) están en [Docs/requisitos/](Docs/requisitos/README.md) y lo que ya está hecho en [Docs/avance.md](Docs/avance.md).

## Stack

| Capa | Tecnología |
|---|---|
| Frontend | React 18, Vite, Tailwind CSS y shadcn/ui; TanStack Query y Zustand |
| Backend | Node.js 22, Express 4, TypeORM 0.3, JWT y Zod |
| Base de datos | PostgreSQL 15 (local) y Neon (producción) |
| Pruebas | Vitest y Testing Library; CI en GitHub Actions |

**Arquitectura:** N-Capas cliente-servidor con principios de Clean Architecture; el dominio no depende de Express ni de TypeORM. Detalle en [Docs/arquitectura.md](Docs/arquitectura.md) y decisiones en [Docs/adr/](Docs/adr/README.md).

## Despliegue

| Pieza | Servicio | URL |
|---|---|---|
| Frontend | Vercel | [siger-frontend-beryl.vercel.app](https://siger-frontend-beryl.vercel.app) |
| Backend | Render | [siger-backend-r3do.onrender.com/api/salud](https://siger-backend-r3do.onrender.com/api/salud) |
| Base de datos | Neon | Privada |

Cada push a `main` vuelve a desplegar el frontend y el backend. Guía completa en [Docs/despliegue.md](Docs/despliegue.md).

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

Usuarios de prueba: `gerente`, `vendedor` y `mecanico`, definidos en [002_datos_iniciales.sql](db/init/002_datos_iniciales.sql). La contraseña se pide al equipo.

Datos demo y SUNAT simulada: [Docs/ejecucion.md](Docs/ejecucion.md). Para usar la base de producción desde tu computadora: [Modo Prod en local](Docs/despliegue.md#modo-prod-en-local).

## Pruebas

```bash
cd backend && pnpm test && pnpm typecheck
cd frontend && pnpm test && pnpm build
```

El CI corre lo mismo, más las pruebas de integración con base de datos, en cada Pull Request a `main`.

## Equipo

Tres integrantes trabajan en paralelo, cada uno en su rama (`integrante-1`, `integrante-2`, `integrante-3`), y entregan por Pull Request a `main`. El reparto de módulos y las reglas del equipo están en [ACUERDOS.md](ACUERDOS.md).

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
