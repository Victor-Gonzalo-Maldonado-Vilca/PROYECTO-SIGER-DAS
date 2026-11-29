# 0001 — N-Capas Cliente-Servidor con principios de Clean Architecture

- **Estado:** Aceptada
- **Fecha:** decisión del Hito 3; registrada el 2026-11-29.

## Contexto

La Arquitectura Genérica y el informe del Hito 3 piden una aplicación web cliente-servidor cuyas reglas de negocio no dependan del framework ni de la base de datos.

## Decisión

SPA en React y API REST en Express, con el backend separado en `comunicacion`, `aplicacion`, `dominio`, `acceso_datos` e `integraciones`. `dominio` no importa otras capas; `aplicacion` solo importa de `dominio`. Las implementaciones se conectan en `main.ts`.

## Consecuencias

- A favor: los casos de uso se prueban sin base de datos y los adaptadores se pueden cambiar.
- En contra: un caso de uso nuevo toca varios archivos en varias capas.

Detalle: [arquitectura.md](../arquitectura.md).
