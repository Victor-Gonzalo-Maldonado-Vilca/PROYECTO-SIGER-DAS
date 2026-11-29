# 0002 — Transacciones con Unidad de Trabajo

- **Estado:** Aceptada
- **Fecha:** decisión PRO-02 del Hito 3; registrada el 2026-11-29.

## Contexto

Varias operaciones escriben en más de una tabla y deben confirmarse o revertirse completas (RNF-0004), sin que la capa de aplicación conozca TypeORM.

## Decisión

El caso de uso delimita la transacción con `uow.ejecutar(...)`; `UnidadDeTrabajoTypeORM` la implementa y entrega a todos los repositorios el mismo `EntityManager`. La auditoría se escribe dentro de la misma transacción.

## Consecuencias

- A favor: rollback completo ante cualquier error y pruebas con una unidad de trabajo falsa.
- En contra: cada repositorio transaccional nuevo se registra en la interfaz y en la implementación.
- Regla derivada: ninguna llamada externa se hace dentro de una transacción.
