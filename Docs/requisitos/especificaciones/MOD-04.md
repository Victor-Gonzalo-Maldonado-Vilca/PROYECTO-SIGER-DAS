# Especificaciones — MOD-04 Ventas y Proformas

> Snapshot del Drive extraído el 2026-11-29. Fuente: carpeta «Elicitación de Requisitos». Se transcribe solo la última versión de cada documento. Ver [README](../README.md).

## ESP-0012 — Registrar los datos de la venta de motos

- **Versión / fecha:** 1.0.0 · 15/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0012 · **Artefactos:** INT-012, INP-30, INP-31, INP-32, INP-33, INP-34, INP-35, BTN-01, BTN-02, TBL-18, MSG-45, MSG-46, MSG-47, MSG-48

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «GestionVentaMotos»: «El actor no cuenta con los permisos necesarios.»
- Conexión/tablas Tab_moto, Tab_venta_moto: «Sin conexión con la base de datos db_siger.» · «Las tablas requeridas no están inicializadas u operativas.»
- Conexión disponible: «La conexión con la base de datos db_siger no está disponible.»

**Procedimiento:**
1. Se renderiza INT-012 y se carga TBL-18; el actor ingresa marca, modelo, año, color, motor y chasis (INP-30..INP-35) y pulsa BTN-01.
2. Campos obligatorios, en orden, con MSG-45: «El campo Marca es obligatorio. Por favor, complételo para continuar.» · «El campo Modelo es obligatorio. …» · «El campo Año es obligatorio. …» · «El campo Color es obligatorio. …» · «El campo Número de motor es obligatorio. …» · «El campo Número de chasis es obligatorio. …» (todos terminan en «Por favor, complételo para continuar.»).
3. Motor existente en Tab_moto → MSG-46 «El número de motor ingresado ya se encuentra registrado en el sistema. Verifique el dato e ingrese un número de motor único.»
4. Chasis existente en Tab_moto → MSG-47 «El número de chasis ingresado ya se encuentra registrado en el sistema. Verifique el dato e ingrese un número de chasis único.»
5. Transacción: registra la moto en Tab_moto (marca, modelo, año, color, motor, chasis) y la venta en Tab_venta_moto (motor, chasis); confirmar.
6. Actualiza TBL-18; MSG-48 «La moto y la venta han sido registradas exitosamente en el sistema.»; limpia el formulario y retorna a la vista del módulo.
7. Alternativo BTN-02: descarta cambios, limpia el formulario y retorna a la pantalla de Gestión de Venta de Motos.

**Postcondición:** Moto en Tab_moto y venta en Tab_venta_moto; motor y chasis únicos; TBL-18 muestra el nuevo registro; INP-30..INP-35 vacíos; módulo listo para un nuevo registro.

**Notas:** Ambos INSERT en una única transacción atómica (se revierte todo ante error). La precondición repite validarTablas para la verificación de conexión. La venta no registra cliente aunque TBL-18 tiene columna Cliente; no se valida el formato de 4 dígitos del año.

## ESP-0013 — Consultar las ventas de motos registradas

- **Versión / fecha:** 1.0.0 · 15/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0013 · **Artefactos:** INT-013, INP-36, INP-37, INP-38, INP-01, BTN-28, BTN-27, BTN-02, BTN-16, TBL-18, LBL-06, MOD-02 (modal), MSG-49, MSG-50

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «GestionVentaMotosConsulta»: «El actor no cuenta con los permisos necesarios.»
- Conexión/tablas Tab_venta_moto, Tab_moto: «Sin conexión con la base de datos db_siger.» · «Las tablas requeridas no están inicializadas u operativas.»
- Conexión disponible: «La conexión con la base de datos db_siger no está disponible.»

