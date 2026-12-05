---
name: tanstack-query
description: "Trigger: TanStack Query, useQuery, useMutation, caché, estado del servidor. Adopción gradual de v5 en SIGER."
license: Apache-2.0
metadata:
  author: "Dev. Siger"
  version: "1.0"
---

## Activation Contract

Al leer o escribir datos del servidor en pantallas nuevas o que ya estás rehaciendo.

## Hard Rules

- Un solo `QueryClientProvider` en `frontend/src/main.tsx`.
- `queryFn` y `mutationFn` usan `api`; los errores se leen con `leerErrorApi`.
- La clave incluye todo filtro que cambia el resultado: `['proveedores', filtros]`.
- Tras una mutación, invalida las claves afectadas.
- No copies datos de una consulta a `useState`.
- No reintentes mutaciones.
- Al cerrar sesión, ejecuta `queryClient.clear()`.

## Decision Gates

| Dato | Herramienta |
| --- | --- |
| Viene del servidor | `useQuery` / `useMutation` |
| Campos de un formulario | `useState` |
| Sesión o interfaz global | Skill `zustand` |

## Execution Steps

1. Si `@tanstack/react-query` no está instalado, agrégalo y crea el proveedor.
2. Usa `isPending` y `error` para carga y error.
3. Ejecuta `pnpm test` y `pnpm build` en `frontend/`.

## Output Contract

Claves de consulta creadas y qué mutaciones las invalidan.
