# Especificaciones — MOD-08 Comprobantes de Pago

> Snapshot del Drive extraído el 2026-11-29. Fuente: carpeta «Elicitación de Requisitos». Se transcribe solo la última versión de cada documento. Ver [README](../README.md).

## ESP-0018 — Emitir boleta de venta para clientes personas naturales

- **Versión / fecha:** 1.0.0 · 15/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0018 · **Artefactos:** INT-018, INP-36, INP-01, BTN-28, BTN-21, BTN-31, BTN-22, BTN-02, TBL-19, LBL-10, LBL-11, LBL-12, MSG-59, MSG-60, MSG-61, MSG-62, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «GestionComprobantesPago»: «El actor no cuenta con los permisos necesarios.»
- Conexión: «La conexión con la base de datos db_siger no está disponible.»
- Tablas Tab_venta_moto, Tab_venta_repuesto, Tab_orden_servicio, Tab_cliente, Tab_comprobante_oficial: «Las tablas requeridas no están inicializadas u operativas.»
- Conexión con SUNAT: «No existe conexión con la plataforma de la SUNAT.»
- Credenciales SUNAT: «Las credenciales de acceso a SUNAT no son válidas.»

**Procedimiento:**
1. El actor accede a «Gestión de Comprobantes de Pago»; se renderiza INT-018 y TBL-19 con las transacciones pendientes (Tab_venta_moto, Tab_venta_repuesto, Tab_orden_servicio, Tab_cliente); si no hay: MSG-59 «No existen transacciones pendientes de emisión de boleta para clientes personas naturales.»
2. Búsqueda con INP-36/INP-01 y BTN-28; sin resultados: MSG-60 «No se encontraron transacciones que coincidan con el criterio de búsqueda ingresado.»
3. Selección en TBL-19; si no hay selección: MSG-60 «Debe seleccionar una transacción antes de continuar.» Luego BTN-21.
4. Obtiene los datos del comprobante y muestra la vista previa en INT-018; el actor hace clic en BTN-31.
5. Envía el comprobante a SUNAT; si hay error: MSG-61 «Error de comunicación con la plataforma de la SUNAT.»
6. Transacción: inserta la boleta en Tab_comprobante_oficial y actualiza la transacción origen a «Comprobante emitido»; confirma.
7. Actualiza TBL-19, muestra MSG-62 «La boleta de venta ha sido emitida y registrada exitosamente en la SUNAT.» y habilita BTN-22.
8. Alternativo BTN-02: descarta la vista previa y retorna a INT-018.

**Postcondición:** Boleta registrada en Tab_comprobante_oficial y vinculada a la transacción y al cliente; transacción origen en «Comprobante emitido»; TBL-19 sin la transacción; BTN-22 habilitado; INT-018 disponible.

**Notas:** Si falla la comunicación con SUNAT se cancela sin modificar la transacción. Se verifica que la transacción sea de un cliente persona natural y no tenga comprobante emitido (esta verificación de tipo de cliente no aparece como validación explícita en el pseudocódigo). Confirmación con BTN-31; BTN-02 cancela sin registrar. Tablas: Tab_comprobante_oficial (INSERT), Tab_venta_moto / Tab_venta_repuesto / Tab_orden_servicio (UPDATE — estado «Comprobante emitido»), Tab_cliente (SELECT).

## ESP-0019 — Emitir factura para clientes con personería jurídica

- **Versión / fecha:** 1.0.0 · 15/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0019 · **Artefactos:** INT-019, INP-36, INP-13, INP-14, BTN-28, BTN-21, BTN-31, BTN-22, BTN-02, TBL-20, LBL-10, LBL-11, LBL-12, MSG-63, MSG-64, MSG-61, MSG-62, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «GestionComprobantesPago»: «El actor no cuenta con los permisos necesarios.»
- Conexión: «La conexión con la base de datos db_siger no está disponible.»
- Tablas Tab_venta_moto, Tab_venta_repuesto, Tab_orden_servicio, Tab_cliente, Tab_comprobante_oficial: «Las tablas requeridas no están inicializadas u operativas.»
- Conexión con SUNAT: «No existe conexión con la plataforma de la SUNAT.»
- Credenciales SUNAT: «Las credenciales de acceso a SUNAT no son válidas.»

**Procedimiento:**
1. El actor accede a «Gestión de Comprobantes de Pago»; se renderiza INT-019 y TBL-20 con las transacciones pendientes; si no hay: MSG-63 «No existen transacciones pendientes de emisión de factura para clientes con personería jurídica.»
2. Búsqueda con INP-36/INP-13/INP-14 y BTN-28; sin resultados: MSG-64 «No se encontraron transacciones que coincidan con el criterio de búsqueda ingresado.»
3. Selección en TBL-20; si no hay selección: MSG-64 «Debe seleccionar una transacción antes de continuar.» Luego BTN-21.
4. Obtiene los datos del comprobante y muestra la vista previa en INT-019; el actor hace clic en BTN-31.
5. Envía el comprobante a SUNAT; si hay error: MSG-61 «Error de comunicación con la plataforma de la SUNAT.»
6. Transacción: inserta la factura en Tab_comprobante_oficial y actualiza la transacción origen a «Comprobante emitido»; confirma.
7. Actualiza TBL-20, muestra MSG-62 «La factura ha sido emitida y registrada exitosamente en la SUNAT.» y habilita BTN-22.
8. Alternativo BTN-02: descarta la vista previa y retorna a INT-019.