**Procedimiento:**
1. Se renderiza INT-013 («Consulta de Ventas de Motos») y se consultan Tab_venta_moto y Tab_moto; si no hay ventas → MSG-49 «No se encontraron ventas de motos registradas en el sistema.»; si hay, se cargan en TBL-18. LBL-06 muestra la cantidad.
2. Con filtros (INP-36 venta, INP-37 motor, INP-38 chasis, INP-01 cliente), BTN-28 consulta filtrada; sin resultados → MSG-50 «No se encontraron ventas que coincidan con el criterio de búsqueda ingresado.» y se detiene; con resultados actualiza TBL-18 y LBL-06.
3. BTN-27 en una fila obtiene el detalle por idVenta y lo muestra en MOD-02.
4. BTN-02 cierra MOD-02 y retorna a INT-013.
5. Alternativo BTN-16: limpia INP-36, INP-37, INP-38, INP-01, recarga el listado completo y actualiza LBL-06.

**Postcondición:** Solo SELECT; datos mostrados sin modificaciones; TBL-18 con listado completo o filtrado; detalle visible en MOD-02 en solo lectura; filtros disponibles; módulo listo para nuevas consultas.

**Notas:** Filtros opcionales; ausencia de resultados se informa sin interrumpir la operación. La precondición repite validarTablas para la verificación de conexión. MSG-50 aparece recortado respecto a la ILA (sin «Verifique el dato e intente nuevamente.»).

## ESP-0014 — Actualizar la información de las ventas de motos

- **Versión / fecha:** 1.0.0 · 15/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0014 · **Artefactos:** INT-014, INP-36, INP-37, INP-38, INP-30, INP-31, INP-32, INP-33, INP-34, INP-35, BTN-28, BTN-25, BTN-40, BTN-02, TBL-18, MSG-45, MSG-46, MSG-47, MSG-50, MSG-51, MSG-52, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «GestionVentaMotosEdicion»: «El actor no cuenta con los permisos necesarios.»
- Conexión/tablas Tab_moto, Tab_venta_moto, Tab_comprobante: «Sin conexión con la base de datos db_siger.» · «Las tablas requeridas no están inicializadas u operativas.»
- Conexión disponible: «La conexión con la base de datos db_siger no está disponible.»

**Procedimiento:**
1. Se renderiza INT-014 («Actualización de Ventas de Motos») y se carga TBL-18.
2. Filtros INP-36, INP-37, INP-38 + BTN-28; sin resultados → MSG-50 «No se encontraron ventas que coincidan con el criterio de búsqueda ingresado.»; si no, actualiza TBL-18.
3. Sin venta seleccionada → MSG-50 «Debe seleccionar una venta antes de continuar.»
4. BTN-25: si la venta tiene comprobante definitivo en Tab_comprobante → MSG-51 «No es posible editar esta venta porque cuenta con un comprobante definitivo emitido.»
5. Carga el formulario (INP-30..INP-35); el actor modifica y pulsa BTN-40.
6. Obligatorios, en orden, con MSG-45: «El campo Marca es obligatorio.» · «El campo Modelo es obligatorio.» · «El campo Año es obligatorio.» · «El campo Color es obligatorio.» · «El campo Número de motor es obligatorio.» · «El campo Número de chasis es obligatorio.»
7. Si INP-34 cambió y existe en otro registro → MSG-46 «El número de motor ingresado ya se encuentra registrado en otro vehículo del sistema.»
8. Si INP-35 cambió y existe en otro registro → MSG-47 «El número de chasis ingresado ya se encuentra registrado en otro vehículo del sistema.»
9. Transacción: UPDATE en Tab_moto y Tab_venta_moto; confirmar.
10. Actualiza TBL-18; MSG-52 «Los datos de la venta han sido actualizados exitosamente.»; retorna a INT-014.
11. Alternativo BTN-02: descarta cambios, cierra el formulario de edición y retorna a INT-014.

**Postcondición:** Tab_moto y Tab_venta_moto actualizados; motor y chasis únicos; TBL-18 refleja los cambios; formulario limpio; módulo listo para nuevas actualizaciones.

**Notas:** Ambos UPDATE en una transacción atómica (se revierte todo ante error). La verificación de comprobante evita modificar transacciones con respaldo legal. La ESP reutiliza MSG-50 para «Debe seleccionar una venta antes de continuar.» y recorta los textos de MSG-45, MSG-46, MSG-47 y MSG-51 respecto a la ILA.

