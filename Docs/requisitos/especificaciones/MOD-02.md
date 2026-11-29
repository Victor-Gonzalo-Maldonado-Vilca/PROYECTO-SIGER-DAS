# Especificaciones — MOD-02 Órdenes de Servicio

> Snapshot del Drive extraído el 2026-11-29. Fuente: carpeta «Elicitación de Requisitos». Se transcribe solo la última versión de cada documento. Ver [README](../README.md).

## ESP-0001 — Registrar Orden de Servicio

- **Versión / fecha:** 2.0.0 · 19/06/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0001 · **Artefactos:** INT-001, INP-01..INP-06, SEL-01, LBL-01, LBL-03, BTN-01, BTN-02, BTN-06, MSG-23..MSG-30, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «GestionOrdenes»: «El actor no cuenta con los permisos necesarios para registrar órdenes de servicio.»
- Conexión: «Sin conexión con la base de datos db_siger.»
- Tabla Tab_orden_servicio: «La tabla Tab_orden_servicio no está inicializada u operativa.»
- Catálogo de tipos de servicio («Mantenimiento», «Reparación») cargado: «El catálogo de tipos de servicio no está disponible o desactualizado.»

**Procedimiento:**
1. El actor accede a «Gestión de Órdenes de Servicio»; se renderiza INT-001.
2. BTN-06 habilita el formulario (INP-01..INP-05, SEL-01, INP-06); SEL-01 se carga desde el catálogo de tipos de servicio.
3. Captura de datos y clic en BTN-01.
4. Nombres vacío → MSG-23 «Campo Nombres y Apellidos vacío.»
5. Teléfono vacío o con formato inválido → MSG-24 «Campo Teléfono vacío o con formato inválido.»
6. Placa vacía o con formato inválido → MSG-25 «Campo Placa vacío o con formato inválido.»
7. Tipo de servicio nulo → MSG-28 «Tipo de Servicio sin Seleccionar.»
8. Descripción vacía → MSG-29 «Campo Descripción del Servicio vacío.»
9. Ya existe una orden activa para la placa → MSG-30 «Orden Activa Existente para la Moto.»
10. Genera número de orden y fecha/hora de recepción; en una transacción inserta en Tab_orden_servicio con estado «Recepcionado» y confirma.
11. Muestra LBL-01 (número y fecha) y LBL-03 «Recepcionado»; limpia INT-001.
12. Alternativo BTN-02: descarta los cambios del formulario y retorna a la vista principal.

**Postcondición:** Orden persistida en Tab_orden_servicio con estado «Recepcionado» y número generado; datos del cliente y de la moto almacenados; sin otra orden activa con la misma placa (MSG-30); formulario limpio, LBL-01 y LBL-03 mostrados; conexión con db_siger disponible.

**Notas:** Número y fecha/hora se generan sin intervención del actor. La firma tripartita es un flujo posterior independiente. Obligatorios según CCI-01: INP-01, INP-02, INP-03, SEL-01, INP-06; INP-04 (Color) e INP-05 (Modelo) son opcionales (MSG-26 y MSG-27 se listan pero no se validan). INSERT dentro de una transacción atómica.

## ESP-0002 — Consultar Órdenes de Servicio

- **Versión / fecha:** 2.0.0 · 20/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0002 · **Artefactos:** INT-002, TBL-01, TBL-03, INP-07, LBL-03, BTN-05, BTN-02, BTN-06, MSG-39, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «GestionOrdenes»: «El actor no cuenta con los permisos necesarios para consultar órdenes de servicio.»
- Conexión: «Sin conexión con la base de datos db_siger.»
- Tabla Tab_orden_servicio: «La tabla Tab_orden_servicio no está inicializada u operativa.»

