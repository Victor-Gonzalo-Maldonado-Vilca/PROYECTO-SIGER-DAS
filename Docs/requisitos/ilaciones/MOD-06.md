# Ilaciones — MOD-06 Proveedores

> Snapshot del Drive extraído el 2026-11-29. Fuente: carpeta «Elicitación de Requisitos». Se transcribe solo la última versión de cada documento. Ver [README](../README.md).

## ILA-0023 — Registrar Proveedor

- **Versión / fecha:** 01.00 · 23/06/2026 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0006 · **Especificación:** ESP-DDDD (sin asignar en el documento) · **Artefactos:** INT-023, CCI-01

**Precondición:** El actor inició sesión con credenciales válidas y un perfil con permisos de escritura sobre el módulo de Gestión de Proveedores. db_siger activa y disponible; Tab_proveedor operativa, íntegra y sin bloqueos para INSERT. El catálogo de rubros está cargado y actualizado para que SEL-15 presente las opciones vigentes. No existe en Tab_proveedor otro proveedor con el mismo RUC (identificador único del proveedor).

**Flujo principal:**
1. El actor accede al módulo de Gestión de Proveedores desde el menú principal.
2. El sistema carga INT-023 (Gestión de Proveedores), consulta (SELECT) Tab_proveedor y presenta TBL-24 (Código, Nombre, RUC, Rubro, Contacto, Acciones).
3. El actor presiona BTN-35 (Nuevo Proveedor); el sistema habilita el formulario con INP-40 (Nombre del Proveedor), INP-41 (RUC), INP-42 (Dirección), SEL-15 (Rubro), INP-43 (Nombre de Contacto), INP-44 (Teléfono de Contacto) e INP-45 (Correo Electrónico de Contacto).
4. El actor completa: INP-40 razón social o nombre comercial según documentación oficial; INP-41 RUC de exactamente 11 dígitos numéricos; INP-42 dirección física de la sede principal; SEL-15 rubro del catálogo; INP-43 nombre completo del contacto comercial; INP-44 teléfono (con código de área si corresponde); INP-45 correo para comunicaciones formales.
5. El actor presiona BTN-01 (Guardar).
6. El sistema verifica los obligatorios (INP-40, INP-41, INP-42, SEL-15, INP-43); si alguno está vacío muestra MSG-74 resaltando el campo y suspende el proceso.
7. Valida que INP-41 tenga exactamente 11 dígitos numéricos consecutivos, sin espacios, guiones ni caracteres especiales; si no, MSG-75.
8. Consulta (SELECT) Tab_proveedor para verificar que el RUC no exista; si está duplicado, MSG-76 y se detiene hasta que se ingrese otro RUC o se cancele.
9. Ejecuta INSERT en Tab_proveedor con todos los datos capturados.
10. Actualiza TBL-24 automáticamente con la nueva fila y muestra MSG-77.
11. Limpia el formulario y devuelve el foco a TBL-24.

**Flujos alternativos:**
- Cancelar: BTN-02 (Cancelar) antes de BTN-01 descarta los datos ingresados, cierra el panel de captura y retorna a TBL-24 sin escribir en db_siger.

**Reglas y mensajes:**
- MSG-74: «El campo [nombre del campo] es obligatorio. Por favor, complételo para continuar.»
- MSG-75: «El RUC ingresado no es válido. Debe contener exactamente 11 dígitos numéricos sin espacios ni caracteres especiales.»
- MSG-76: «El proveedor con el RUC ingresado ya se encuentra registrado en el sistema. No es posible crear un registro duplicado.»
- MSG-77: «El proveedor ha sido registrado exitosamente en el sistema.»

**Postcondición:** El proveedor queda registrado de forma permanente en Tab_proveedor (nombre, RUC, dirección, rubro, contacto, teléfono, correo). TBL-24 en INT-023 refleja el nuevo registro de inmediato. Las validaciones de obligatorios, formato de RUC y unicidad garantizan que no se persistan registros inválidos o duplicados. La conexión con db_siger permanece abierta para otras operaciones del módulo.