## ESP-0015 — Eliminar registros de ventas de motos

- **Versión / fecha:** 1.0.0 · 15/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0015 · **Artefactos:** INT-015, INP-36, INP-37, INP-38, BTN-28, BTN-26, BTN-29, BTN-02, TBL-18, MOD-03, LBL-04, MSG-50, MSG-51, MSG-53, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «GestionVentaMotosEliminacion»: «El actor no cuenta con los permisos necesarios.»
- Tablas Tab_venta_moto, Tab_moto, Tab_comprobante: «Sin conexión con la base de datos db_siger.» / «Las tablas requeridas no están inicializadas u operativas.»
- Conexión: «La conexión con la base de datos db_siger no está disponible.»

**Procedimiento:**
1. El actor accede a «Eliminación de Ventas de Motos»; se renderiza INT-015 y se carga TBL-18 con Tab_venta_moto.
2. Búsqueda con INP-36/INP-37/INP-38 y BTN-28; si no hay resultados: MSG-50 «No se encontraron ventas que coincidan con el criterio de búsqueda ingresado.»
3. Selección en TBL-18; si no hay selección: MSG-50 «Debe seleccionar una venta antes de continuar.»
4. BTN-26: verifica comprobante definitivo en Tab_comprobante; si existe: MSG-51 «No es posible eliminar esta venta porque cuenta con un comprobante definitivo emitido.»
5. Muestra MOD-03 con la venta; el actor hace clic en BTN-29.
6. Transacción: elimina la venta en Tab_venta_moto y la moto asociada en Tab_moto; confirma.
7. Cierra MOD-03, actualiza TBL-18 y muestra MSG-53 «La venta y la moto asociada han sido eliminadas exitosamente del sistema.»
8. Alternativo BTN-02: cierra MOD-03 y retorna a INT-015.

**Postcondición:** Venta eliminada de Tab_venta_moto y moto asociada de Tab_moto; eliminación solo para registros sin comprobante definitivo; TBL-18 actualizada sin el registro; MOD-03 cerrado; INT-015 disponible para nuevas operaciones.

**Notas:** Transacción atómica; ante error en el DELETE se revierte para evitar inconsistencias entre Tab_venta_moto y Tab_moto. Ventas con comprobante emitido no se eliminan (trazabilidad e integridad legal). Requiere confirmación explícita (MOD-03 + BTN-29); BTN-02 cancela sin afectar registros. Libera los identificadores legales del vehículo. Tablas: Tab_venta_moto (DELETE), Tab_moto (DELETE), Tab_comprobante (SELECT). En el pseudocódigo, los mensajes de conexión y de tablas están invertidos respecto a la verificación que los dispara (se transcriben tal cual); MSG-50 se reutiliza para «sin selección».

## ESP-0016 — Generar el comprobante de venta de moto

- **Versión / fecha:** 1.0.0 · 15/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0016 · **Artefactos:** INT-016, BTN-30, BTN-21, BTN-22, BTN-02, TBL-18, MSG-54, MSG-55, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «GestionVentaMotosComprobante»: «El actor no cuenta con los permisos necesarios para generar comprobantes.»
- Tablas Tab_venta_moto, Tab_cliente, Tab_comprobante: «Sin conexión con la base de datos db_siger.»
- Conexión: «La conexión con la base de datos db_siger no está disponible.»
- Existen ventas con estadoComprobante «Pendiente»: «No existen ventas pendientes de emisión de comprobante.»
- La venta tiene cliente en Tab_cliente: «La venta seleccionada no cuenta con un cliente asociado.»

**Procedimiento:**
1. El actor accede a «Generación de Comprobante de Venta de Moto»; se renderiza INT-016 y TBL-18 con las ventas sin comprobante definitivo; si no hay: MSG-54 «No existen ventas pendientes de emisión de comprobante en el sistema.»
2. Selección en TBL-18; si no hay selección: MSG-54 «Debe seleccionar una venta para generar el comprobante.»
3. BTN-30: recupera datos de la venta (Tab_venta_moto) y del cliente (Tab_cliente) y muestra la vista previa en INT-016.
4. El actor verifica y hace clic en BTN-21.
5. Transacción: inserta en Tab_comprobante (venta + cliente) y actualiza el estado de la venta a «Comprobante Emitido»; confirma.
6. Actualiza TBL-18, muestra MSG-55 «El comprobante de venta ha sido emitido y registrado exitosamente en el sistema.» y habilita BTN-22.
7. Alternativo BTN-02: descarta la vista previa y retorna a INT-016.

