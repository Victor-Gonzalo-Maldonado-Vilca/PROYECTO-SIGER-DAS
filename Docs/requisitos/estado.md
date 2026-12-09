# Estado de implementación por módulo

> Cruce del snapshot del Drive (2026-11-29) con la tabla de [avance por caso de uso](../avance.md) (en las notas de abajo, «README») y con los casos de uso presentes en `backend/src/aplicacion/`. Sirve para repartir el trabajo pendiente entre los 3 integrantes.

Leyenda: ✅ implementado · ◐ parcial · ⬜ pendiente. **Tamaño (estimado):** S/M/L según el número de validaciones y mensajes de la ESP (S ≤ 6, M 7–10, L ≥ 11). Es una estimación orientativa, no una medida de esfuerzo.

## Resumen

| Módulo | ✅ | ◐ | ⬜ | Pendiente (S/M/L) |
|---|---|---|---|---|
| MOD-01 Seguridad y Permisos | 9 | 0 | 0 | 0/0/0 |
| MOD-02 Órdenes de Servicio | 11 | 0 | 0 | 0/0/0 |
| MOD-03 Inventario y Repuestos | 11 | 0 | 0 | 0/0/0 |
| MOD-04 Ventas y Proformas | 10 | 0 | 0 | 0/0/0 |
| MOD-05 Clientes | 4 | 0 | 0 | 0/0/0 |
| MOD-06 Proveedores | 4 | 0 | 0 | 0/0/0 |
| MOD-07 Personal / RR.HH. | 9 | 0 | 0 | 0/0/0 |
| MOD-08 Comprobantes de Pago (incluye EDU-0018) | 9 | 0 | 0 | 0/0/0 |
| MOD-09 Financiero y Reportes | 19 | 0 | 0 | 0/0/0 |
| **Total (86 ILA)** | **86** | **0** | **0** | |

## MOD-01 — Seguridad y Permisos

| EDU | ILA | ESP | Título | CU | Estado | Tamaño | Nota |
|---|---|---|---|---|---|---|---|
| EDU-0008 | ILA-0031 | ESP-0031 | Registrar Perfil de Permisos | CU-SEG-07 | ✅ | — | Pantalla «Perfiles» (INT-031); MOD-07, MOD-09 y MOD-01 solo para el rol Gerente; nombre único (script 024). |
| EDU-0008 | ILA-0032 | ESP-0032 | Consultar Perfil de Permisos | CU-SEG-08 | ✅ | — | Buscador INP-58 por nombre o rol y detalle MOD-11 con los módulos restringidos resaltados. |
| EDU-0008 | ILA-0033 | ESP-0033 | Actualizar Perfil de Permisos | CU-SEG-09 | ✅ | — | MOD-12 con rol de solo lectura; bloqueo optimista (script 025); siempre alguien con MOD-01; cambios aplicados de inmediato. |
| EDU-0008 | ILA-0034 | ESP-0034 | Eliminar Perfil de Permisos | CU-SEG-10 | ✅ | — | MOD-13 con LBL-18; MSG-101 si hay cuentas activas con ese perfil; sin borrar perfiles con cuentas desactivadas ni PRF-01. |
| EDU-0017 | ILA-0066 | ESP-0066 | Inicio de Sesión y Restricción de Acceso por Perfil | — | ✅ | — | README: EDU-0017 «Inicio de sesión con JWT y RBAC». |
| EDU-0017 | ILA-0067 | ESP-0067 | Registro y Consulta de Cuentas de Usuario | CU-SEG-03 | ✅ | — | Pantalla «Usuarios» (INT-067); la cuenta se crea para un empleado sin cuenta (CU-SEG-03). |
| EDU-0017 | ILA-0068 | ESP-0068 | Consulta de Cuenta de Usuario | CU-SEG-04 | ✅ | — | Misma pantalla «Usuarios»: BTN «Ver detalle» abre LBL-40 con el último acceso; MSG-156 sin coincidencias. |
| EDU-0017 | ILA-0069 | ESP-0069 | Actualización de Perfil y Contraseña de Cuenta de Usuario | CU-SEG-05 | ✅ | — | «Editar» en LBL-40; bloqueo optimista (script 022) y siempre un Gerente activo (RN-SEG-10). |
| EDU-0017 | ILA-0070 | ESP-0070 | Desactivación de Cuenta de Usuario | CU-SEG-06 | ✅ | — | BTN-91 en TBL-46 y modal LBL-41; baja lógica con fecha (script 023), RN-SEG-10 y revocación de sesiones abiertas. |