**Datos y controles:** Tab_proveedor (INSERT). INT-023 Gestión de Proveedores · INP-40 Nombre o razón social (obligatorio) · INP-41 RUC, 11 dígitos (obligatorio) · INP-42 Dirección (obligatorio) · INP-43 Nombre de contacto (obligatorio) · INP-44 Teléfono · INP-45 Correo electrónico · SEL-15 Rubro (obligatorio) · BTN-35 Nuevo Proveedor · BTN-01 Guardar · BTN-02 Cancelar · TBL-24 (Código, Nombre, RUC, Rubro, Contacto, Acciones) · MSG-74, MSG-75, MSG-76, MSG-77.

## ILA-0024 — Consultar Proveedor

- **Versión / fecha:** 01.00 · 23/06/2026 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0006 · **Especificación:** ESP-DDDD (sin asignar en el documento) · **Artefactos:** INT-024, CCI-01

**Precondición:** El actor inició sesión con credenciales válidas y un perfil con permisos de lectura sobre el módulo de Gestión de Proveedores. db_siger activa y con respuesta aceptable para SELECT; Tab_proveedor operativa, íntegra y sin bloqueos de lectura. El sistema está en estado consistente: puede o no haber proveedores; en ambos casos presenta el listado o notifica la ausencia de registros.

**Flujo principal:**
1. El actor accede al módulo de Gestión de Proveedores desde el menú principal.
2. El sistema carga INT-024 (Gestión de Proveedores) y ejecuta automáticamente un SELECT sobre Tab_proveedor con todos los proveedores vigentes.
3. Presenta TBL-24 (Código, Nombre, RUC, Rubro, Contacto, Acciones) ordenado por código ascendente. Si Tab_proveedor está vacía, muestra MSG-78 en el área de TBL-24.
4. El actor puede ingresar en INP-46 (Campo de Búsqueda) un nombre o RUC y presionar BTN-13 (Buscar).
5. El sistema ejecuta un SELECT filtrado por coincidencia parcial en nombre y RUC y actualiza TBL-24 solo con las coincidencias; si no hay resultados, muestra MSG-79.
6. El actor presiona BTN-36 (Ver Detalle) en la fila del proveedor.
7. El sistema recupera el registro completo con un SELECT por código exacto y abre MOD-05 (Modal de Detalle del Proveedor) en solo lectura: Código, Nombre, RUC, Dirección, Rubro, Nombre de Contacto, Teléfono y Correo Electrónico.
8. El actor revisa la información y presiona BTN-15 (Cerrar) para volver a TBL-24.

**Flujos alternativos:**
- Limpiar filtro: BTN-16 (Limpiar Filtro) vacía INP-46 y vuelve a ejecutar el SELECT general, actualizando TBL-24 con todos los registros.

**Reglas y mensajes:**
- MSG-78: «No se encontraron proveedores registrados en el sistema. Puede iniciar el registro de un nuevo proveedor.»
- MSG-79: «No se encontraron proveedores que coincidan con el criterio de búsqueda ingresado. Verifique el dato e intente nuevamente.»

**Postcondición:** El actor visualiza el listado completo o filtrado y el detalle de cualquier proveedor, fiel y en tiempo real respecto a Tab_proveedor. La operación es solo lectura (SELECT) y no modifica la tabla. La conexión con db_siger permanece abierta para encadenar actualización o eliminación en la misma sesión.

**Datos y controles:** Tab_proveedor (SELECT). INT-024 Gestión de Proveedores · INP-46 Búsqueda por nombre o RUC · BTN-13 Buscar · BTN-36 Ver Detalle · BTN-15 Cerrar · BTN-16 Limpiar Filtro · TBL-24 (Código, Nombre, RUC, Rubro, Contacto, Acciones) · MOD-05 Modal de detalle (solo lectura) · MSG-78, MSG-79.

## ILA-0025 — Actualizar Proveedor