**Procedimiento:**
1. El actor accede a «Gestión de Órdenes de Servicio»; se renderiza INT-002 y TBL-01 se carga con todas las órdenes (nroOrden, cliente, placa, tipoServicio, estado, acciones).
2. Búsqueda (INP-07) no vacía: filtra por número de orden, placa o cliente y actualiza TBL-01; si no hay resultados → MSG-39 «No se encontraron órdenes de servicio con el criterio ingresado.»
3. BTN-05: obtiene el detalle de la fila seleccionada y lo muestra en un panel de solo lectura (INP-01..INP-06, SEL-01, LBL-03, fecha de recepción).
4. Carga TBL-03 con el historial de estados (fecha, estado, observación).
5. Alternativo BTN-02: cierra el panel de detalle y retorna a TBL-01.
6. Alternativo BTN-06: redirige a INT-001 (nueva orden).

**Postcondición:** Ningún registro de Tab_orden_servicio creado, modificado ni eliminado (solo SELECT); datos y historial recuperados completos; panel en solo lectura; TBL-01 disponible para nuevas búsquedas; conexión disponible.

**Notas:** Filtrado en tiempo real por número de orden, placa o nombre del cliente. Historial de transiciones: Recepcionado → En Proceso → Finalizado → Entregado. Tabla afectada Tab_orden_servicio (SELECT). La ESP no muestra las firmas registradas que sí menciona la ILA.

## ESP-0003 — Actualizar Información de Orden de Servicio

- **Versión / fecha:** 2.0.0 · 20/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0003 · **Artefactos:** INT-003, TBL-01, INP-07, INP-01..INP-06, SEL-01, SEL-02, LBL-01, LBL-02, LBL-03, BTN-03, BTN-01, BTN-02, MSG-23..MSG-29, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «GestionOrdenes»: «El actor no cuenta con los permisos necesarios para modificar órdenes de servicio.»
- Conexión: «Sin conexión con la base de datos db_siger.»
- Tablas Tab_orden_servicio, Tab_trazabilidad: «Las tablas requeridas no están inicializadas u operativas.»
- Al menos una orden registrada: «No existen órdenes de servicio registradas en el sistema.»

**Procedimiento:**
1. El actor accede a «Gestión de Órdenes de Servicio»; se renderiza INT-003 y TBL-01 con todas las órdenes.
2. Búsqueda/selección con INP-07; la orden se muestra en solo lectura.
3. Orden en «Entregado» → LBL-02 «Órdenes en estado Entregado no pueden editarse.»
4. BTN-03 habilita INP-01, INP-02, INP-04, INP-05, SEL-01, INP-06, SEL-02; si la orden tiene firmas, INP-03 queda en solo lectura. SEL-02 ofrece «Recepcionado», «En Proceso», «Finalizado», «Entregado».
5. BTN-01. Nombres vacío → MSG-23; Teléfono vacío o formato inválido → MSG-24; Placa vacía o formato inválido → MSG-25; Tipo de servicio nulo → MSG-28; Descripción vacía → MSG-29 (todos en LBL-02).
6. Transición inválida → LBL-02 «Transición de estado no permitida.»
7. Transacción: actualiza Tab_orden_servicio e inserta en Tab_trazabilidad (orden, usuario, fecha/hora); confirma.
8. LBL-01 «Confirmación de operación exitosa.»; LBL-03 con el nuevo estado; refresca TBL-01.
9. Alternativo BTN-02: descarta cambios, deshabilita campos y retorna a TBL-01.

**Postcondición:** Orden actualizada en Tab_orden_servicio; trazabilidad registrada con fecha, hora y usuario; transición válida; TBL-01 y LBL-03 actualizados; formulario cerrado; conexión disponible.

**Notas:** Cambio de estado (SEL-02) es el flujo más frecuente, secuencia estricta Recepcionado → En Proceso → Finalizado → Entregado. Placa bloqueada si hay firmas, por integridad documental. Órdenes «Entregado» bloqueadas como cierre comercial. Tablas: Tab_orden_servicio (UPDATE), Tab_trazabilidad (INSERT). Color y Modelo no se validan (MSG-26/27 solo listados).