## MOD-02 — Órdenes de Servicio

| EDU | ILA | ESP | Título | CU | Estado | Tamaño | Nota |
|---|---|---|---|---|---|---|---|
| EDU-0001 | ILA-0001 | ESP-0001 | Registro inicial de orden de servicio | CU-TAL-01 | ✅ | — |  |
| EDU-0001 | ILA-0002 | ESP-0002 | Consulta de órdenes de servicio registradas | — | ✅ | — | Búsqueda INP-07, «Ver detalle» de solo lectura con firma e historial (TBL-03) y MSG-39 literal. |
| EDU-0001 | ILA-0003 | ESP-0003 | Actualización de información de la orden de servicio | CU-TAL-03 | ✅ | — | Edita también la placa (MSG-25); con firma de conformidad la placa no cambia (`ORDEN-CON-FIRMAS`). |
| EDU-0001 | ILA-0004 | ESP-0004 | Eliminación de órdenes de servicio registradas | — | ✅ | — | Solo `RECEPCIONADO` sin firmas ni movimientos; MSG-31 a MSG-34 literales, motivo en la auditoría. |
| EDU-0002 | ILA-0005 | ESP-0005 | Registro de Repuestos Utilizados en Orden de Servicio | CU-TAL-05 + CU-TAL-09 | ✅ | — |  |
| EDU-0002 | ILA-0006 | ESP-0006 | Actualización de Repuestos en Orden de Servicio | CU-TAL-06 (⚠️ asumido) | ✅ | — |  |
| EDU-0002 | ILA-0007 | ESP-0007 | Vinculación de Repuestos y Servicios con Comprobante de Pago | CU-TAL-08 | ✅ | — |  |
| EDU-0019 | ILA-0075 | ESP-0075 | Registro de Conformidad de Servicio | — | ✅ | — |  |
| EDU-0019 | ILA-0076 | ESP-0076 | Consulta e Historial de Conformidades de Servicio | — | ✅ | — | Filtros INP-18/19/20, rango validado, LBL-06, MSG-06 y detalle con firma. |
| EDU-0019 | ILA-0077 | ESP-0077 | Actualización de una Conformidad de Servicio | — | ✅ | — | Solo kilometraje y observaciones, con `version` (script `044`). MSG-07 lleva el motivo, como MSG-05. |
| EDU-0019 | ILA-0078 | ESP-0078 | Eliminación de una Conformidad de Servicio | — | ✅ | — | ESP-0078 se titula «Actualización…» pero describe la eliminación. Bloquea con MSG-08 si la orden tiene comprobante vinculado; la orden vuelve a `POR_ENTREGAR`. |

## MOD-03 — Inventario y Repuestos