**Postcondición:** Factura registrada en Tab_comprobante_oficial y vinculada a la transacción y al cliente; transacción origen en «Comprobante emitido»; TBL-20 sin la transacción; BTN-22 habilitado; INT-019 disponible.

**Notas:** Si falla la comunicación con SUNAT se cancela sin modificar la transacción. Se verifica que la transacción sea de un cliente con personería jurídica y sin comprobante emitido (no hay validación explícita de RUC ni de tipo de cliente en el pseudocódigo). Confirmación con BTN-31; BTN-02 cancela sin registrar. Tablas: Tab_comprobante_oficial (INSERT), Tab_venta_moto / Tab_venta_repuesto / Tab_orden_servicio (UPDATE — estado «Comprobante emitido»), Tab_cliente (SELECT).

## ESP-0020 — Generar el comprobante al aceptar el presupuesto o realizar la compra

- **Versión / fecha:** 1.0.0 · 15/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0020 · **Artefactos:** INT-020, INP-36, INP-13, BTN-28, BTN-21, BTN-31, BTN-22, BTN-02, TBL-21, LBL-13, LBL-10, LBL-11, LBL-12, MSG-65, MSG-66, MSG-61, MSG-62, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «GestionComprobantesPago»: «El actor no cuenta con los permisos necesarios.»
- Conexión: «La conexión con la base de datos db_siger no está disponible.»
- Tablas Tab_orden_servicio, Tab_venta_moto, Tab_venta_repuesto, Tab_cliente, Tab_comprobante_oficial: «Las tablas requeridas no están inicializadas u operativas.»
- Conexión con SUNAT: «No existe conexión con la plataforma de la SUNAT.»
- Credenciales SUNAT: «Las credenciales de acceso a SUNAT no son válidas.»

**Procedimiento:**
1. El actor accede a «Gestión de Comprobantes de Pago»; se renderiza INT-020 y TBL-21 con las transacciones; si no hay: MSG-65 «No existen transacciones con presupuesto aceptado o compra confirmada pendientes de emisión de comprobante.»
2. Búsqueda con INP-36/INP-13 y BTN-28; sin resultados: MSG-66 «No se encontraron transacciones que coincidan con el criterio de búsqueda ingresado.»
3. Selección en TBL-21; si no hay selección: MSG-66 «Debe seleccionar una transacción antes de continuar.» Luego BTN-21.
4. Determina el tipo: personería «Persona Natural» → «Boleta»; en otro caso → «Factura». Genera el comprobante y muestra la vista previa en INT-020; el actor hace clic en BTN-31.
5. Envía a SUNAT; si hay error: MSG-61 «Error de comunicación con la plataforma de la SUNAT.»
6. Transacción: inserta el comprobante con su tipo en Tab_comprobante_oficial y actualiza la transacción origen a «Comprobante emitido»; confirma.
7. Actualiza TBL-21, muestra MSG-62 «El comprobante ha sido emitido y registrado exitosamente en la SUNAT.» y habilita BTN-22.
8. Alternativo BTN-02: descarta la vista previa y retorna a INT-020.

**Postcondición:** Comprobante (Boleta o Factura según personería) registrado en Tab_comprobante_oficial y vinculado a la transacción y al cliente; transacción origen en «Comprobante emitido»; TBL-21 sin la transacción; BTN-22 habilitado; INT-020 disponible.

**Notas:** Tipo de comprobante automático según la personería en Tab_cliente. Si falla la comunicación con SUNAT se cancela sin modificar la transacción. Confirmación con BTN-31; BTN-02 cancela sin registrar. Tablas: Tab_comprobante_oficial (INSERT), Tab_orden_servicio / Tab_venta_moto / Tab_venta_repuesto (UPDATE — estado «Comprobante emitido»), Tab_cliente (SELECT). El pseudocódigo no filtra explícitamente por estado «Aceptado»/«Compra confirmada» en la consulta.

## ESP-0021 — Eliminar un comprobante antes de su emisión definitiva

- **Versión / fecha:** 1.0.0 · 15/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0021 · **Artefactos:** INT-021, INP-39, INP-13, BTN-28, BTN-04, BTN-32, BTN-15, TBL-22, MOD-04, LBL-14, MSG-67, MSG-68, MSG-69, MSG-70, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «GestionComprobantesPago»: «El actor no cuenta con los permisos necesarios.»
- Conexión: «La conexión con la base de datos db_siger no está disponible.»
- Tablas Tab_comprobante_oficial, Tab_venta_moto, Tab_venta_repuesto, Tab_orden_servicio: «Las tablas requeridas no están inicializadas u operativas.»
- Existen comprobantes pendientes o borrador: «No existen comprobantes pendientes o en estado borrador para eliminar.»

