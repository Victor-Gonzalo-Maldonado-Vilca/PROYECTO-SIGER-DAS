# Integrante 1 — MOD-06 Proveedores y MOD-09 Financiero y Reportes

Lo hecho. Lo que falta está en [I1-pendiente-I3.md](I1-pendiente-I3.md). Actualizado: 2026-11-30. El estado por ILA manda en [requisitos/estado.md](requisitos/estado.md).

## Resumen

De las 23 ILA asignadas: **22 completas y 1 pendiente** (ILA-0064, depende del Integrante 3).

| Entrega | Dónde está |
|---|---|
| MOD-06 y MOD-09 hasta el script `065` | En `main` |
| Sueldos en la utilidad y el reporte (0043, 0060), taller con mecánico y su desglose (0056, 0058), rendimiento por mecánico (0060), PDF (0061, 0062) y tipo de vehículo (0065); scripts `066` a `070` | Pull Request de la fase 3 (`integrante-1` → `main`) |

Lo de la segunda fila está en `main` cuando ese Pull Request se fusione. Después, aplica los scripts `066` a `070`.

## Completado

| Módulo | ILA | Contenido | Scripts |
|---|---|---|---|
| MOD-06 | 0023 a 0026 | Registrar, consultar, actualizar y eliminar proveedores | `060` |
| MOD-09 | 0008 a 0011 | Tipos de transacción | `061` |
| MOD-09 | 0039 a 0042 | Gastos operativos | `062` |
| MOD-09 | 0043 | Utilidad del período, con sueldos pagados | `068` (demo) |
| MOD-09 | 0056, 0057, 0059 | Ingresos por área, con mecánico en el taller | `063`, `067`, `069` (demo) |
| MOD-09 | 0058 | Desglose de ingresos por mecánico | — |
| MOD-09 | 0060, 0063 | Reporte financiero (con «Planilla» y rendimiento por mecánico guardado) y su eliminación | `064`, `070` |
| MOD-09 | 0061, 0062 | Historial, exportación a PDF e impresión | `065` |
| MOD-09 | 0065 | Modelos de motos con mayor salida, por tipo de vehículo | `066` |

Además: el kardex de MOD-03 se ordena por el orden real de los movimientos (PR #9).

## Decisiones que conviene conocer

- «Mecánico activo» es todo empleado con rol `MECANICO`; no tienen estado.
- Un empleado con ingresos de taller no se puede dar de baja (ILA-0030).
- El rendimiento por mecánico se guarda con el reporte. Los anteriores al script `070` no tienen copia: se calcula al consultar y la pantalla lo indica.
- El PDF usa un generador propio (`backend/src/integraciones/pdf/`), sin dependencias.

El resto de supuestos y desviaciones está en las notas de [requisitos/estado.md](requisitos/estado.md).

## Al continuar

1. Lee este documento, [I1-pendiente-I3.md](I1-pendiente-I3.md), [ACUERDOS.md](../ACUERDOS.md) («Avisos al equipo») y [requisitos/estado.md](requisitos/estado.md).
2. Aplica los scripts nuevos según [ejecucion.md](ejecucion.md#después-de-actualizar-main).
3. Scripts del Integrante 1: rango `060` a `079`.
4. Actualiza estos documentos al cerrar o publicar una entrega.
