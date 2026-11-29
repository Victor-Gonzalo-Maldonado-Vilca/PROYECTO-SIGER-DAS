# Especificaciones — MOD-05 Clientes

> Snapshot del Drive extraído el 2026-11-29. Fuente: carpeta «Elicitación de Requisitos». Se transcribe solo la última versión de cada documento. Ver [README](../README.md).

## ESP-0079 — Registrar Clientes

- **Versión / fecha:** 01.00 · 14/07/26 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0079 · **Artefactos:** INT-079, SEL_Documento (DNI/RUC), INP-21, INP-01, INP-02, INP-22, BTN-01, BTN-02, TBL-12, LBL-01, LBL-02, MSG-09, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «GestionClientes»: «El actor no cuenta con los permisos de escritura necesarios para registrar clientes.»
- Conexión: «Sin conexión con la base de datos db_siger.»
- Tabla tab_C: «La tabla requerida (tab_C) no se encuentra inicializada u operativa.»

**Procedimiento:**
1. El actor accede a «Gestión de Clientes»; el sistema renderiza INT-079 con el formulario limpio.
2. Captura tipo de documento (SEL_Documento: DNI o RUC), INP-21 documento, INP-01 nombre, INP-02 teléfono, INP-22 dirección.
3. Al pulsar BTN-01 (Guardar), valida campos obligatorios (sin espacios en blanco): «MSG-09: Error en el registro de cliente. Todos los campos son obligatorios.»
4. DNI ≠ 8 dígitos numéricos: «MSG-09: Error en el registro de cliente. El DNI debe contener exactamente 8 dígitos numéricos.» RUC ≠ 11 dígitos numéricos: «MSG-09: Error en el registro de cliente. El RUC debe contener exactamente 11 dígitos numéricos.»
5. Teléfono no numérico o con menos de 9 dígitos: «MSG-09: Error en el registro de cliente. El teléfono debe ser numérico y tener al menos 9 dígitos.»
6. Documento ya existente en tab_C: «MSG-09: Error en el registro de cliente. El documento de identidad <documento> ya se encuentra registrado.»
7. Transacción atómica: inserta en tab_C (tipo_documento, documento, nombre, telefono, direccion); confirma.
8. Éxito: LBL-01 «El cliente con documento <documento> ha sido registrado con éxito.»; limpia INT-079, refresca TBL-12 y retorna a la vista principal de clientes.
9. Error de BD: revierte y muestra «MSG-09: Error en el registro de cliente. No se pudo persistir el registro en la base de datos.»
10. Alternativo BTN-02 (Cancelar): limpia INT-079 y retorna a la pantalla general de control.

**Postcondición:** Cliente almacenado y disponible en tab_C; INT-079 limpio; TBL-12 incorpora el nuevo cliente; conexión liberada.

**Notas:** Operación INSERT. Además de la validación previa de unicidad, tab_C debe tener restricción UNIQUE KEY sobre el documento de identidad para evitar condiciones de carrera. Los campos de texto deben sanitizarse antes de persistir. tab_C (INSERT).

## ESP-0080 — Consultar Información de Clientes

- **Versión / fecha:** 01.00 · 14/07/26 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0080 · **Artefactos:** INT-080, INT-079_EDICION, INT-079_ELIMINACION, INP-23, BTN-13, BTN-02, BTN-03, BTN-04, TBL-12, LBL-02, MSG-10, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «ConsultarClientes»: «El actor no cuenta con los permisos de lectura necesarios.»
- Conexión: «Sin conexión con la base de datos db_siger.»
- Tabla tab_C: «La tabla requerida (tab_C) no se encuentra disponible u operativa.»

**Procedimiento:**
1. El actor accede a «Gestión de Clientes»; el sistema renderiza INT-080 y carga por defecto en TBL-12 los clientes registrados recientemente.
2. Al pulsar BTN-13 (Buscar) captura el criterio de INP-23; si está vacío, vuelve a listar los recientes.
3. Ejecuta la búsqueda indexada (SELECT) en tab_C por documento o nombre.
4. Sin resultados: limpia TBL-12 y muestra LBL-02 «MSG-10: No se encontraron clientes registrados.»
5. Con resultados: los muestra en TBL-12 (Documento de Identidad, Nombres/Razón Social, Teléfono, Dirección) y configura por fila BTN-03 (Editar) y BTN-04 (Eliminar).
6. BTN-03 en una fila: guarda el cliente en contexto y redirige a INT-079_EDICION.
7. BTN-04 en una fila: guarda el cliente en contexto y redirige a INT-079_ELIMINACION (confirmación de baja).
8. Alternativo BTN-02 (Cancelar/Limpiar): limpia INP-23, vuelve a listar los recientes y reconfigura las acciones por fila.

**Postcondición:** Ningún registro alterado (SELECT estricto); TBL-12 muestra los datos con sus botones de acción; conexión liberada.

**Notas:** Solo lectura. Para evitar escaneos completos de tabla, usar índice compuesto o índices individuales sobre documento y nombre. tab_C (SELECT).

## ESP-0081 — Actualizar Datos de Clientes

