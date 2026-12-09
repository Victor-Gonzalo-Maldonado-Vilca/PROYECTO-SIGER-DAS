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
3. Antes de pedir revisión: `pnpm test` y `pnpm typecheck` en `backend/`, `pnpm test` y `pnpm build` en `frontend/`.
4. El CI de GitHub (`.github/workflows/ci.yml`) debe quedar en verde.
5. Otro integrante revisa y aprueba.
6. Al integrar, avisa si hay un script nuevo en `db/init/` y anótalo en [Después de actualizar `main`](Docs/ejecucion.md#después-de-actualizar-main).

## Avisos al equipo

| Aviso | Para | Qué hacer |
|---|---|---|
| Despliegue (rama `integrante-1-despliegue`): frontend en Vercel, backend en Render y base en Neon; archivos `render.yaml`, `frontend/vercel.json` y `db/cargar-neon.sh`; variable nueva `DB_SSL` (sin definir en local). La contraseña de los usuarios de prueba ya no está escrita en el repositorio | Todos | Nada en local. Un script nuevo de `db/init` también hay que aplicarlo en Neon: [Volver a desplegar](Docs/despliegue.md#volver-a-desplegar). La contraseña se pide al equipo. |
| Rediseño de la interfaz (rama `integrante-1-rediseno-web-v2`): React + Tailwind + shadcn/ui; se borraron `frontend/src/estilos.css` y `DESIGN_SYSTEM.md`; dependencias nuevas `cmdk`, `sonner`, `recharts`, `jspdf` y `html2canvas-pro` (ADR 0006-0010, en Propuesta). Sin cambios en el backend ni en `db/init` | Todos | Correr `pnpm install` en `frontend/`. Pantallas nuevas: componentes de `frontend/src/componentes/` y reglas de `DESIGN.md` (§8 modales; Buscar antes que Limpiar filtro; montos con `soles()`). Revisar y votar las ADR 0006-0010. |
| Ya están en `main` los scripts `061` a `065` (MOD-09) | Todos | Aplicarlos en la base local: [Después de actualizar `main`](Docs/ejecucion.md#después-de-actualizar-main). |
| El kardex ahora se ordena por el orden real de los movimientos (PR #9, MOD-03) | Integrante 3 | Tenerlo en cuenta: no ordenar movimientos por `fecha`, que es la hora de inicio de la transacción. |
| ILA-0065 entregada: la venta de moto (MOD-04) tiene selector de tipo de vehículo, «Moto» por defecto (script `066`) | Todos; Integrante 3 por la pantalla de ventas | Aplicar `066` antes de probar; las motos existentes quedan como «Moto». |
| La utilidad y el reporte financiero ya suman los pagos de `tab_pago_sueldo`; hay datos demo opcionales (script `068`) | Integrante 2 | Si cambia `tab_pago_sueldo` (`monto`, `fecha_pago`), avisar: MOD-09 depende de esas columnas. |
| ILA-0056 completa: el ingreso de taller guarda el mecánico (script `067`; datos demo opcionales, `069`) y la baja de empleado también revisa esos ingresos | Todos; Integrante 2 por ILA-0030 | Aplicar `067` antes de probar: sin él fallan el registro de ingresos y la baja de empleado. |
| El reporte financiero guarda el rendimiento por mecánico (script `070`) y se exporta a PDF | Todos | Aplicar `070` antes de probar: sin él no se generan ni se consultan reportes. |
| ILA-0064 entregada sobre la venta de repuestos (`tab_venta_repuesto` y `tab_detalle_venta_repuesto`, script `040`; se registra con `POST /inventario/ventas-repuesto`) | Todos; Integrante 3 | Aplicar `040`. Si cambia `producto_id`, `cantidad`, `subtotal` o `fecha`, avisar: MOD-09 depende de esas columnas. |
| La venta de repuestos ya tiene pantalla: «Inventario», pestaña «Venta de repuestos» (Gerente y Vendedor), sin cambios en el backend | Todos; Integrante 3 | Revisarla: es soporte de su decisión D4. |
| Datos fiscales con baja lógica (script `041`) y comprobante en `BORRADOR`/`LISTO` con serie y número opcionales (script `042`) | Todos | Aplicar `041` y `042` antes de probar MOD-08. Sin datos fiscales activos no se emite ningún comprobante. |
| Conformidad editable (script `044`: `tab_cs.observaciones` y `version`) y nuevas rutas `DELETE /ordenes/:id` y `PUT`/`DELETE /conformidades/:id` | Todos | Aplicar `044` antes de probar MOD-02. `GET /conformidades` ahora devuelve `{ total, filas }`. |
| Alertas de stock mínimo (script `043`): toda salida y entrada de stock evalúa el umbral en su transacción | Todos; Integrante 1 por ILA-0064 | Aplicar `043`. Si borra productos en pruebas, borre antes sus filas de `tab_alerta_stock`. Quien descuente stock fuera de `descontarStock` debe llamar a `evaluarAlertaStock`. |

## Para no chocar

**Scripts de base de datos.** Cada uno usa su rango; así no se repiten números:

| Integrante | Rango | Motivo del orden |
|---|---|---|
| 2 | `020`–`039` | Empleados van primero |
| 3 | `040`–`059` | Comprobantes antes de reportes |
| 1 | `060`–`079` | Depende de los anteriores |

Un script no puede depender de otro con número mayor.

**Archivos compartidos.** `main.ts`, `rutas.ts`, `UnidadDeTrabajo.ts`, `UnidadDeTrabajoTypeORM.ts`, `esquemas.ts`, `permisos.ts`, `App.tsx`, `tipos.ts` e `index.css`: agrega tu bloque sin reordenar lo ajeno e integra pronto.

## Definición de terminado

- Cumple la ilación y la especificación, con sus mensajes `MSG-*` literales.
- Permisos verificados en la ruta y en el caso de uso.
- Pruebas del caso de uso en verde.
- [avance.md](Docs/avance.md) y [estado.md](Docs/requisitos/estado.md) actualizados.
- Sigue [AGENTS.md](AGENTS.md) y [DESIGN.md](DESIGN.md).
