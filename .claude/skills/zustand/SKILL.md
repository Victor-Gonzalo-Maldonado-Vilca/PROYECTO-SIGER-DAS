---
name: zustand
description: "Trigger: Zustand, store, estado global, sesión, interfaz global. Adopción gradual de Zustand 5 en SIGER."
license: Apache-2.0
metadata:
  author: "Dev. Siger"
  version: "1.0"
---

## Activation Contract

Solo para estado de sesión o de interfaz compartido por varias pantallas.

## Hard Rules

- Nunca guardes datos del servidor (clientes, órdenes, productos) en un store.
- Un store pequeño por tema en `frontend/src/estado/`.
- Selecciona campos concretos: `useSesion((s) => s.usuario)`.
- Si un selector devuelve un objeto o arreglo nuevo, usa `useShallow`.
- El token sigue en `sesionGuardada`; no lo dupliques.

## Decision Gates

| Estado | Herramienta |
| --- | --- |
| Lo usa un solo componente | `useState` |
| Padre e hijos cercanos | Props |
| Viene del servidor | Skill `tanstack-query` |
| Global de sesión o interfaz | Zustand |

## Execution Steps

1. Si `zustand` no está instalado, agrégalo al frontend.
2. Define estado y acciones en el store.
3. Ejecuta `pnpm test` y `pnpm build` en `frontend/`.

## Output Contract

Stores creados y qué componentes los consumen.