## ESP-0004 — Eliminar Orden de Servicio

- **Versión / fecha:** 2.0.0 · 20/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0004 · **Artefactos:** INT-004, TBL-01, INP-07, SEL-03, INP-08, LBL-01, LBL-03, LBL-04, BTN-04, BTN-02, MSG-31..MSG-34, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «GestionOrdenes»: «El actor no cuenta con los permisos necesarios para eliminar órdenes de servicio.»
- Conexión: «Sin conexión con la base de datos db_siger.»
- Tablas Tab_orden_servicio, Tab_auditoria_orden_servicio: «Las tablas requeridas no están inicializadas u operativas.»
- Al menos una orden registrada: «No existen órdenes de servicio registradas en el sistema.»

**Procedimiento:**
1. El actor accede a «Gestión de Órdenes de Servicio»; se renderiza INT-004 y TBL-01 con todas las órdenes.
2. Selección con INP-07; LBL-03 muestra nroOrden, cliente, placa, estado y fecha de recepción.
3. Estado distinto de «Recepcionado» → LBL-02 MSG-33 «Estado de Orden no permite eliminación. Solo órdenes en estado Recepcionado pueden eliminarse.»
4. Con firmas o movimientos asociados → LBL-02 MSG-34 «Orden con Firmas o Movimientos Asociados. No puede ser eliminada.»
5. LBL-04: «¿Está seguro de eliminar la orden <nroOrden>? Esta acción es irreversible y quedará registrada en el log de auditoría.»
6. Captura SEL-03 (motivo) e INP-08 (observaciones); sin motivo → LBL-02 MSG-32 «Motivo de Eliminación no seleccionado.»
7. BTN-04. Si la orden ya no existe → LBL-02 MSG-31 «Orden de Servicio no encontrada. Puede haber sido eliminada por otro usuario.»
8. Transacción: elimina de Tab_orden_servicio e inserta en Tab_auditoria_orden_servicio (orden, usuario, fecha/hora, motivo, observaciones); confirma.
9. Cierra LBL-04; LBL-01 «Confirmación de operación exitosa. La orden ha sido eliminada y registrada en auditoría.»; actualiza TBL-01.
10. Alternativo BTN-02: cierra LBL-04, descarta cambios y retorna a TBL-01.

**Postcondición:** Orden eliminada permanentemente de Tab_orden_servicio; auditoría registrada con fecha, hora, usuario, motivo y observaciones; integridad referencial de los restantes; TBL-01 actualizado; LBL-04 cerrado; conexión cerrada tras la operación.

**Notas:** Solo eliminación física de órdenes «Recepcionado» sin firmas ni movimientos. SEL-03 obligatorio; INP-08 opcional. LBL-02 se usa para errores pero no figura en la lista de artefactos. La v1.0.0 tenía la postcondición copiada de ESP-0001 (error corregido en v2.0.0).

## ESP-0005 — Registrar Repuestos Utilizados en Orden de Servicio

- **Versión / fecha:** 2.0.0 · 06/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001, ACT-0003 · **Ilación:** ILA-0005 · **Artefactos:** INT-005, SEL-04, SEL-05, INP-09, BTN-11, BTN-04, BTN-13, BTN-14, TBL-02, LBL-03, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «GestionOrdenes»: «El actor no cuenta con los permisos necesarios.»
- Conexión: «Sin conexión con la base de datos db_siger.»
- Tablas orden_servicio, inventario, detalle_repuesto: «Las tablas requeridas no están inicializadas u operativas.»
- Órdenes en «Recepcionado» o «En Proceso»: «No existen órdenes de servicio en estado Recepcionado o En Proceso.»
- Repuestos con stock > 0: «No existen repuestos con stock mayor a cero en el inventario.»