**Postcondición:** Comprobante en Tab_comprobante vinculado a venta y cliente; venta marcada como comprobante emitido; trazabilidad completa; la venta ya no aparece en pendientes; BTN-22 habilitado; INT-016 disponible.

**Notas:** Transacción atómica; ante error en el INSERT o el UPDATE se revierte todo. Se verifica que la venta no tenga comprobante definitivo (evita duplicidad). BTN-21 confirma la emisión definitiva; BTN-02 cancela durante la vista previa. BTN-22 solo tras emisión exitosa. Tablas: Tab_comprobante (INSERT), Tab_venta_moto (UPDATE), Tab_cliente (SELECT). MSG-54 se reutiliza para «sin selección».

## ESP-0017 — Asociar la venta de moto con el cliente correspondiente

- **Versión / fecha:** 1.0.0 · 15/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0017 · **Artefactos:** INT-017, INP-01, BTN-23, BTN-28, BTN-24, BTN-02, TBL-18, TBL-12, MSG-56, MSG-57, MSG-58, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «GestionVentaMotosAsociacionCliente»: «El actor no cuenta con los permisos necesarios.»
- Tablas Tab_venta_moto, Tab_cliente: «Sin conexión con la base de datos db_siger.» / «Las tablas requeridas no están inicializadas u operativas.»
- Existen ventas con cliente_asociado nulo: «No existen ventas pendientes de asociación de cliente.»
- Existen clientes registrados: «No existen clientes registrados para realizar la asociación.»

**Procedimiento:**
1. El actor accede a «Asociación de Cliente a Venta de Moto»; se renderiza INT-017 y TBL-18 con las ventas sin cliente; si no hay: MSG-56 «No existen ventas pendientes de asociación de cliente en el sistema.»
2. Selección en TBL-18; si no hay selección: MSG-56 «Debe seleccionar una venta antes de continuar.» Luego BTN-23.
3. Panel de búsqueda: INP-01 vacío → MSG-57 «Debe ingresar un criterio de búsqueda del cliente.»
4. BTN-28 consulta Tab_cliente; sin resultados → MSG-57 «No se encontraron clientes que coincidan con el criterio ingresado.»; con resultados se cargan en TBL-12.
5. Selección en TBL-12; si no hay selección: MSG-57 «Debe seleccionar un cliente válido.» Luego BTN-24.
6. Transacción: actualiza el cliente de la venta en Tab_venta_moto; confirma.
7. Cierra el panel, actualiza TBL-18 y muestra MSG-58 «El cliente ha sido asociado exitosamente a la venta.»
8. Alternativo BTN-02: cierra el panel y retorna a INT-017.

**Postcondición:** La venta queda vinculada al cliente en Tab_venta_moto (clave foránea actualizada); TBL-18 muestra el cliente asociado; panel cerrado; INT-017 disponible para nuevas asociaciones.

**Notas:** Se valida la existencia del cliente en Tab_cliente; solo se asocian clientes ya registrados. No modifica ni elimina datos del cliente, solo la relación. La asociación habilita la generación del comprobante. BTN-02 cancela sin cambios. Tablas: Tab_venta_moto (UPDATE), Tab_cliente (SELECT). MSG-56/MSG-57 se reutilizan para validaciones de selección y criterio vacío.

## ESP-0083 — Registrar Proformas

