# 0006 — Sistema visual estilo Notion con Inter

- **Estado:** Propuesta
- **Fecha:** 2026-12-08

## Contexto

La interfaz de `main` usa una hoja de estilos única (`estilos.css`) sin tokens compartidos, y un primer rediseño (rama `integrante-1-rediseno-web`) fue descartado. Se necesita un lenguaje visual sobrio para un ERP de mostrador que se usa todo el día, con temas claro y oscuro.

## Decisión

Adoptar un sistema visual inspirado en Notion, descrito en [DESIGN.md](../../DESIGN.md): neutros cálidos, acento azul solo en acción primaria, enlace y foco, etiquetas de estado pastel, escala tipográfica sobre grilla de 4px, radios de 8 y 12px y temas claro, oscuro y sistema. La tipografía es Inter Variable servida con `@fontsource-variable/inter` (sin depender de Google Fonts en tiempo de ejecución). Los íconos son Lucide. `DESIGN.md` reemplaza a `DESIGN_SYSTEM.md`.

## Consecuencias

- A favor: lenguaje conocido por los usuarios, legible en jornadas largas; un solo documento de tokens para todo el equipo; la fuente viaja con el bundle y funciona sin internet.
- En contra: dependencias nuevas (`@fontsource-variable/inter`, `lucide-react`) que el equipo debe aprobar; el azul de marca de Notion se oscurece a `#1F74D0` para cumplir 4.5:1; todas las pantallas deben migrarse.
