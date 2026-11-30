# Acuerdos del equipo

Trabajamos tres integrantes en paralelo. **Entrega completa: 2026-12-10.**

## Ramas

| Integrante | Rama |
|---|---|
| Integrante 1 | `integrante-1` |
| Integrante 2 | `integrante-2` |
| Integrante 3 | `integrante-3` |

Las tres parten del mismo commit con la organización base; se integran a `main`. Nadie hace commits directos en `main`.

## Reparto aprobado

Aprobado por el equipo el 2026-11-29. El detalle de cada ILA y su estado está en [estado.md](Docs/requisitos/estado.md).

| Integrante | Módulos | ILA por terminar | Peso |
|---|---|---|---|
| 1 | MOD-09 Financiero y Reportes · MOD-06 Proveedores | 23 | 49 |
| 2 | MOD-07 Personal / RR.HH. · MOD-01 Seguridad y Permisos | 17 | 42 |
| 3 | MOD-08 Comprobantes (con EDU-0018) · MOD-02 Órdenes · MOD-04 Ventas · MOD-03 Inventario | 21 | 46 |

- «Por terminar» incluye las parciales y las pendientes.
- Peso: S = 1, M = 2, L = 4, según el tamaño estimado en `estado.md`. Es orientativo.
- ILA-0061 e ILA-0062 son duplicadas en el Drive: se implementan una vez.
- ILA-0022 (envío real a SUNAT) sigue simulada salvo que se decida lo contrario.

### Dependencias entre integrantes

| Quién espera | Qué necesita | De quién |
|---|---|---|
| 1 (reportes, gastos) | Empleados y sueldos | 2 |
| 1 (ingresos, reportes) | Comprobantes y ventas | 3 |

Quien entrega una dependencia la integra a `main` primero: tabla y repositorio, aunque la pantalla falte.

## Cómo integrar a `main`

1. Trae `main` a tu rama al menos una vez al día.
2. Abre un Pull Request por caso de uso o grupo pequeño, no uno al final.
3. Antes de pedir revisión: `pnpm test` y `pnpm typecheck` en `backend/`, `pnpm build` en `frontend/`.
4. El CI de GitHub (`.github/workflows/ci.yml`) debe quedar en verde.
5. Otro integrante revisa y aprueba.
6. Al integrar, avisa si hay un script nuevo en `db/init/` y anótalo en [Después de actualizar `main`](Docs/ejecucion.md#después-de-actualizar-main).

## Para no chocar

**Scripts de base de datos.** Cada uno usa su rango; así no se repiten números:

| Integrante | Rango | Motivo del orden |
|---|---|---|
| 2 | `020`–`039` | Empleados van primero |
| 3 | `040`–`059` | Comprobantes antes de reportes |
| 1 | `060`–`079` | Depende de los anteriores |

Un script no puede depender de otro con número mayor.

**Archivos compartidos.** `main.ts`, `rutas.ts`, `UnidadDeTrabajo.ts`, `UnidadDeTrabajoTypeORM.ts`, `esquemas.ts`, `permisos.ts`, `App.tsx`, `tipos.ts` y `estilos.css`: agrega tu bloque sin reordenar lo ajeno e integra pronto.

## Definición de terminado

- Cumple la ilación y la especificación, con sus mensajes `MSG-*` literales.
- Permisos verificados en la ruta y en el caso de uso.
- Pruebas del caso de uso en verde.
- [avance.md](Docs/avance.md) y [estado.md](Docs/requisitos/estado.md) actualizados.
- Sigue [AGENTS.md](AGENTS.md) y [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md).