**Procedimiento:**
1. El actor accede a «Registro de Repuestos»; se renderiza INT_0005 y el selector de orden se carga con órdenes «Recepcionado» o «En Proceso».
2. Sin orden seleccionada → LBL_04 «Debe seleccionar una orden de servicio antes de continuar.»; si hay, LBL_03 muestra su estado.
3. Sin repuesto seleccionado (búsqueda por código o nombre) → LBL_04 «Debe seleccionar un repuesto válido del inventario.»; si hay, se muestra el stock actual.
4. Cantidad ≤ 0 → LBL_04 «La cantidad debe ser un número entero mayor a cero.»; cantidad > stock → «Stock insuficiente. Stock disponible: <stock>»
5. BTN_11 (Agregar): repuesto ya en TBL_02 → «El repuesto ya fue agregado. Ajuste la cantidad en la tabla.»; si no, añade la fila (código, descripción, cantidad, acción BTN_12).
6. BTN_12: elimina la fila de TBL_02. Se repiten los pasos 3–6 según necesidad.
7. BTN_13 (Guardar): validación de integridad de TBL_02 y la orden; si falla → «Error de integridad. Verifique los datos antes de guardar.»
8. Transacción: registra el detalle de repuestos de la orden y descuenta el stock en inventario; confirma.
9. LBL_05 «Repuestos registrados correctamente en la orden <código>»; limpia INT_0005 y retorna a la vista del módulo.
10. Alternativo BTN_14 (Cancelar): descarta los cambios y retorna a la pantalla de Gestión de Órdenes.

**Postcondición:** Repuestos vinculados a la orden; inventario con el descuento exacto; registro digital de salida de repuestos generado (orden, usuario); formulario y TBL_02 vacíos; módulo listo para otro registro.

**Notas:** Registro y descuento en una sola transacción atómica; si falla cualquier paso se revierte todo. Previene duplicados en TBL-02 sugiriendo editar la cantidad. BTN-14 descarta cambios en memoria sin afectar la BD ni el estado de la orden. Tablas: tab_DOR (INSERT), tab_R (UPDATE). El pseudocódigo conserva códigos antiguos (SEL_01, SEL_02, INP_018, BTN_11..14, LBL_04, LBL_05) mientras la lista de artefactos usa SEL-04, SEL-05, INP-09, BTN-04; la ILA v02.00 usa BTN-07/BTN-01/BTN-02, LBL-01/LBL-02.

## ESP-0006 — Actualizar Repuestos en Orden de Servicio

- **Versión / fecha:** 3.0.0 · 20/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001, ACT-0003 · **Ilación:** ILA-0006 · **Artefactos:** INT-006, SEL-04, SEL-05, INP-09, BTN-08, BTN-09, BTN-01, BTN-02, TBL-02, LBL-01, LBL-02, MSG-01, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «GestionOrdenes»: «El actor no cuenta con los permisos necesarios para modificar repuestos de órdenes.»
- Conexión: «Sin conexión con la base de datos db_siger.» · Tablas Tab_orden_servicio, tab_R, tab_DOR: «Las tablas requeridas no están inicializadas u operativas.»
- Existe al menos una orden en estado «Recepcionado» o «En Proceso»: «No existen órdenes de servicio editables en el sistema.»

