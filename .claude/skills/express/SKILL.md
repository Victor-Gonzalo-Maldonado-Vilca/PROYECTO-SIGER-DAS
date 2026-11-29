---
name: express
description: "Trigger: Express, ruta, endpoint, middleware, API REST, backend/src/comunicacion. Capa de comunicación de SIGER."
license: Apache-2.0
metadata:
  author: "Dev. Siger"
  version: "1.0"
---

## Activation Contract

Al crear o modificar rutas, middlewares o respuestas HTTP.

## Hard Rules

- Express 4 no captura promesas: envuelve cada manejador con `async(...)`.
- Cadena obligatoria en rutas protegidas: `conSesion`, `requiereModulo(Modulos.X)`, manejador.
- La ruta solo convierte parámetros y llama a un caso de uso con `req.usuario`.
- Los errores se lanzan, no se responden a mano; `manejarErrores` traduce.
- Rutas fijas antes que las rutas con `:id`.

## Decision Gates

| Error | Clase | HTTP |
| --- | --- | --- |
| Regla o dato inválido | `ErrorDominio(codigo, mensaje, campo)` | 400 |
| Duplicado o versión desactualizada | `ErrorConflicto` | 409 |
| Sin sesión | `ErrorAutenticacion` | 401 |
| Sin permiso | `ErrorAutorizacion` | 403 |

## Execution Steps

1. Agrega el caso de uso a `CasosDeUso` en `rutas.ts`.
2. Declara la ruta; creación responde 201.
3. Conecta la implementación en `main.ts`.
4. Ejecuta `npm run typecheck`.

## Output Contract

Rutas nuevas o cambiadas con método, módulo y códigos de respuesta.