| EDU | ILA | ESP | Título | CU | Estado | Tamaño | Nota |
|---|---|---|---|---|---|---|---|
| EDU-0009 | ILA-0035 | ESP-0035 | Registrar Categoría de Productos y Servicios | CU-INV-01..03 | ✅ | — |  |
| EDU-0009 | ILA-0036 | ESP-0036 | Consultar Categoría de Productos y Servicios | CU-INV-01..03 | ✅ | — |  |
| EDU-0009 | ILA-0037 | ESP-0037 | Actualizar Categoría de Productos y Servicios | CU-INV-01..03 | ✅ | — |  |
| EDU-0009 | ILA-0038 | ESP-0038 | Eliminar Categoría de Productos y Servicios | CU-INV-01..03 | ✅ | — |  |
| EDU-0012 | ILA-0049 | ESP-0049 | Configurar umbral mínimo de stock por producto | CU-INV-07..10 (⚠️) | ✅ | — | Pestaña «Alertas de stock» (INT-049): solo el Gerente; INSERT o UPDATE del umbral, MSG-133 a MSG-135. Al guardar se evalúa la alerta con el umbral nuevo. |
| EDU-0012 | ILA-0050 | ESP-0050 | Generar notificación automática de stock mínimo | CU-INV-07..10 (⚠️) | ✅ | — | Script `043`; toda salida (almacén, repuestos de orden, venta de repuestos) evalúa el umbral en su transacción; una alerta activa por producto (MSG-136). |
| EDU-0012 | ILA-0051 | ESP-0051 | Visualizar estado de stock mediante semáforo | CU-INV-08 (⚠️) | ✅ | — | Semáforo (holgura 1.5, sin valor en la ficha), «Sin configurar», filtro SEL-28 y MSG-137. |
| EDU-0012 | ILA-0052 | ESP-0052 | Resolver automáticamente alerta de stock mínimo al reabastecer | CU-INV-07..10 (⚠️) | ✅ | — | La entrada que supera el umbral pasa la alerta a RESUELTA con fecha, sin borrarla (MSG-174). |
| EDU-0013 | ILA-0053 | ESP-0053 | Registrar entrada de producto | CU-INV-04 | ✅ | — |  |
| EDU-0013 | ILA-0054 | ESP-0054 | Registrar salida de producto | CU-INV-05 | ✅ | — |  |
| EDU-0013 | ILA-0055 | ESP-0055 | Consultar información de inventario | CU-INV-06 | ✅ | — |  |

## MOD-04 — Ventas y Proformas

| EDU | ILA | ESP | Título | CU | Estado | Tamaño | Nota |
|---|---|---|---|---|---|---|---|
| EDU-0004 | ILA-0012 | ESP-0012 | Registrar los datos de la venta de motos | — | ✅ | — |  |
| EDU-0004 | ILA-0013 | ESP-0013 | Consultar las ventas de motos registradas | — | ✅ | M | Filtros INP-36/37/38/01 con BTN-16, LBL-06 con el total, MOD-02 de detalle (BTN-27), MSG-49 y MSG-50 literales (`GET /ventas-moto/consulta`). Probado con la BD (`ventasEliminar.integracion.test.ts`). |
| EDU-0004 | ILA-0014 | ESP-0014 | Actualizar la información de las ventas de motos | CU-VEN-08 (⚠️ inferido) | ✅ | — | README: CU-VEN-08 (correspondencia inferida). |
| EDU-0004 | ILA-0015 | ESP-0015 | Eliminar registros de ventas de motos | — | ✅ | M | `EliminarVentaMoto` (solo Gerente): MSG-51 si hay comprobante vigente, LBL-04 en el modal, DELETE de venta y moto en una transacción con auditoría, MSG-53. Probado con la BD (`ventasEliminar.integracion.test.ts`). |
| EDU-0004 | ILA-0016 | ESP-0016 | Generar el comprobante de venta de moto | — | ✅ | M | Comprobante «Listo para emisión» (D3). Pestaña «Generar comprobante» en «Venta de motos» (BTN-30, vista previa, BTN-21) con MSG-54 y MSG-55. Backend probado con la BD (`mod08.integracion.test.ts`). |
| EDU-0004 | ILA-0017 | ESP-0017 | Asociar la venta de moto con el cliente correspondiente | CU-VEN-10 | ✅ | — |  |
| EDU-0021 | ILA-0083 | ESP-0083 | Registro de Proformas | CU-VEN-01 | ✅ | — |  |
| EDU-0021 | ILA-0084 | ESP-0084 | Consulta de Proformas Registradas | CU-VEN-02 | ✅ | — |  |
| EDU-0021 | ILA-0085 | ESP-0085 | Actualización de la Información de las Proformas | CU-VEN-03 | ✅ | — |  |
| EDU-0021 | ILA-0086 | ESP-0086 | Eliminación de Proformas Registradas | CU-VEN-04 | ✅ | — |  |

## MOD-05 — Clientes

