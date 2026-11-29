---
name: vitest
description: "Trigger: Vitest, prueba, test, TDD, *.test.ts, integración. Estrategia de pruebas del backend de SIGER."
license: Apache-2.0
metadata:
  author: "Dev. Siger"
  version: "1.0"
---

## Activation Contract

Al agregar o cambiar comportamiento del backend.

## Hard Rules

- Escribe la prueba, vela fallar y luego implementa.
- Unitarias sin base de datos: `*.test.ts` junto al código, con `UnidadDeTrabajoFalsa`.
- La unidad falsa confirma cambios solo si el trabajo no lanza error.
- Prueba por la interfaz pública (`ejecutar`) y verifica resultado, datos y auditoría.
- Integración: `*.integracion.test.ts`; limpia lo que crea y reinicia correlativos (`utilPruebas.ts`).

## Decision Gates

| Qué se prueba | Tipo |
| --- | --- |
| Regla de dominio o caso de uso | Unitaria |
| SQL, restricciones, rollback, concurrencia | Integración |

## Execution Steps

1. Un caso por regla: camino feliz, cada MSG, permiso denegado.
2. `npm test` y `npm run typecheck`.
3. Integración: detén `npm run dev`, luego `npm run test:integracion`.

## Output Contract

Comandos ejecutados con su resultado observado.

## References

- `backend/src/aplicacion/clientes/Clientes.test.ts`