- **Versión / fecha:** 01.00 · 14/07/26 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0083 · **Artefactos:** INT-083, SEL-04, SEL-05, SEL-08, SEL-09, INP-09, INP-24, BTN-01, BTN-02, BTN-07, BTN_ELIMINAR_FILA, TBL-13, LBL-01, LBL-02, LBL-10, MSG-13, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «GestionPresupuestos»: «El actor no cuenta con los permisos necesarios para registrar proformas.»
- Conexión: «Sin conexión con la base de datos db_siger.» · Tablas tab_OS, tab_C, tab_P, tab_DP: «Las tablas requeridas de proformas, órdenes o clientes no están operativas.»
- Existe al menos una orden en estado «Recepcionado» o «En Proceso»: «No existen órdenes de servicio aptas para presupuestar.»

**Procedimiento:**
1. Renderiza y limpia INT-083; carga SEL-04 con órdenes «Recepcionado»/«En Proceso» sin proforma activa o aprobada; TBL-13 vacía, LBL-10 = 0; SEL-09 con «Pendiente», «Aprobada», «Rechazada» y «Pendiente» seleccionado.
2. Selección de orden (SEL-04): sin orden → «Debe seleccionar una orden de servicio.»; recupera el cliente de la orden; cliente inactivo → «El cliente asociado a la orden de servicio está inactivo.»
3. BTN-07 (Agregar): sin repuesto (SEL-05) ni servicio (SEL-08) → «Debe seleccionar un repuesto o un servicio válido.»; cantidad INP-09 ≤ 0 → «La cantidad ingresada debe ser un número entero mayor a cero.»; si INP-24 está vacío o ≤ 0 se usa el precio de lista del ítem; ítem ya en TBL-13 → «El elemento ya fue agregado a la lista del presupuesto.»; agrega la fila (código, descripción, tipo REPUESTO/SERVICIO, cantidad, costo unitario, subtotal = cantidad × costo, acción eliminar), recalcula LBL-10 y limpia SEL-05, SEL-08, INP-09, INP-24.
4. BTN_ELIMINAR_FILA: elimina la fila de TBL-13 y recalcula LBL-10.
5. BTN-01 (Guardar), validaciones vía LBL-02: sin orden → «MSG-13: Error en el registro de proforma. No se ha seleccionado una orden de servicio.»; TBL-13 vacía → «MSG-13: Error en el registro de proforma. Debe agregar al menos un ítem al detalle.»; estado inválido → «MSG-13: Error en el registro de proforma. El estado seleccionado no es válido.»; proforma activa existente para la orden → «MSG-13: Error en el registro de proforma. Ya existe un presupuesto activo para esta orden.»
6. Transacción: inserta cabecera en tab_P (orden, cliente, total, estado, fecha actual) y una fila en tab_DP por cada ítem (código, tipo, cantidad, costo unitario, subtotal); si el estado es «Aprobada», habilita el disparador de facturación; confirma.
7. Éxito: LBL-01 «El presupuesto fue registrado correctamente con código proforma ID: <id>»; limpia INT-083 y retorna a la vista principal de presupuestos.
8. Error en la transacción: revierte y muestra «MSG-13: Error en el registro de proforma. Fallo de consistencia al escribir en el servidor.»
9. Alternativo BTN-02: limpia TBL-13 y el formulario y retorna al panel de control comercial.

**Postcondición:** Existe la cabecera en tab_P con montos e identificadores y sus registros en tab_DP vinculados al id de proforma; si «Aprobada», el disparador queda habilitado para emitir el comprobante en el módulo tributario. Formulario limpio (TBL-13, selectores e inputs) y conexión devuelta al pool.

**Notas:** INSERT múltiple en tab_P (cabecera) y tab_DP (detalle) dentro de una transacción con aislamiento adecuado para evitar sobreescritura de montos en ejecuciones simultáneas. Si el estado es «Aprobada», se activa de forma diferida el canal con el módulo SUNAT para el timbrado fiscal.

## ESP-0084 — Consultar Proformas Registradas

- **Versión / fecha:** 01.00 · 14/07/26 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0084 · **Artefactos:** INT-084, INT-084_DETALLE, INT-083_EDICION, INT-083_ELIMINACION, INP-25, SEL-09, BTN-13, BTN-02, BTN-05, BTN-03, BTN-04, TBL-14, TBL_DetalleDesglose, LBL-02, MSG-14, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «ConsultarPresupuestos»: «El actor no cuenta con los permisos de lectura necesarios para el historial de proformas.»
- Conexión: «Sin conexión con la base de datos db_siger.» · Tablas tab_P, tab_DP, tab_OS, tab_C: «Las tablas requeridas en db_siger para la consulta de proformas no están operativas.»

