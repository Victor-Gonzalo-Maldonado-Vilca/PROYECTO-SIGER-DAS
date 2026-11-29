---
name: typeorm-postgres
description: "Trigger: TypeORM, PostgreSQL, SQL, repositorio, migración, db/init, transacción. Persistencia de SIGER."
license: Apache-2.0
metadata:
  author: "Dev. Siger"
  version: "1.0"
---

## Activation Contract

Al tocar `backend/src/acceso_datos/` o `db/init/`.

## Hard Rules

- `synchronize: false`; el esquema solo cambia con un script nuevo `db/init/0XX_*.sql`.
- Nunca edites un script ya integrado en `main`.
- SQL parametrizado (`$1`); nunca interpoles valores de entrada.
- Los repositorios transaccionales reciben el `EntityManager` de la unidad de trabajo.
- Ninguna llamada externa (SUNAT) dentro de una transacción.
- Bloquea varias filas siempre en el mismo orden para evitar interbloqueos.

## Decision Gates

| Situación | Técnica |
| --- | --- |
| Stock o recurso disputado | `SELECT ... FOR UPDATE` |
| Edición de un registro por usuarios | Bloquear la fila, comparar `version` en el caso de uso y lanzar `ErrorConflicto` |
| Unicidad | `UNIQUE` en la BD, traducida con `erroresBD.ts` |
| Correlativo sin huecos | Contador actualizado en la misma transacción |
| Cola de trabajos | `FOR UPDATE SKIP LOCKED` |

## Execution Steps

1. Escribe el script numerado y aplícalo con `docker exec -i siger-db psql -U siger -d db_siger < db/init/<script>.sql`.
2. Actualiza `esquemas.ts`, el repositorio, `RepositoriosTransaccionales` y `UnidadDeTrabajoTypeORM`.
3. Agrega una prueba `*.integracion.test.ts` para rollback o concurrencia.

## Output Contract

Script creado, tablas afectadas y si los compañeros deben aplicarlo.
