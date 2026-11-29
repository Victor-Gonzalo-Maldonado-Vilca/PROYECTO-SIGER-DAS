# Arquitectura

La arquitectura es **N-Capas Cliente-Servidor con principios de Clean Architecture** (Arquitectura Genérica e informe del Hito 3). El stack sigue la **Vista Física v01.02**:

| Capa | Tecnología | Carpeta |
|---|---|---|
| Presentación | React 18 + Vite + Axios (SPA para la Laptop Mostrador) | `frontend/` |
| Comunicación | Express (API REST/JSON), JWT y RBAC por módulo | `backend/src/comunicacion/` |
| Aplicación | Casos de uso (clases «control» de la Vista Lógica) | `backend/src/aplicacion/` |
| Dominio | Entidades, reglas e interfaces de repositorio | `backend/src/dominio/` |
| Acceso a Datos | TypeORM: repositorios y Unidad de Trabajo (commit/rollback) | `backend/src/acceso_datos/` |
| Persistencia | PostgreSQL 15 (`db_siger`) | `db/init/*.sql` |
| Integraciones | SUNAT y job de pendientes (pendiente) | `backend/src/integraciones/` |

**Regla de dependencias:** `dominio/` no importa nada de las otras carpetas. `aplicacion/` solo importa de `dominio/`. Las implementaciones concretas (TypeORM, bcrypt, JWT) se conectan únicamente en `backend/src/main.ts`.

### Transacciones (PRO-02)

- El caso de uso delimita la transacción con `uow.ejecutar(async (repos) => { ... })`.
- `UnidadDeTrabajoTypeORM` la implementa con BEGIN, COMMIT y ROLLBACK.
- Si cualquier paso lanza un error, se revierte todo (RNF-0004).