- **Versión / fecha:** 01.00 · 14/07/26 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0081 · **Artefactos:** INT-081, INP-21, INP-01, INP-02, INP-22, BTN-03, BTN-01, BTN-02, TBL-12, LBL-01, LBL-02, MSG-11, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «EditarClientes»: «El actor no cuenta con los permisos de modificación necesarios.»
- Conexión: «Sin conexión con la base de datos db_siger.»
- Tabla tab_C: «La tabla requerida (tab_C) no se encuentra disponible u operativa.»
- Cliente seleccionado en TBL-12: «Debe seleccionar un cliente específico de la tabla antes de proceder con la edición.»

**Procedimiento:**
1. BTN-03 (Editar) en la fila de TBL-12: habilita y precarga INP-21, INP-01, INP-02, INP-22 con los valores actuales.
2. El actor modifica los campos y pulsa BTN-01 (Guardar); el tipo de documento se deduce por longitud (8 = DNI, 11 = RUC).
3. Campos vacíos: «MSG-11: Error en la actualización de cliente. Ningún campo puede quedar vacío.»
4. Longitud distinta de 8 u 11: «MSG-11: Error en la actualización de cliente. El documento de identidad debe tener 8 dígitos (DNI) u 11 dígitos (RUC).» No numérico: «MSG-11: Error en la actualización de cliente. El documento de identidad debe contener únicamente caracteres numéricos.»
5. Teléfono no numérico o con menos de 9 dígitos: «MSG-11: Error en la actualización de cliente. El teléfono debe ser numérico y tener al menos 9 dígitos.»
6. Si el documento cambió y ya existe en tab_C: «MSG-11: Error en la actualización de cliente. El documento <documento> ya pertenece a otro cliente registrado.»
7. Transacción atómica: UPDATE en tab_C por id (tipo_documento, documento, nombre, telefono, direccion); confirma.
8. Éxito: LBL-01 «La actualización de los datos del cliente se realizó con éxito.»; deshabilita los inputs, refresca TBL-12 y retorna a la vista de consulta.
9. Error: revierte y muestra «MSG-11: Error en la actualización de cliente. Ocurrió un fallo al guardar los datos en el servidor.»
10. Alternativo BTN-02 (Cancelar): limpia y deshabilita los inputs, refresca TBL-12 y retorna a la vista de consulta.

**Postcondición:** Cambios grabados en tab_C y heredados lógicamente por proformas u órdenes asociadas; INT-081 en modo solo lectura; TBL-12 refleja los datos; conexión liberada.

**Notas:** Operación UPDATE; los cambios se propagan a las vistas vinculadas por el id. Sanitizar los inputs para evitar inyección SQL. tab_C (UPDATE).

## ESP-0082 — Eliminar Clientes

- **Versión / fecha:** 01.00 · 14/07/26 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0082 · **Artefactos:** INT-082, LBL-04, BTN-18, BTN-02, BTN-04, TBL-12, LBL-01, LBL-02, MSG-12, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «EliminarClientes»: «El actor no cuenta con los permisos de eliminación o baja necesarios.»
- Conexión: «Sin conexión con la base de datos db_siger.»
- Tablas tab_C, tab_OS: «Las tablas requeridas (tab_C, tab_OS) no se encuentran operativas o accesibles.»
- Cliente seleccionado en TBL-12: «Debe seleccionar un cliente específico de la tabla antes de proceder con la eliminación.»

**Procedimiento:**
1. BTN-04 (Eliminar) en la fila de TBL-12: el sistema despliega superpuesto el modal LBL-04 (confirmación de eliminación crítica).
2. Si el actor pulsa BTN-18 (Confirmar Eliminación): cuenta órdenes del cliente en tab_OS con estado distinto de «Finalizado» y «Cancelado», y proformas activas.
3. Si hay órdenes o proformas activas: cierra el modal y muestra LBL-02 «MSG-12: Error en la eliminación de cliente. El cliente posee un historial activo (órdenes o proformas en proceso) y no puede ser borrado.»
4. Transacción atómica: baja lógica, UPDATE del estado del cliente a «Inactivo» en tab_C (se conserva el histórico de auditoría); confirma.
5. Éxito: LBL-01 «La eliminación del cliente se realizó correctamente.»; cierra LBL-04, limpia el formulario residual de INT-082, refresca TBL-12 y retorna a la vista de consulta.
6. Error de BD: revierte, cierra LBL-04 y muestra «MSG-12: Error en la eliminación de cliente. No se pudo procesar la baja en la base de datos.»
7. Alternativo BTN-02 (Cancelar): cierra el modal, refresca TBL-12 y retorna al listado intacto.

**Postcondición:** Cliente marcado como inactivo en tab_C y bloqueado para nuevas transacciones; INT-082 limpio; TBL-12 excluye al cliente; conexión liberada.

**Notas:** Por defecto se implementa baja lógica (estado «Inactivo» en tab_C) para mantener la trazabilidad de servicios finalizados. Si se requiere borrado físico (DELETE), la BD debe arrojar violación de clave foránea cuando existan registros vinculados. tab_C (UPDATE / DELETE).