**Procedimiento:**
1. Renderiza INT-084; carga SEL-09 con «TODOS», «Pendiente», «Aprobada», «Rechazada» («TODOS» por defecto) y muestra en TBL-14 las proformas más recientes del periodo actual.
2. BTN-13 (Buscar): toma INP-25 (número de proforma o código de orden) y el estado de SEL-09; consulta combinada (JOIN) tab_P, tab_OS y tab_C.
3. Sin resultados: limpia TBL-14 y muestra en LBL-02 «MSG-14: No se encontraron proformas registradas con los criterios ingresados.»
4. Con resultados: TBL-14 con N° Proforma, Orden de Servicio, Cliente, Fecha de Emisión, Costo Total, Estado; cada fila con BTN-05 (Ver Detalle), BTN-03 (Editar), BTN-04 (Eliminar).
5. BTN-05 sobre una fila: consulta bajo demanda el desglose en tab_DP y abre el modal INT-084_DETALLE en solo lectura con TBL_DetalleDesglose (ítems, cantidades, subtotales).
6. BTN-03: guarda la proforma en contexto y redirige a INT-083_EDICION.
7. BTN-04: guarda la proforma en contexto y redirige a INT-083_ELIMINACION.
8. Alternativo BTN-02: limpia INP-25, SEL-09 = «TODOS» y vuelve a listar las recientes con sus acciones por fila.

**Postcondición:** La consulta no altera ningún registro (SELECT limpio); TBL-14 muestra los datos según los filtros; la conexión vuelve al pool.

**Notas:** Operaciones puras de lectura. El desglose (tab_DP) se carga de forma perezosa solo al activar BTN-05, para evitar transferir datos innecesarios al listar. Tablas: tab_P (SELECT), tab_DP (SELECT).

## ESP-0085 — Actualizar Información de Proformas

- **Versión / fecha:** 01.00 · 14/07/26 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0085 · **Artefactos:** INT-085, SEL-04, SEL-09, INP-09, BTN-03, BTN-01, BTN-02, BTN_ELIMINAR_FILA, TBL-13, TBL-14, LBL-01, LBL-02, LBL-10, MSG-15, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «EditarPresupuestos»: «El actor no cuenta con los permisos de edición necesarios.»
- Conexión: «Sin conexión con la base de datos db_siger.» · Tablas tab_P, tab_DP: «Las tablas requeridas (tab_P, tab_DP) no están disponibles u operativas.»
- Proforma seleccionada en TBL-14: «Debe seleccionar una proforma de la tabla antes de proceder con la edición.»
- No emitida ante SUNAT: «La proforma seleccionada ya ha sido emitida como comprobante electrónico ante SUNAT. Modificación denegada.»

**Procedimiento:**
1. BTN-03 (Editar) desde TBL-14: habilita TBL-13 y SEL-09; SEL-04 (orden asociada) queda bloqueado. Carga SEL-09 («Pendiente», «Aprobada», «Rechazada») con el estado actual, el desglose de tab_DP en TBL-13 y el total en LBL-10.
2. Caso A (modificar INP-09 en una fila): cantidad ≤ 0 → «La cantidad debe ser un número entero mayor a cero.» y se restaura el valor anterior; si es válida, recalcula subtotal (cantidad × costo unitario) y LBL-10.
3. Caso B (BTN_ELIMINAR_FILA): elimina la fila y recalcula LBL-10.
4. BTN-01 (Guardar), validaciones vía LBL-02: TBL-13 vacía → «MSG-15: Error en la actualización de proforma. Debe existir al menos un ítem en el detalle.»; estado inválido → «MSG-15: Error en la actualización de proforma. El estado seleccionado no es válido.»; emitida a SUNAT durante la edición → «MSG-15: Error de concurrencia. La proforma fue emitida externamente durante la edición.»
5. Transacción: UPDATE de la cabecera en tab_P (total, estado, fecha actual); borra el desglose anterior de tab_DP e inserta las filas de TBL-13; si el estado es «Aprobada», activa el flag de facturación y cambia la orden en tab_OS a «Por Entregar»; confirma.
6. Éxito: LBL-01 «La proforma fue actualizada con éxito.»; deshabilita TBL-13 y SEL-09, refresca TBL-14 y retorna a la vista de consulta.
7. Error en la transacción: revierte y muestra «MSG-15: Error en la actualización de proforma. No se pudieron persistir las modificaciones.»
8. Alternativo BTN-02: limpia TBL-13, deshabilita la edición, refresca TBL-14 y retorna a la vista de consulta.