**Procedimiento:**
1. Selección de orden (SEL-04). Si está «Entregado»: «No se pueden modificar repuestos de una orden ya entregada.» Si está «Cancelado»: «No se pueden modificar repuestos de una orden cancelada.» Si no tiene repuestos en tab_DOR: «La orden seleccionada no tiene repuestos registrados.»
2. BTN-08 abre INT-006; el detalle actual de tab_DOR se copia a memoria y se carga en TBL-02.
3. Flujo A (agregar, SEL-05 + INP-09): stock ≤ 0 → «Stock insuficiente para: <descripción>»; ya en lista → «El repuesto ya está en la lista. Modifique la cantidad directamente.»; cantidad ≤ 0 o > stock → «Cantidad inválida o supera el stock disponible (<stock>).»
4. Flujo B (modificar INP-09): cantidad ≤ 0 o > stock → «Cantidad inválida para <descripción>. Stock: <stock>» y se restaura el valor anterior.
5. Flujo C (BTN-09): elimina la fila solo en memoria.
6. BTN-01: valida integridad de stock contra el detalle original; si falla → «Error de validación de stock. Revise las cantidades antes de guardar.»
7. Transacción atómica: calcula la diferencia de stock, actualiza tab_DOR por orden y ajusta el stock neto en tab_R; confirma.
8. LBL-01: «Repuestos de la orden <código> actualizados correctamente.»; cierra INT-006 y retorna.
9. Alternativo BTN-02: descarta cambios en memoria, cierra INT-006 y retorna.

**Postcondición:** tab_DOR actualizado; tab_R refleja el stock neto; consistencia referencial orden–detalle; transacción confirmada o revertida; conexión disponible.

**Notas:** La edición es en memoria; solo al confirmar se calcula la diferencia neta y se ajusta el stock en una única transacción, evitando descuentos parciales y condiciones de carrera si se cancela. Órdenes «Entregado» o «Cancelado» bloqueadas; SEL-04 carga solo órdenes con estado distinto de ambos.

## ESP-0007 — Vincular Comprobante de Pago a Orden de Servicio Finalizada

- **Versión / fecha:** 2.0.0 · 20/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001, ACT-0003 · **Ilación:** ILA-0007 · **Artefactos:** INT-007, SEL-04, TBL-05, TBL-06, TBL-07, TBL-02, BTN-10, BTN-11, BTN-02, LBL-05, LBL-02, LBL-01, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «GestionComercial»: «El actor no cuenta con los permisos necesarios para vincular comprobantes.»
- Conexión: «Sin conexión con la base de datos db_siger.»
- Tablas Tab_orden_servicio, Tab_comprobante, tab_DOR: «Las tablas requeridas no están inicializadas u operativas.»
- Existen órdenes «Finalizado»: «No existen órdenes de servicio en estado Finalizado.»

**Procedimiento:**
1. Selección de orden con SEL-04 (solo carga órdenes «Finalizado»). Estado distinto de «Finalizado» → LBL-02 «Solo se pueden vincular comprobantes a órdenes con estado 'Finalizado'.»
2. Sin servicios (tab_DS) o sin repuestos (tab_DOR) → LBL-02 «La orden debe contener al menos un servicio y un repuesto registrado.»
3. Renderiza INT-007: TBL-05 cliente (nombre, dni, teléfono), TBL-06 vehículo (placa, modelo, color), TBL-07 servicios (descripción, precio unitario, subtotal), TBL-02 repuestos (código, descripción, cantidad, precio unitario, subtotal).
4. BTN-10: busca el comprobante de la orden en Tab_comprobante; si no existe → LBL-02 «Pendiente de Facturación: no existe comprobante electrónico emitido para esta orden. Emita el comprobante desde el módulo EDU-0005 antes de continuar.» y bloquea BTN-11.
5. LBL-05 previsualiza: tipo, número, fecha de emisión, desglose de servicios, detalle de repuestos, subtotales de servicios y repuestos, monto total.
6. BTN-11: si la asociación no es íntegra → LBL-02 «Error inesperado al validar la asociación. Intente nuevamente o contacte al administrador.»
7. Transacción: vincula el comprobante a la orden, actualiza el estado a «Entregado» e inserta en Tab_trazabilidad (orden, comprobante, fecha/hora, usuario); confirma.
8. LBL-01 «Vinculación realizada correctamente. Orden <código> marcada como Entregada.»; retorna al detalle de la orden.
9. Alternativo BTN-02: limpia LBL-05, descarta cambios y retorna al detalle; la orden permanece «Finalizado».