- **Versión / fecha:** 01.00 · 23/06/2026 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0006 · **Especificación:** ESP-DDDD (sin asignar en el documento) · **Artefactos:** INT-025, CCI-01

**Precondición:** El actor inició sesión con credenciales válidas y un perfil con permisos de escritura sobre el módulo de Gestión de Proveedores. db_siger activa para ejecutar el SELECT previo y el UPDATE de forma atómica; Tab_proveedor operativa y sin bloqueos para UPDATE. Existe al menos un proveedor en Tab_proveedor y el actor lo ha seleccionado en TBL-24 (el sistema cuenta con su identificador único). El catálogo de rubros está cargado para SEL-15.

**Flujo principal:**
1. El actor accede al módulo de Gestión de Proveedores desde el menú principal.
2. El sistema carga INT-025 (Gestión de Proveedores), consulta Tab_proveedor y presenta TBL-24.
3. El actor localiza el proveedor con INP-46 (Campo de Búsqueda) y BTN-13 (Buscar) o recorriendo TBL-24.
4. El actor presiona BTN-37 (Editar) en la fila del proveedor.
5. El sistema consulta Tab_proveedor por código exacto y abre MOD-06 (Modal de Edición de Proveedor) precargado con los valores vigentes. Editables: INP-42 (Dirección), SEL-15 (Rubro), INP-43 (Nombre de Contacto), INP-44 (Teléfono de Contacto), INP-45 (Correo Electrónico de Contacto), INP-47 (Precio de Costo) e INP-48 (Precio de Venta).
6. Nombre y RUC se muestran en solo lectura en MOD-06 porque son los identificadores del proveedor (el documento los rotula «INP-42 (Nombre) e INP-43 (RUC)», códigos que en el mismo documento corresponden a Dirección y Contacto).
7. El actor modifica dirección, rubro, contacto, precio de costo y/o precio de venta y presiona BTN-01 (Guardar).
8. El sistema verifica que los obligatorios modificables (INP-42, SEL-15, INP-43) no estén vacíos; si alguno lo está, MSG-74 resaltando el campo.
9. Si INP-47 fue modificado, valida que sea un número positivo mayor a cero; si no, MSG-80.
10. Si INP-48 fue modificado, valida que sea estrictamente mayor que INP-47 (margen de utilidad positivo); si no, MSG-81.
11. Ejecuta UPDATE en Tab_proveedor persistiendo solo los campos modificados y preservando los no editados.
12. Cierra MOD-06, actualiza la fila en TBL-24 automáticamente y muestra MSG-82.

**Flujos alternativos:**
- Cancelar: BTN-02 (Cancelar) en MOD-06 antes de BTN-01 descarta las modificaciones, cierra MOD-06 sin UPDATE y retorna a TBL-24 sin alteraciones.

**Reglas y mensajes:**
- MSG-74: «El campo [nombre del campo] es obligatorio. Por favor, complételo para continuar.»
- MSG-80: «El precio de costo ingresado no es válido. Debe ser un valor numérico positivo mayor a cero.»
- MSG-81: «El precio de venta debe ser mayor al precio de costo para garantizar un margen de utilidad positivo en la operación comercial.»
- MSG-82: «Los datos del proveedor han sido actualizados exitosamente.»
- Regla de negocio: precio de venta > precio de costo. Nombre y RUC no son modificables.

**Postcondición:** Los atributos modificados (dirección, rubro, contacto, precio de costo y/o precio de venta) quedan persistidos en Tab_proveedor. TBL-24 en INT-025 refleja los datos actualizados de inmediato. Las validaciones previas al UPDATE aseguran que solo se persistan valores correctos. La conexión con db_siger permanece abierta para otras operaciones.

**Datos y controles:** Tab_proveedor (UPDATE). INT-025 Gestión de Proveedores · INP-42 Dirección (editable) · INP-43 Nombre de contacto (editable) · INP-44 Teléfono (editable) · INP-45 Correo (editable) · INP-46 Búsqueda por nombre o RUC · INP-47 Precio de costo (numérico) · INP-48 Precio de venta (numérico, calculado en base al costo) · SEL-15 Rubro · BTN-01 Guardar · BTN-02 Cancelar · BTN-13 Buscar · BTN-37 Editar · TBL-24 Proveedores · MOD-06 Modal de edición · MSG-74, MSG-80, MSG-81, MSG-82.