**Procedimiento:**
1. El actor accede a «Gestión de Comprobantes de Pago»; se renderiza INT-021 y TBL-22 con Tab_comprobante_oficial; si no hay: MSG-67 «No existen comprobantes en estado Pendiente o Borrador disponibles para eliminación.»
2. Búsqueda con INP-39/INP-13 y BTN-28; sin resultados: MSG-68 «No se encontraron comprobantes que coincidan con el criterio de búsqueda ingresado.»
3. Selección en TBL-22; si no hay selección: MSG-68 «Debe seleccionar un comprobante antes de continuar.» Luego BTN-04.
4. Muestra MOD-04 con el comprobante; el actor hace clic en BTN-32.
5. Verifica el envío a SUNAT; si ya fue enviado: MSG-69 «No es posible eliminar este comprobante porque ya fue enviado a la SUNAT.» y cierra MOD-04.
6. Transacción: elimina el comprobante de Tab_comprobante_oficial y restaura el estado de la transacción origen; confirma.
7. Cierra MOD-04, actualiza TBL-22 y muestra MSG-70 «El comprobante ha sido eliminado exitosamente. La transacción origen ha sido restaurada.»
8. Alternativo BTN-15: cierra MOD-04 y retorna a INT-021.

**Postcondición:** Comprobante eliminado de Tab_comprobante_oficial; la transacción origen recupera su estado previo a la generación del comprobante; eliminación solo sobre comprobantes no enviados a SUNAT; TBL-22 actualizada; MOD-04 cerrado; INT-021 disponible.

**Notas:** Solo se elimina cuando el comprobante no fue enviado a SUNAT ni posee número de serie oficial; tras eliminarlo se restaura la transacción origen para permitir una nueva emisión. Confirmación con BTN-32; BTN-15 cancela sin cambios. Tablas: Tab_comprobante_oficial (DELETE), Tab_venta_moto / Tab_venta_repuesto / Tab_orden_servicio (UPDATE — restauración de estado).

## ESP-0022 — Emitir comprobantes directamente a través de la plataforma de la SUNAT

- **Versión / fecha:** 1.0.0 · 15/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0022 · **Artefactos:** INT-022, INP-39, INP-13, BTN-28, BTN-33, BTN-34, BTN-22, BTN-02, TBL-23, LBL-13, LBL-10, LBL-15, LBL-12, MSG-71, MSG-72, MSG-61, MSG-73, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «GestionComprobantesPago»: «El actor no cuenta con los permisos necesarios.»
- Conexión: «La conexión con la base de datos db_siger no está disponible.» · Tabla Tab_comprobante_oficial: «La tabla Tab_comprobante_oficial no está disponible.»
- Conexión con SUNAT: «No existe conexión con la plataforma de la SUNAT.» · Credenciales SUNAT: «Las credenciales de acceso a SUNAT no son válidas.»

**Procedimiento:**
1. El actor accede a «Gestión de Comprobantes de Pago»; se renderiza INT-022 y se carga TBL-23 con Tab_comprobante_oficial. Si está vacía: MSG-71 «No existen comprobantes listos para envío a la SUNAT.»
2. Búsqueda (INP-39, INP-13, BTN-28). Sin resultados: MSG-72 «No se encontraron comprobantes que coincidan con el criterio de búsqueda ingresado.»
3. Selección en TBL-23. Sin selección: MSG-72 «Debe seleccionar un comprobante antes de continuar.» Clic en BTN-33.
4. Se obtienen los datos del comprobante y se muestran en INT-022; el actor confirma con BTN-34.
5. Envío a SUNAT. Si responde error: MSG-61 «Error de comunicación con la plataforma de la SUNAT.»
6. Transacción: actualiza Tab_comprobante_oficial con estado «Emitido», serie SUNAT y código de respuesta; confirma.
7. Actualiza TBL-23, muestra MSG-73 «El comprobante ha sido registrado exitosamente ante la SUNAT.» y habilita BTN-22.
8. Alternativo BTN-02: retorna a INT-022 (cancela).

**Postcondición:** Comprobante en «Emitido» con número de serie oficial y código de respuesta almacenados; TBL-23 excluye el emitido; BTN-22 habilitado; INT-022 disponible para nuevos envíos.

**Notas:** Si ocurre un error en la comunicación, el comprobante conserva «Listo para emisión» para permitir un nuevo envío. La operación requiere confirmación con BTN-34; BTN-02 cancela sin modificar la información. Tabla afectada: Tab_comprobante_oficial (UPDATE — estado «Emitido», serie SUNAT y código de respuesta).
