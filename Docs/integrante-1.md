# Integrante 1 — MOD-06 Proveedores y MOD-09 Financiero y Reportes

Qué está hecho y qué falta. Actualizado: 2026-11-30. El estado por ILA manda en [requisitos/estado.md](requisitos/estado.md).

## Resumen

De las 23 ILA asignadas: **20 completas, 2 parciales y 1 pendiente**.

| Entrega | Dónde está |
|---|---|
| MOD-06 y MOD-09 hasta el script `065` | En `main` |
| Scripts `066` a `069` y sus ILA | Solo en la rama local `integrante-1`, sin publicar |

Mientras no se integre a `main`, los demás integrantes no ven lo de la segunda fila.

## Completado

| Módulo | ILA | Contenido | Scripts |
|---|---|---|---|
| MOD-06 | 0023 a 0026 | Registrar, consultar, actualizar y eliminar proveedores | `060` |
| MOD-09 | 0008 a 0011 | Tipos de transacción | `061` |
| MOD-09 | 0039 a 0042 | Gastos operativos | `062` |
| MOD-09 | 0043 | Utilidad del período, con sueldos pagados | `068` (demo) |
| MOD-09 | 0056, 0057, 0059 | Ingresos por área, con mecánico en el taller | `063`, `067`, `069` (demo) |
| MOD-09 | 0058 | Desglose de ingresos por mecánico | — |
| MOD-09 | 0060, 0063 | Reporte financiero (con «Planilla» y rendimiento por mecánico) y su eliminación | `064` |
| MOD-09 | 0065 | Modelos de motos con mayor salida, por tipo de vehículo | `066` |

Además: el kardex de MOD-03 se ordena por el orden real de los movimientos (PR #9).

## Pendiente

| ILA | Qué falta | Depende de |
|---|---|---|
| 0064 | Productos más vendidos | Integrante 3: tabla de ventas de productos |
| 0061, 0062 | PDF generado por el servidor (BTN-70); hoy solo la impresión del navegador | Acordar una dependencia con el equipo |

Fuera de las ILA: publicar la rama (Pull Request a `main`).

## Decisiones que conviene conocer

- «Mecánico activo» es todo empleado con rol `MECANICO`; no tienen estado.
- Un empleado con ingresos de taller no se puede dar de baja (ILA-0030).
- El rendimiento por mecánico del reporte se calcula al consultar y no se guarda: en un reporte antiguo puede no coincidir con el resumen por área guardado.

El resto de supuestos y desviaciones está en las notas de [requisitos/estado.md](requisitos/estado.md).

## Al continuar

1. Lee este documento, [ACUERDOS.md](../ACUERDOS.md) («Avisos al equipo») y [requisitos/estado.md](requisitos/estado.md).
2. Aplica los scripts nuevos según [ejecucion.md](ejecucion.md#después-de-actualizar-main).
3. Scripts del Integrante 1: rango `060` a `079`.
4. Actualiza este documento al cerrar o publicar una entrega.