**Postcondición:** Orden vinculada permanentemente al comprobante en Tab_comprobante; estado «Finalizado» → «Entregado» en una única transacción; trazabilidad (orden, comprobante, fecha-hora, usuario) registrada; servicios y repuestos asociados al documento tributario; detalle muestra «Entregado» y tablas en solo lectura; transacción confirmada.

**Notas:** Regla de cierre comercial: sin comprobante emitido en EDU-0005 no se avanza a «Entregado» (BTN-11 bloqueado, aviso «Pendiente de Facturación»). Vinculación, cambio de estado y trazabilidad son atómicos: nunca una orden «Entregada» sin comprobante. Tablas: Tab_orden_servicio (UPDATE), Tab_comprobante (SELECT; aunque el procedimiento también vincula en ella y escribe Tab_trazabilidad). La v1.0.0 usaba códigos antiguos (SEL-05, TBL-04..07, BTN-18..20, LBL-06..08).

## ESP-0075 — Registrar Conformidad de Servicio

- **Versión / fecha:** 01.00 · 14/07/26 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0075 · **Artefactos:** INT-075, SEL-04, TBL-05, TBL-06, TBL-07, PAD-01, BTN-01, BTN-02, LBL-01, LBL-02, MSG-05, CCI-01
- Nombre en la ilación: «Registro de Conformidad de Servicio».

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «PostServicio»: «El actor no cuenta con los permisos necesarios para gestionar conformidades.»
- Conexión: «Sin conexión con la base de datos db_siger.» · Tablas tab_CS, tab_OS, proforma: «Las tablas requeridas (Conformidad, Orden, Proforma) no están inicializadas u operativas.»
- Existen órdenes «En Proceso» o «Por Entregar»: «No existen órdenes de servicio en estado 'En Proceso' o 'Por Entregar' para conformar.»

**Procedimiento:**
1. El actor accede a «Gestión de Conformidades»; se renderiza INT-075. SEL-04 carga solo órdenes «En Proceso» o «Por Entregar» sin conformidad previa en tab_CS.
2. Sin orden seleccionada → LBL-02 «Debe seleccionar una orden de servicio antes de continuar.»
3. Consulta cliente, vehículo, detalle de servicios y total liquidado de la proforma; los muestra en TBL-05, TBL-06 (con kilometraje) y TBL-07 (servicios y precio total) en solo lectura.
4. El cliente firma en PAD-01; el actor hace clic en BTN-01.
5. Orden nula → «MSG-05: Error en el registro de conformidad. No se ha seleccionado una orden de servicio válida.»
6. Firma vacía → «MSG-05: Error en el registro de conformidad. La firma digital del cliente es obligatoria.»
7. Conformidad ya existente para la orden → «MSG-05: Error en el registro de conformidad. Ya existe un documento de conformidad para esta orden.»
8. Transacción: registra en tab_CS (orden, firma digitalizada, precio total) y actualiza tab_OS a estado «Finalizado»; confirma.
9. LBL-01: «Conformidad de servicio registrada y documento generado correctamente para la orden <código>»; limpia INT-075 y retorna a la pantalla principal de post-servicio.
10. Alternativo BTN-02: limpia la firma de PAD-01, descarta cambios y retorna a la pantalla de Gestión de Órdenes.

**Postcondición:** Conformidad en tab_CS asociada a la orden y proforma de forma inmutable; firma almacenada en el repositorio; orden en estado «Finalizado» en tab_OS; INT-075 limpio (TBL-05, TBL-06, TBL-07, PAD-01 vacíos) y listo para un nuevo registro.

**Notas:** Inserción en tab_CS y actualización de tab_OS bajo transacción ACID; si falla la carga de la firma o el cambio de estado, rollback automático. PAD-01 debe validar trazo mínimo para evitar firmas con puntos aislados o vacías simuladas. Tablas: tab_CS (INSERT), tab_OS (UPDATE).