**Postcondición:** tab_P conserva el nuevo estado y total; tab_DP contiene exactamente las filas de TBL-13; si «Aprobada», flag de facturación activo y orden en «Por Entregar». INT-085 en solo lectura y conexión devuelta al pool.

**Notas:** Escritura mixta crítica (UPDATE y DELETE/INSERT en cascada sobre tab_DP) que exige aislar la transacción. La validación del estado de emisión SUNAT actúa como cortafuegos para evitar inconsistencias fiscales en documentos ya timbrados. El procedimiento no detalla el flujo de agregar nuevos ítems que sí menciona la ilación.

## ESP-0086 — Eliminar Proformas Registradas

- **Versión / fecha:** 01.00 · 14/07/26 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0086 · **Artefactos:** INT-086, LBL-04, BTN-18, BTN-02, BTN-04, TBL-14, LBL-01, LBL-02, MSG-16, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «EliminarPresupuestos»: «El actor no cuenta con los permisos de eliminación o baja necesarios en el módulo de proformas.»
- Conexión: «Sin conexión con la base de datos db_siger.» · Tablas tab_P, tab_DP: «Las tablas requeridas (tab_P, tab_DP) no se encuentran operativas o accesibles.»
- Proforma seleccionada en TBL-14: «Debe seleccionar una proforma de la tabla antes de proceder con la eliminación.»
- Estado distinto de «Aprobada»: «No se puede eliminar una proforma que ya se encuentra en estado 'Aprobada'.»
- Sin comprobante SUNAT: «La proforma posee un comprobante electrónico emitido ante SUNAT y no admite eliminación.»

**Procedimiento:**
1. BTN-04 (Eliminar) desde la fila o el detalle en TBL-14: despliega el modal LBL-04 (Confirmación de Eliminación).
2. BTN-18 (Confirmar): re-verifica estado y emisión SUNAT; si «Aprobada» o facturada → cierra el modal y muestra en LBL-02 «MSG-16: Error en la eliminación de la proforma. El documento tiene amarras operativas o contables activas.»
3. Transacción: elimina el desglose en tab_DP, elimina la cabecera en tab_P (física, o actualización a estado «Eliminado» según política) y desvincula la proforma de la orden en tab_OS; confirma.
4. Éxito: LBL-01 «El presupuesto fue eliminado de manera correcta.»; cierra el modal, limpia INT-086, refresca TBL-14 y retorna a la vista de consulta.
5. Error en la transacción: revierte, cierra el modal y muestra «MSG-16: Error en la eliminación de la proforma. No se pudieron procesar los cambios en la base de datos.»
6. Alternativo BTN-02 (Cancelar en el modal): cierra LBL-04, refresca TBL-14 y retorna al listado intacto.

**Postcondición:** La cabecera en tab_P y su desglose en tab_DP ya no existen; la orden de servicio queda libre de vínculos de preventa. INT-086 limpio, TBL-14 excluye el registro y la conexión vuelve al pool.

**Notas:** Borrado en cascada crítico (DELETE coordinado en tab_DP y tab_P). La validación contra «Aprobada» y la facturación SUNAT debe hacerse en la capa lógica y con restricciones de BD. Si la política contable cambia a revocación, se usará una actualización lógica de estado. Tablas: tab_P (DELETE / UPDATE de estado), tab_DP (DELETE).
