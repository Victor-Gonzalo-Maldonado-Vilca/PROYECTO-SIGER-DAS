# Integrante 1 — MOD-06 Proveedores y MOD-09 Financiero y Reportes

Lo hecho. Lo que falta está en [I1-pendiente-I3.md](I1-pendiente-I3.md). Actualizado: 2026-12-05. El estado por ILA manda en [requisitos/estado.md](requisitos/estado.md).

## Resumen

Las 23 ILA asignadas están **completas**.

La ILA-0064 y los cambios del 2026-12-05 salen de `integrante-1`; el resto ya estaba en `main`. Al actualizar, aplica los scripts `040` (necesario para la ILA-0064) y `066` a `070`.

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
| MOD-09 | 0064 | Productos más vendidos por período y categoría | `040` (Integrante 3) |
| MOD-09 | 0065 | Modelos de motos con mayor salida, por tipo de vehículo | `066` |

Además:

- El kardex de MOD-03 se ordena por el orden real de los movimientos (PR #9).
- «Inventario» tiene la pestaña «Venta de repuestos» sobre `POST /inventario/ventas-repuesto` (soporte sin ILA propia; D4 de [integrante-3.md](integrante-3.md)).
- Las tarjetas de ILA-0064 e ILA-0065 muestran su código de ilación y un banner informativo.
- El PDF del reporte parte en líneas los nombres largos y repite el encabezado de tabla en cada página.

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
