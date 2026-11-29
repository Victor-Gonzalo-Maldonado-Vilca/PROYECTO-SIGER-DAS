# 0004 — Adopción gradual de Zod, TanStack Query y Zustand

- **Estado:** Aceptada
- **Fecha:** 2026-11-29

## Contexto

El proyecto no usa estas librerías y la entrega completa es el 2026-12-10.

## Decisión

Se adoptan solo en código nuevo o que ya se esté modificando, sin reescritura masiva.

| Librería | Alcance |
|---|---|
| Zod | Forma de la entrada: `backend/src/comunicacion/http/esquemas/` y formularios |
| TanStack Query | Estado del servidor en el frontend |
| Zustand | Sesión y estado global de interfaz |

`dominio` y `aplicacion` no importan Zod; las reglas de negocio siguen en `dominio`.

## Consecuencias

- A favor: el código funcionando no se arriesga antes de la entrega.
- En contra: conviven dos estilos hasta migrar.

Cómo aplicarlas: skills `zod`, `tanstack-query` y `zustand` en `.claude/skills/`.