| EDU | ILA | ESP | Título | CU | Estado | Tamaño | Nota |
|---|---|---|---|---|---|---|---|
| EDU-0020 | ILA-0079 | ESP-0079 | Registro de Clientes | CU-CLI-01..05 | ✅ | — |  |
| EDU-0020 | ILA-0080 | ESP-0080 | Consulta de Información de Clientes | CU-CLI-01..05 | ✅ | — |  |
| EDU-0020 | ILA-0081 | ESP-0081 | Actualización de Datos de Clientes | CU-CLI-01..05 | ✅ | — |  |
| EDU-0020 | ILA-0082 | ESP-0082 | Eliminación de Registros de Clientes | CU-CLI-01..05 | ✅ | — |  |

## MOD-06 — Proveedores

| EDU | ILA | ESP | Título | CU | Estado | Tamaño | Nota |
|---|---|---|---|---|---|---|---|
| EDU-0006 | ILA-0023 | ESP-0023 | Registrar Proveedor | — | ✅ | — |  |
| EDU-0006 | ILA-0024 | ESP-0024 | Consultar Proveedor | — | ✅ | — |  |
| EDU-0006 | ILA-0025 | ESP-0025 | Actualizar Proveedor | — | ✅ | — |  |
| EDU-0006 | ILA-0026 | ESP-0026 | Eliminar Proveedor | — | ✅ | — | Sin tablas relacionadas todavía: la verificación de dependencias (MSG-83) está preparada y hoy siempre pasa. |

## MOD-07 — Personal / RR.HH.

| EDU | ILA | ESP | Título | CU | Estado | Tamaño | Nota |
|---|---|---|---|---|---|---|---|
| EDU-0007 | ILA-0027 | ESP-0027 | Registrar Empleado | CU-PER-01 | ✅ | — | El sueldo inicial va a `tab_sueldo_empleado` como sueldo vigente (ver avance.md). |
| EDU-0007 | ILA-0028 | ESP-0028 | Consultar Empleado | CU-PER-02 | ✅ | — | El detalle MOD-08 muestra el sueldo vigente de `tab_sueldo_empleado`. |
| EDU-0007 | ILA-0029 | ESP-0029 | Actualizar Empleado | CU-PER-03 | ✅ | — | El sueldo editado actualiza el sueldo vigente de `tab_sueldo_empleado`. |
| EDU-0007 | ILA-0030 | ESP-0030 | Eliminar Empleado | CU-PER-04 | ✅ | — | Referencias revisadas a través de la cuenta vinculada y los pagos de sueldo (ILA-0048). |
| EDU-0011 | ILA-0044 | ESP-0044 | Registrar sueldo base de empleado | CU-PER-05 | ✅ | — | Pantalla «Sueldos» (INT-044), solo Gerente. |
| EDU-0011 | ILA-0045 | ESP-0045 | Consultar historial de pagos por empleado y período | CU-PER-06 | ✅ | — | Filtros SEL-26 y SEL-14 en la pestaña «Pagos» de Sueldos, solo Gerente. |
| EDU-0011 | ILA-0046 | ESP-0046 | Actualizar sueldo de empleado | CU-PER-07 | ✅ | — | MOD-20 desde BTN-03 en TBL-33, solo Gerente. |
| EDU-0011 | ILA-0047 | ESP-0047 | Eliminar registro de sueldo de empleado | CU-PER-08 | ✅ | — | MOD-21 desde BTN-04 en TBL-33; los pagos se conservan sin la referencia al sueldo. |
| EDU-0011 | ILA-0048 | ESP-0048 | Registrar pago de sueldo | CU-PER-09 | ✅ | — | `tab_pago_sueldo` (script 021); fuente de los gastos de planilla de MOD-09. |

## MOD-08 — Comprobantes de Pago