## ESP-0076 — Consultar Historial de Conformidades de Servicio

- **Versión / fecha:** 01.00 · 14/07/26 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0076 · **Artefactos:** INT-076, INT-076_DETALLE, INP-18, INP-19, INP-20, BTN-13, BTN-05, BTN-02, BTN-16, TBL-11, PAD-01, LBL-06, LBL-02, MSG-06, CCI-01
- Nombre en la ilación: «Consulta e Historial de Conformidades de Servicio».

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «ConsultarPostServicio»: «El actor no cuenta con los permisos de lectura necesarios para el histórico de documentos.»
- Conexión: «Sin conexión con la base de datos db_siger.» · Tablas tab_CS, tab_OS: «Las tablas requeridas (tab_CS, tab_OS) no se encuentran disponibles o indexadas.»

**Procedimiento:**
1. El actor accede a «Historial de Conformidades»; se renderiza INT-076 y se carga por defecto en TBL-11 los registros más recientes del mes en curso, con su total en LBL-06.
2. BTN-13 (Buscar): captura INP-18 (código o número de orden), INP-19 y INP-20. Si ambas fechas existen y inicio > fin → LBL-02 «Error: La fecha de inicio no puede ser posterior a la fecha de fin.»
3. Consulta indexada combinando tab_CS y tab_OS. Sin resultados → limpia TBL-11, LBL-06 «0» y LBL-02 «MSG-06: No se encontraron conformidades con los criterios ingresados.»
4. Con resultados: TBL-11 (código conformidad, número de orden, cliente, placa, fecha de emisión, monto total) y total en LBL-06.
5. Fila seleccionada + BTN-05 (Ver Detalle): recupera el detalle completo con la firma y lo abre en INT-076_DETALLE en modo solo lectura, con la firma inmutable en PAD-01.
6. Alternativo BTN-16 (Limpiar filtro) o BTN-02: limpia INP-18, INP-19, INP-20 y recarga el listado por defecto con su total.

**Postcondición:** Ninguna tabla alterada (solo SELECT); TBL-11 muestra fielmente los resultados según los filtros; la conexión se libera al pool tras renderizar.

**Notas:** Lectura pura. La consulta combinada debe usar índices compuestos en fecha de emisión e identificador de orden. La firma (mapa de bits/vector) se carga de forma diferida (lazy loading) solo al pulsar BTN-05, para no sobrecargar memoria al listar en TBL-11. Tablas: tab_CS (SELECT), tab_OS (SELECT).

## ESP-0077 — Actualización de una Conformidad de Servicio

- **Versión / fecha:** 01.00 · 14/07/26 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0077 · **Artefactos:** INT-077, TBL-01, PAD-01, INP-94, BTN-03, BTN-01, BTN-02, LBL-01, LBL-02, LBL-03, MSG-07, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «EditarPostServicio»: «El actor no cuenta con los permisos de escritura y edición necesarios.»
- Conexión: «Sin conexión con la base de datos db_siger.» · Tabla tab_CS: «La tabla requerida (tab_CS) no se encuentra disponible u operativa.»
- Vista actual INT-077: «El sistema debe encontrarse activamente en la interfaz de detalle de conformidad.»
- Conformidad cargada: «No se ha cargado una conformidad de servicio válida desde la base de datos.»

**Procedimiento:**
1. Clic en BTN-03 (Editar): habilita solo INP-94 (Observaciones / Notas aclaratorias); bloquea TBL-01 (datos de la orden), PAD-01 (firma original), LBL-03 (estado) y mantiene en solo lectura montos, códigos y datos de cliente/vehículo.
2. El actor modifica INP-94 y pulsa BTN-01.
3. Observaciones nulas o en blanco → LBL-02 «MSG-07: Error en la actualización de conformidad. Las observaciones no pueden quedar vacías.»
4. Más de 1000 caracteres → «MSG-07: Error en la actualización de conformidad. Las observaciones exceden el límite de caracteres permitido.»
5. Transacción: actualiza las observaciones de la conformidad en tab_CS; confirma.
6. LBL-01: «La actualización de la conformidad se realizó con éxito.»; bloquea INP-94, refresca INT-077 y vuelve a solo lectura.
7. Alternativo BTN-02: limpia INP-94, restaura las observaciones originales, bloquea y vuelve a solo lectura.

