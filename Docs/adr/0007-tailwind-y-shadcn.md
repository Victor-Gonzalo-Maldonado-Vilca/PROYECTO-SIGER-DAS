# 0007 — Tailwind CSS y shadcn/ui como base de componentes

- **Estado:** Propuesta
- **Fecha:** 2026-12-08

## Contexto

`main` no tiene librería de componentes: cada pantalla repite estructura y clases de `estilos.css`. El rediseño v2 pide componentes atómicos reutilizables en todo el sistema.

## Decisión

Instalar Tailwind CSS y shadcn/ui en `frontend/`. Los átomos de shadcn se copian en `frontend/src/componentes/ui/` (el código queda en el repositorio, no en `node_modules`); las moléculas, organismos y la plantilla de pantalla se construyen encima, siguiendo [DESIGN.md](../../DESIGN.md). Los tokens viven como variables CSS en `frontend/src/index.css` con los nombres de shadcn. Dependencias nuevas: `tailwindcss` y su plugin de Vite, `class-variance-authority`, `clsx`, `tailwind-merge`, `tw-animate-css`, los primitivos de Radix que pidan los componentes usados, `lucide-react` y `sonner` (toasts).

## Consecuencias

- A favor: un vocabulario único de componentes accesibles (teclado, ARIA y foco resueltos por Radix); se ajustan a mano porque el código es nuestro; Tailwind evita hojas de estilo por pantalla.
- En contra: varias dependencias nuevas que el equipo debe aprobar (`AGENTS.md`); curva de aprendizaje de Tailwind; conflictos al integrar ramas que tocan pantallas de `main`.