| EDU | ILA | ESP | Título | CU | Estado | Tamaño | Nota |
|---|---|---|---|---|---|---|---|
| EDU-0005 | ILA-0018 | ESP-0018 | Emitir boleta de venta para clientes personas naturales | — | ✅ | — |  |
| EDU-0005 | ILA-0019 | ESP-0019 | Emitir factura para clientes con personería jurídica | — | ✅ | L | Pestaña «Factura» (serie F001, regla de RUC). Probada con la BD (`mod08.integracion.test.ts`). |
| EDU-0005 | ILA-0020 | ESP-0020 | Generar el comprobante al aceptar el presupuesto o realizar la compra | — | ✅ | L | Pestaña «Generar»: tipo por personería (DNI boleta, RUC factura) para ventas de moto, de repuestos y órdenes. Probada con la BD (`mod08.integracion.test.ts`). |
| EDU-0005 | ILA-0021 | ESP-0021 | Eliminar un comprobante antes de su emisión definitiva | — | ✅ | L | Pestaña «Pendientes»; solo BORRADOR/LISTO sin número (MSG-69). El origen no cambia de estado hasta que SUNAT acepta, por eso no hay UPDATE de restauración. Probada con la BD (`mod08.integracion.test.ts`). |
| EDU-0005 | ILA-0022 | ESP-0022 | Emitir comprobantes directamente a través de la plataforma de la SUNAT | — | ✅ | L | Pestaña «Envío SUNAT»: el número se toma al confirmar. Si SUNAT no responde el comprobante ya queda numerado y el job reintenta (la ilación dice que sigue «Listo»). SUNAT sigue simulada. Probada con la BD (`mod08.integracion.test.ts`). |

## MOD-09 — Financiero y Reportes

| EDU | ILA | ESP | Título | CU | Estado | Tamaño | Nota |
|---|---|---|---|---|---|---|---|
| EDU-0003 | ILA-0008 | ESP-0008 | Registrar tipos de transacción del negocio | — | ✅ | — |  |
| EDU-0003 | ILA-0009 | ESP-0009 | Consultar los tipos de transacción registrados | — | ✅ | — |  |
| EDU-0003 | ILA-0010 | ESP-0010 | Actualización de información de tipos de transacción | — | ✅ | — |  |
| EDU-0003 | ILA-0011 | ESP-0011 | Eliminar tipos de transacción | — | ✅ | — |  |
| EDU-0010 | ILA-0039 | ESP-0039 | Registro de Gasto Operativo | — | ✅ | — |  |
| EDU-0010 | ILA-0040 | ESP-0040 | Consulta de Gastos Operativos | — | ✅ | — |  |
| EDU-0010 | ILA-0041 | ESP-0041 | Actualización de Gastos Operativos | — | ✅ | — |  |
| EDU-0010 | ILA-0042 | ESP-0042 | Eliminación de Gastos Operativos | — | ✅ | — |  |
| EDU-0010 | ILA-0043 | ESP-0043 | Calcular utilidad del período | — | ✅ | — |  |
| EDU-0014 | ILA-0056 | ESP-0056 | Registro de Ingreso por Área de Negocio | — | ✅ | — | «Servicio de Taller» con mecánico responsable (script `067`). |
| EDU-0014 | ILA-0057 | ESP-0057 | Eliminar Ingreso Registrado (con Auditoría) | — | ✅ | — |  |
| EDU-0014 | ILA-0058 | ESP-0058 | Desglose de Ingresos del Área de Servicio por Mecánico | — | ✅ | — | En la pantalla «Ingresos». |
| EDU-0014 | ILA-0059 | ESP-0059 | Consulta de Total de Ingresos por Área y Período | — | ✅ | — |  |
| EDU-0015 | ILA-0060 | ESP-0060 | Generación y Visualización de Reporte Financiero por Período | — | ✅ | — |  |
| EDU-0015 | ILA-0061 | ESP-0061 | Exportación e Impresión de Reporte Financiero | — | ✅ | — | Exportar PDF (BTN-70) e imprimir (BTN-71). |
| EDU-0015 | ILA-0062 | ESP-0062 | Exportación e Impresión de Reporte Financiero | — | ✅ | — | Duplicado de ILA-0061 en el Drive; implementado una sola vez. |
| EDU-0015 | ILA-0063 | ESP-0063 | Eliminación de Reporte Financiero Generado por Error | — | ✅ | — | Motivo auditado en la misma transacción. |
| EDU-0016 | ILA-0064 | ESP-0064 | Visualización de Productos Más Vendidos por Período y Categoría | — | ✅ | — | Sobre las ventas de repuestos (script 040). |
| EDU-0016 | ILA-0065 | ESP-0065 | Visualización de Modelos de Motos con Mayor Salida por Período | — | ✅ | — | Tipo de vehículo en `tab_moto` (script 066). |