**Postcondición:** Observaciones persistidas en tab_CS; firma digital, montos y llaves foráneas sin alteración; INT-077 en solo lectura; conexión liberada al pool tras el UPDATE.

**Notas:** Escritura restrictiva (UPDATE): nunca se edita la firma (PAD-01), los montos cobrados ni el identificador de la orden. INP-94 debe sanearse contra inyecciones (HTML/SQL/JS) antes de persistir. Tabla: tab_CS (UPDATE). La ilación menciona además «confirmaciones de kilometraje si aplica», que la especificación no habilita.

## ESP-0078 — Actualización de una Conformidad de Servicio

- **Versión / fecha:** 01.00 · 14/07/26 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0078 · **Artefactos:** INT-078, LBL-04 (con BTN_ACEPTAR / BTN_CANCELAR), BTN-04, TBL-11, PAD-01, LBL-01, LBL-02, MSG-08, CCI-01
- **Nota:** el nombre del documento dice «Actualización», pero el contenido (y la ILA-0078) describe la **eliminación** de una conformidad de servicio.

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «EliminarPostServicio»: «El actor no cuenta con los permisos de eliminación o revocación necesarios.»
- Conexión: «Sin conexión con la base de datos db_siger.»
- Tablas tab_CS, tab_OS: «Las tablas requeridas (tab_CS, tab_OS) no se encuentran operativas o accesibles.»
- Vista actual INT-078: «El sistema debe encontrarse activamente en la vista de detalle o consulta de conformidad.»
- Conformidad cargada: «No se ha cargado una conformidad de servicio activa para dar de baja.»

**Procedimiento:**
1. El actor hace clic en BTN-04 (Eliminar); el sistema despliega superpuesto el modal LBL-04 «Confirmación de Eliminación».
2. Si el actor acepta (LBL-04.BTN_ACEPTAR): obtiene la orden asociada y su estado previo en tab_OS; si no puede recuperarse, usa por defecto «Por Entregar».
3. Transacción atómica: elimina la conformidad en tab_CS (física o lógica según política de auditoría) y actualiza el estado de la orden en tab_OS al estado anterior; confirma.
4. Éxito: limpia INT-078 y muestra LBL-01 «La conformidad de servicio fue eliminada de manera correcta.»; cierra LBL-04, refresca TBL-11 y retorna a la pantalla de histórico de conformidades.
5. Error de transacción: revierte cambios, cierra LBL-04 y muestra LBL-02 «MSG-08: Error en la eliminación de la conformidad. No se pudieron aplicar los cambios en la base de datos.»
6. Alternativo (LBL-04.BTN_CANCELAR): cierra el modal y vuelve al modo solo lectura sin alterar registros.

**Postcondición:** La conformidad ya no existe (física o lógicamente) en tab_CS; la orden en tab_OS retrocedió a «Por Entregar» o «En Proceso»; INT-078 limpio; TBL-11 ya no lista la conformidad; conexión devuelta al pool.

**Notas:** Operación crítica sobre dos entidades (tab_CS, tab_OS); la transacción ACID es indispensable para evitar conformidades huérfanas o estados de orden incongruentes. Si el borrado es lógico, se debe renombrar o invalidar la referencia a la firma digital (PAD-01) para evitar reutilizar el mapa de bits. tab_CS (DELETE / UPDATE de estado), tab_OS (UPDATE de estado).
