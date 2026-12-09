# 0008 — Paleta de comandos Ctrl+K

- **Estado:** Propuesta
- **Fecha:** 2026-12-08

## Contexto

SIGER tiene 24 pantallas repartidas en cinco áreas. Llegar a una pantalla solo con el menú lateral obliga a recordar en qué grupo está.

## Decisión

Agregar una paleta de comandos que se abre con Ctrl+K (Cmd+K en macOS) y desde la búsqueda del sidebar. Usa el componente Command de shadcn/ui, basado en la dependencia `cmdk`. Lista solo las pantallas y acciones que el perfil del usuario puede usar; el backend sigue validando cada permiso.

## Consecuencias

- A favor: navegación rápida por teclado en mostrador; una sola búsqueda para pantallas y acciones frecuentes.
- En contra: una dependencia nueva (`cmdk`); el atajo debe convivir con los del navegador y no activarse dentro de campos de texto.