## MOD-08 — Datos fiscales (EDU-0018)

El Drive no asigna módulo a EDU-0018; el equipo la ubicó en MOD-08 el 2026-11-29. Solo el Gerente puede gestionarla.

| EDU | ILA | ESP | Título | CU | Estado | Tamaño | Nota |
|---|---|---|---|---|---|---|---|
| EDU-0018 | ILA-0071 | ESP-0071 | Registro de Datos Fiscales y Representación Legal | — | ✅ | M | Pantalla «Datos fiscales» (solo Gerente). Probada con la BD (`mod08.integracion.test.ts`). |
| EDU-0018 | ILA-0072 | ESP-0072 | Visualización de Datos Fiscales y Representación Legal | — | ✅ | S | MSG-02 y paso al registro inicial. Probada con la BD (`mod08.integracion.test.ts`). |
| EDU-0018 | ILA-0073 | ESP-0073 | Actualización de Datos Fiscales y Representación Legal | — | ✅ | M | Bloqueo optimista por `version`. Probada con la BD (`mod08.integracion.test.ts`). |
| EDU-0018 | ILA-0074 | ESP-0074 | Eliminación de Datos Fiscales o Representación Legal | — | ✅ | M | Baja lógica (D5): los comprobantes ya emitidos conservan su emisor. Probada con la BD (`mod08.integracion.test.ts`). |

## Observaciones para el reparto

