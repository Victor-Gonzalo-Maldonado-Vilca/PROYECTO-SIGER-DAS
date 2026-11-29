# SIGER — Sistema Integral de Gestión Rider

Sistema para **Moto Repuestos Rider Soluciones E.I.R.L.**, del curso Diseño y Arquitectura de Software 2026-B (UNSA), desarrollado por el equipo Dev. Siger.

## Inicio rápido

Necesitas Node.js 22.13 o superior, pnpm 11.1.1 y Docker.

```bash
docker compose up -d                                          # PostgreSQL 15
cd backend && cp .env.example .env && pnpm install && pnpm dev   # API en :3000/api
cd frontend && pnpm install && pnpm dev                     # en otra terminal, :5173
```

Puerto ocupado, datos demo, SUNAT simulada y pruebas: [Docs/ejecucion.md](Docs/ejecucion.md).

## Documentación

| Tema | Documento |
|---|---|
| Índice general | [Docs/](Docs/README.md) |
| Arquitectura | [Docs/arquitectura.md](Docs/arquitectura.md) |
| Decisiones (ADR) | [Docs/adr/](Docs/adr/README.md) |
| Avance por caso de uso | [Docs/avance.md](Docs/avance.md) |
| Requisitos | [Docs/requisitos/](Docs/requisitos/README.md) |
| Convenciones de código y flujo de trabajo | [AGENTS.md](AGENTS.md) |
| Diseño de la interfaz | [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) |
| Reparto y ramas del equipo | [ACUERDOS.md](ACUERDOS.md) |