## ILA-0026 — Eliminar Proveedor

- **Versión / fecha:** 01.00 · 23/06/2026 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0006 · **Especificación:** ESP-DDDD (sin asignar en el documento) · **Artefactos:** INT-026, CCI-01

**Precondición:** El actor inició sesión con credenciales válidas y un perfil con permisos de eliminación sobre el módulo de Gestión de Proveedores (operación irreversible, solo personal con acceso suficiente). db_siger activa para ejecutar la verificación de integridad referencial (SELECT) y el DELETE de forma segura y atómica; Tab_proveedor operativa y sin bloqueos para DELETE. Existe al menos un proveedor y el actor lo seleccionó en TBL-24. El proveedor no debe tener transacciones activas, órdenes de compra abiertas ni relaciones pendientes con otras entidades en db_siger.

**Flujo principal:**
1. El actor accede al módulo de Gestión de Proveedores desde el menú principal.
2. El sistema carga INT-026 (Gestión de Proveedores), consulta Tab_proveedor y presenta TBL-24.
3. El actor localiza el proveedor con INP-46 (Campo de Búsqueda) y BTN-13 (Buscar) o recorriendo TBL-24.
4. El actor presiona BTN-38 (Eliminar) en la fila del proveedor.
5. El sistema consulta (SELECT) las tablas relacionadas para detectar dependencias activas (órdenes de compra abiertas, transacciones pendientes u otras relaciones). Si existen, muestra MSG-83 y detiene el proceso sin operar sobre la base de datos.
6. Sin dependencias, abre MOD-07 (Modal de Confirmación de Eliminación) con nombre y RUC del proveedor y LBL-16 con la advertencia.
7. El actor lee la advertencia y presiona BTN-39 (Confirmar Eliminación).
8. El sistema ejecuta DELETE en Tab_proveedor, eliminando el registro de forma permanente.
9. Cierra MOD-07, quita la fila de TBL-24 automáticamente y muestra MSG-84.

**Flujos alternativos:**
- Cancelar: BTN-15 (Cerrar) o BTN-40 (Cancelar) en MOD-07 antes de BTN-39 cierran el modal sin DELETE y retornan a TBL-24 con el listado intacto.

**Reglas y mensajes:**
- MSG-83: «No es posible eliminar el proveedor seleccionado porque registra operaciones activas asociadas en el sistema. Por favor, finalice o cancele dichas operaciones antes de proceder con la baja del proveedor.»
- LBL-16: «¿Está seguro de que desea eliminar al proveedor [Nombre del Proveedor] con RUC [número de RUC]? Esta acción es permanente e irreversible y no podrá deshacerse una vez confirmada.»
- MSG-84: «El proveedor ha sido eliminado exitosamente del sistema. Esta acción no puede revertirse.»

**Postcondición:** El registro ya no existe en Tab_proveedor (eliminación física permanente; no recuperable desde la interfaz sin intervención directa en la base de datos). TBL-24 en INT-026 refleja el listado sin el proveedor. La verificación previa de dependencias preserva la integridad referencial (sin registros huérfanos). La conexión con db_siger se cierra de forma segura tras la operación.

**Datos y controles:** Tab_proveedor (DELETE); tablas relacionadas (SELECT de dependencias). INT-026 Gestión de Proveedores · INP-46 Búsqueda por nombre o RUC · BTN-13 Buscar · BTN-38 Eliminar · BTN-39 Confirmar Eliminación · BTN-40 Cancelar (en modal) · BTN-15 Cerrar MOD-07 · TBL-24 Proveedores · MOD-07 Modal de confirmación (nombre y RUC) · LBL-16 Advertencia de irreversibilidad · MSG-83, MSG-84.