- **Sin CU en el Drive:** ningún EDU/ILA/ESP cita códigos CU-*. Los CU de esta tabla vienen del README; los marcados ⚠️ no están confirmados.
- **MOD-01:** el inicio de sesión (ILA-0066), las cuentas de usuario (ILA-0067 a ILA-0070) y los perfiles de permisos (ILA-0031 a ILA-0034) están hechos: módulo completo.
- **MOD-02:** completo (ILA-0002 a ILA-0004 y ILA-0076 a ILA-0078 en la fase 4 del Integrante 3).
- **MOD-03:** completo con las alertas persistentes de stock mínimo (ILA-0049 a ILA-0052).
- **MOD-04:** completo (venta de motos y proformas).
- **MOD-08:** completo: boleta, factura, comprobante general, eliminación antes de emitir y emisión en SUNAT (simulada), más los datos fiscales (EDU-0018).
- **MOD-07** está completo. **MOD-09** tiene los tipos de transacción (ILA-0008 a ILA-0011) los gastos operativos (ILA-0039 a ILA-0042) y los ingresos (ILA-0056, ILA-0057 e ILA-0059); la utilidad del período (ILA-0043) y los reportes financieros (ILA-0060 a ILA-0063, con exportación a PDF e impresión); el desglose de ingresos por mecánico (ILA-0058); y las estadísticas de productos y modelos más vendidos (ILA-0064 e ILA-0065).
- **EDU-0018 (ILA-0071 a ILA-0074):** asignada a MOD-08, que usa el RUC de la empresa; restringida al Gerente.
> - ILA-0008 a ILA-0011: el permiso se aplica como el módulo `MOD-09` (solo el Gerente), aunque la ilación nombra al recepcionista. La ilación no define los motivos de SEL-11; se usan «Registrado por error», «Registro duplicado», «Línea de negocio descontinuada» y «Otro». El texto de MSG-42 se toma de ESP-0011. Las cuatro interfaces se unifican en una pantalla.
> - ILA-0011: ninguna tabla referencia a los tipos de transacción; `tieneOperacionesActivas` devuelve siempre falso (MSG-44 preparado) y debe ampliarse al crear la primera relación.
> - ILA-0039 a ILA-0042: el permiso es el del módulo `MOD-09`. En ILA-0041 se usan MSG-35, MSG-36, MSG-115 y MSG-116 (la ilación los numera de dos formas) y la fecha también se valida al editar (MSG-37). La categoría «Otros» se agregó a las tres de la ilación. No hay campo de comprobante porque la ilación no define su control. Una categoría inexistente responde `VAL-GASTO` y una edición concurrente `GASTO-MODIFICADO`.
> - ILA-0056: «Servicio de Taller» exige un mecánico (SEL-21), guardado en `tab_ingreso.empleado_id` (script `067`); en otras áreas se ignora. «Mecánico activo» es todo empleado con rol `MECANICO`, porque no tienen estado; quien tenga ingresos de taller no se puede dar de baja (ILA-0030). Los textos de LBL-20, LBL-22 y LBL-27 salen de la ESP porque la ilación no los define. No se admiten fechas futuras: INP-64 solo se justifica para registros retroactivos.
> - ILA-0058: la sección está en la pantalla «Ingresos»; los textos de LBL-24 salen de la ESP. TBL-30 ordena por monto; «servicios atendidos» es la cantidad de ingresos; un período sin ingresos muestra la tabla vacía.
> - ILA-0057: todavía no hay reportes cerrados o conciliados, así que cualquier ingreso se puede eliminar.
> - ILA-0060: como la ilación pide egresos por área y ILA-0039 no la registra, el gasto tiene un **área opcional** (script `064`); los gastos sin área salen en la fila «Gastos generales», solo con «Todas las áreas». TBL-38 acompaña a «Todas las áreas» y a «Servicio de Taller»; se guarda con el reporte (script `070`). Los reportes anteriores a ese script no tienen copia: se calcula al consultar y la pantalla lo indica. Los sueldos pagados del período (`tab_pago_sueldo`) suman a los egresos en una fila «Planilla», sin área y solo con «Todas las áreas». El tipo de período o el área desconocidos responden `VAL-REPORTE`. GRF-01 se dibuja con barras nativas del navegador.
> - ILA-0061/0062: BTN-70 genera en el navegador un PDF A4 igual a la vista (`jspdf` + `html2canvas-pro`, ADR 0010), registra la exportación (script `065`), descarga `REP-XXXX.pdf` y solo entonces muestra MSG-143. BTN-71 abre la impresión del navegador sin registro ni mensaje, porque el navegador no informa si se imprimió o se canceló (desvío consciente del paso 7). El backend conserva su generador de PDF propio, que la interfaz ya no descarga.
> - ILA-0061: en el historial, un inicio posterior al fin responde MSG-140 (la ilación no define mensaje para el buscador); con una sola fecha se filtra igual.
> - ILA-0063: el texto de LBL-39 sale de la ESP. Motivo vacío o de más de 200 caracteres responde MSG-146.
> - ILA-0064: `Tab_VTA` son las ventas de repuestos (`tab_venta_repuesto`); los repuestos imputados a órdenes de servicio no cuentan como venta. Está en «Estadísticas de ventas»; el permiso es el del módulo `MOD-09`. Una categoría mal formada responde `VAL-CATEGORIA`.
> - Venta de repuestos: ninguna ILA la define; es soporte (D4 de [integrante-3.md](../integrante-3.md)) y está en «Inventario», pestaña «Venta de repuestos», para Gerente y Vendedor.
> - ILA-0065: el tipo de vehículo se guarda en `tab_moto` (script `066`) y se elige al registrar la venta (ILA-0012), «Moto» por defecto; las motos anteriores y las recibidas en el taller quedan como «Moto». El ranking agrupa por marca, modelo y tipo (TBL-43 muestra el puesto en lugar de un código de modelo, que no existe) y cuenta toda venta registrada, con la fecha de Lima.
> - ILA-0043: la utilidad es global (ingresos menos gastos operativos y sueldos pagados en el período, mostrados por separado), sin separar por área. La ilación solo nombra los gastos operativos; los sueldos se suman por acuerdo del equipo; está en la pantalla «Gastos operativos». Una fecha vacía también responde MSG-113.
