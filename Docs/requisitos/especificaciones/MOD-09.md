# Especificaciones — MOD-09 Financiero y Reportes

> Snapshot del Drive extraído el 2026-11-29. Fuente: carpeta «Elicitación de Requisitos». Se transcribe solo la última versión de cada documento. Ver [README](../README.md).

## ESP-0008 — Registrar Tipos de Transacción del Negocio

- **Versión / fecha:** 1.0.0 · 20/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001, ACT-0003 · **Ilación:** ILA-0008 · **Artefactos:** INT-008, TBL-08, INP-10, INP-11, SEL-06, BTN-12, BTN-01, BTN-02, LBL-01, LBL-02, MSG-17, MSG-18, MSG-19, MSG-20, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «GestionTiposTransaccion»: «El actor no cuenta con los permisos necesarios para registrar tipos de transacción.»
- Conexión: «Sin conexión con la base de datos db_siger.» · Tabla Tab_tipo_transaccion: «La tabla Tab_tipo_transaccion no está inicializada u operativa.»

**Procedimiento:**
1. El actor accede a «Gestión de Tipos de Transacción»; se renderiza INT-008 y TBL-08 se carga con todos los registros de Tab_tipo_transaccion (código, nombre, descripción, estado).
2. BTN-12 habilita el formulario (INP-10, INP-11, SEL-06); SEL-06 carga «Activo», «Inactivo».
3. Se capturan nombre, descripción y estado; el actor pulsa BTN-01.
4. Nombre vacío → LBL-02/MSG-17 «El campo Nombre del tipo de transacción es obligatorio. Por favor, complételo para continuar.»
5. Nombre ya existe en Tab_tipo_transaccion → LBL-02/MSG-18 «El tipo de transacción ingresado ya se encuentra registrado en el sistema. Por favor, ingrese un nombre diferente.»
6. Estado nulo → LBL-02/MSG-19 «Debe seleccionar un estado para el tipo de transacción antes de continuar.»
7. Transacción: INSERT en Tab_tipo_transaccion (nombre, descripción, estado); confirmar.
8. TBL-08 agrega la fila; LBL-01 «El tipo de transacción ha sido registrado exitosamente en el sistema.»; limpia el formulario y retorna a TBL-08.
9. Alternativo BTN-02: descarta cambios del formulario y retorna a TBL-08.

**Postcondición:** Tipo persistido en Tab_tipo_transaccion con todos sus atributos; nombre único (MSG-18); estado asignado; TBL-08 actualizado; formulario limpio; conexión disponible.

**Notas:** INSERT dentro de transacción atómica. Tres tipos predefinidos cargados desde la BD («Servicio de taller», «Venta de repuestos/accesorios», «Venta de motos»), pero se permiten nuevos tipos. El texto de LBL-01 difiere levemente de MSG-20 de la ILA («…exitosamente en el sistema.»).

## ESP-0009 — Consultar Tipos de Transacción Registrados

- **Versión / fecha:** 1.0.0 · 20/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001, ACT-0003 · **Ilación:** ILA-0009 · **Artefactos:** INT-009, TBL-09, INP-12, SEL-07, BTN-13, BTN-14, BTN-15, BTN-16, MOD-01 (modal), LBL-06, MSG-21, MSG-22, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «GestionTiposTransaccion»: «El actor no cuenta con los permisos necesarios para consultar tipos de transacción.»
- Conexión: «Sin conexión con la base de datos db_siger.» · Tabla Tab_tipo_transaccion: «La tabla Tab_tipo_transaccion no está inicializada u operativa.»

**Procedimiento:**
1. Se renderiza INT-009; TBL-09 carga todos los registros (código, nombre, descripción, estado, acciones); LBL-06 «Total de registros: <n>».
2. Si el total es 0 → MSG-21 «No se encontraron tipos de transacción registrados en el sistema. Puede iniciar el registro de un nuevo tipo desde el módulo correspondiente.»
3. Si hay filtro de nombre (INP-12) o estado (SEL-07), BTN-13 filtra Tab_tipo_transaccion; sin resultados → MSG-22 «No se encontraron tipos de transacción que coincidan con el criterio de búsqueda ingresado. Verifique el dato e intente nuevamente.», limpia TBL-09 y LBL-06 «Total de registros: 0»; con resultados actualiza TBL-09 y LBL-06.
4. BTN-14 obtiene el detalle por código y abre MOD-01 en solo lectura (código, nombre completo, descripción detallada, estado, fecha de creación).
5. BTN-15 cierra MOD-01 y retorna a TBL-09.
6. Alternativo BTN-16: limpia INP-12 y SEL-07, recarga el listado completo y actualiza LBL-06.

**Postcondición:** Solo SELECT, ningún registro creado, modificado ni eliminado; detalle recuperado correctamente; TBL-09 y LBL-06 coherentes con los filtros; MOD-01 cerrado sin modificar datos; filtros restaurados con BTN-16; conexión disponible.

**Notas:** Filtros opcionales; sin filtros se muestra el listado completo. LBL-06 se actualiza dinámicamente.

## ESP-0010 — Actualizar Información de Tipos de Transacción

- **Versión / fecha:** 1.0.0 · 20/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001, ACT-0003 · **Ilación:** ILA-0010 · **Artefactos:** INT-010, TBL-15, SEL-10, INP-10, INP-11, SEL-06, BTN-01, BTN-02, LBL-01, LBL-02, MSG-17, MSG-41, MSG-19, MSG-40, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «GestionTiposTransaccion»: «El actor no cuenta con los permisos necesarios para modificar tipos de transacción.»
- Conexión: «Sin conexión con la base de datos db_siger.» · Tabla Tab_tipo_transaccion: «La tabla Tab_tipo_transaccion no está inicializada u operativa.»
- Existe al menos un tipo registrado: «No existen tipos de transacción registrados en el sistema.»

**Procedimiento:**
1. Se renderiza INT-010; TBL-15 carga todos los registros (código, nombre, descripción, estado, acciones).
2. Selección con SEL-10; si es nula → LBL-02 «Debe seleccionar un tipo de transacción para editar.»
3. Si el registro ya no existe → LBL-02 «El tipo de transacción seleccionado ya no existe. Puede haber sido eliminado por otro usuario.»
4. Habilita el formulario y precarga INP-10, INP-11 y SEL-06 con los valores actuales; el actor modifica y pulsa BTN-01.
5. Nombre vacío → LBL-02/MSG-17 «El campo Nombre del tipo de transacción es obligatorio. Por favor, complételo para continuar.»
6. Nombre duplicado (excluyendo el registro actual) → LBL-02/MSG-41 «El nombre ingresado ya está registrado para otro tipo de transacción. Por favor, ingrese un nombre diferente.»
7. Estado nulo → LBL-02/MSG-19 «Debe seleccionar un estado para el tipo de transacción antes de continuar.»
8. Transacción: UPDATE en Tab_tipo_transaccion (código, nombre, descripción, estado); confirmar.
9. TBL-15 actualiza la fila; LBL-01 «La información del tipo de transacción ha sido actualizada exitosamente.»; deshabilita el formulario y retorna a TBL-15.
10. Alternativo BTN-02: descarta cambios del formulario y retorna a TBL-15.

**Postcondición:** Registro actualizado en Tab_tipo_transaccion; nombre único (MSG-41); ningún otro registro modificado ni eliminado; TBL-15 refleja los nuevos valores; formulario cerrado; conexión disponible.

**Notas:** La validación de duplicado excluye el registro actual (permite conservar el mismo nombre). UPDATE en transacción atómica. BTN-02 restaura los valores originales. Se verifica que el registro siga existiendo antes del UPDATE para manejar eliminaciones concurrentes. La ESP no menciona el registro de trazabilidad (fecha, hora, usuario) que sí exige la ILA.

## ESP-0011 — Eliminar Tipos de Transacción

- **Versión / fecha:** 1.0.0 · 20/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001, ACT-0003 · **Ilación:** ILA-0011 · **Artefactos:** INT-011, TBL-16, INP-12, SEL-11, INP-29, BTN-13, BTN-17, BTN-18, BTN-02, MOD-04 (modal de confirmación), LBL-08, LBL-01, LBL-02, MSG-21, MSG-22, MSG-42, MSG-44, MSG-43, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «GestionTiposTransaccion»: «El actor no cuenta con los permisos necesarios para eliminar tipos de transacción.»
- Conexión: «Sin conexión con la base de datos db_siger.» · Tablas Tab_tipo_transaccion, Tab_auditoria: «Las tablas requeridas no están inicializadas u operativas.»
- Existe al menos un tipo registrado: «No existen tipos de transacción registrados en el sistema.»

**Procedimiento:**
1. Se renderiza INT-011; TBL-16 carga todos los registros (código, nombre, descripción, estado, acciones). Si no hay → MSG-21 «No se encontraron tipos de transacción registrados en el sistema.» y se detiene.
2. Si hay filtro INP-12, BTN-13 filtra; sin resultados → MSG-22 «No se encontraron tipos de transacción que coincidan con el criterio de búsqueda ingresado.» y limpia TBL-16; si no, actualiza TBL-16.
3. BTN-17 selecciona la fila; si es nula → LBL-02 «Debe seleccionar un tipo de transacción.»
4. Integridad referencial: si el tipo tiene dependencias → LBL-02/MSG-44 «El tipo de transacción no puede ser eliminado porque se encuentra asociado a operaciones comerciales activas en el sistema.»
5. Abre MOD-04; LBL-08 muestra código, nombre, descripción, estado, fecha de creación; MSG-42 «Advertencia: la operación de eliminación es permanente e irreversible. El registro será dado de baja de forma definitiva de db_siger.»
6. Captura motivo (SEL-11) y observaciones (INP-29); motivo nulo → LBL-02 «Debe seleccionar el motivo de eliminación antes de continuar.»
7. BTN-18: transacción única que elimina el registro de Tab_tipo_transaccion e inserta en Tab_auditoria (tipo eliminado, usuario, fecha/hora, motivo, observaciones); confirmar.
8. TBL-16 quita la fila; cierra MOD-04; LBL-01 «El tipo de transacción ha sido eliminado exitosamente del sistema.»
9. Alternativo BTN-02: cierra MOD-04 y retorna a TBL-16.

**Postcondición:** Tipo eliminado de Tab_tipo_transaccion; auditoría en Tab_auditoria con fecha, hora, usuario, motivo y observaciones; integridad referencial preservada (MSG-44); TBL-16 actualizado; MOD-04 cerrado; conexión cerrada correctamente.

**Notas:** DELETE y auditoría en una única transacción atómica (si uno falla se revierte todo). SEL-11 obligatorio, INP-29 opcional. Diferencias con la ILA: la verificación de uso se hace al seleccionar (antes del modal), no al confirmar; MSG-21/MSG-22 aparecen recortados; el mensaje de motivo no se rotula como MSG-32.

## ESP-0039 — Registro de Gasto Operativo

- **Versión / fecha:** 1.0.0 · 15/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0039 · **Artefactos:** INT-039, INP-26, INP-27, INP-28, SEL-12, BTN-01, BTN-02, TBL-32, LBL-01, MSG-35, MSG-36, MSG-37, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «GestionGastosOperativos» (ESCRITURA): «El actor no cuenta con los permisos necesarios para registrar gastos operativos.»
- Conexión: «Sin conexión con la base de datos db_siger.» · Tabla Tab_gasto_operativo: «Las tablas requeridas no están inicializadas u operativas.»
- Catálogo de categorías de gasto con al menos una: «El catálogo de categorías de gasto no está disponible. El registro no puede continuar.»
- La ausencia de comprobante de pago NO es condición de error.

**Procedimiento:**
1. Acceso a «Gestión de Gastos Operativos»: renderiza INT-039, muestra INP-26 (Concepto), INP-27 (Monto), INP-28 (Fecha) y carga SEL-12 desde Tab_categorias_gasto (alquiler, insumos, servicios básicos).
2. El actor ingresa los datos y presiona BTN-01.
3. Obligatorios (MSG-35, resaltando el campo): concepto vacío → «El campo Concepto es obligatorio. Por favor, complételo para continuar.»; monto vacío → «El campo Monto es obligatorio. Por favor, complételo para continuar.»; fecha vacía → «El campo Fecha es obligatorio. Por favor, complételo para continuar.»; categoría nula → «El campo Categoría es obligatorio. Por favor, seleccione una opción.»
4. Monto ≤ 0 o no numérico → MSG-36 «El monto ingresado no es válido. Debe ser un valor numérico mayor a cero.»
5. Fecha con formato inválido o futura → MSG-37 «La fecha ingresada no es válida. Verifique el formato o que no corresponda a una fecha futura.»
6. Inserta en Tab_gasto_operativo (concepto, monto, fecha, categoría, usuario = código del actor); el comprobante es opcional.
7. Actualiza TBL-32, muestra LBL-01 «El gasto operativo ha sido registrado exitosamente.» y limpia el formulario.
8. Alternativo BTN-02: descarta cambios y retorna a la vista de gastos operativos.

**Postcondición:** Gasto persistido de forma íntegra en Tab_gasto_operativo y vinculado al usuario (trazabilidad); monto numérico positivo apto para el cálculo de utilidad (ILA-0043); TBL-32 actualizada; formulario limpio; conexión activa.

**Notas:** Admite explícitamente la ausencia de comprobante. INSERT directo, sin transacción multi-tabla. El usuario se registra internamente para trazabilidad. MSG-35 se reutiliza para los campos obligatorios interpolando el nombre del campo. Los valores alimentan el cálculo de utilidad de ILA-0043 (la ILA cita ILA-0005). Autor de plantilla distinto (AUT-0001); Fuente «FUE-DDDD / Ninguno».

## ESP-0040 — Consulta de Gastos Operativos

- **Versión / fecha:** 1.0.0 · 15/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0040 (el campo «Código ilación» dice por error «ESP-0040») · **Artefactos:** INT-040, SEL-13, SEL-14, BTN-13, BTN-16, TBL-32, MSG-113, MSG-114, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «GestionGastosOperativos» (LECTURA): «El actor no cuenta con los permisos necesarios para consultar gastos operativos.»
- Conexión: «Sin conexión con la base de datos db_siger.» · Tabla Tab_gasto_operativo: «Las tablas requeridas no están inicializadas u operativas.»
- Catálogo de categorías con al menos una: «El catálogo de categorías no está disponible. El filtro de categoría no puede operar.»
- La ausencia de registros es un resultado válido que se informa explícitamente.

**Procedimiento:**
1. Acceso a «Gestión de Gastos Operativos»: renderiza INT-040 y carga todos los gastos en TBL-32 (sin filtros).
2. Muestra SEL-13 (categoría) y SEL-14 (rango de período); ambos opcionales (pueden ser nulos).
3. BTN-13: si hay período y fechaInicio > fechaFin → MSG-113 «El periodo seleccionado no es válido. La fecha inicial no puede ser posterior a la fecha final.»
4. Consulta Tab_gasto_operativo con filtroCategoria, filtroFechaInicio y filtroFechaFin.
5. Sin resultados → MSG-114 «No se encontraron gastos registrados para los criterios seleccionados.» y TBL-32 vacía; con resultados → TBL-32 (Concepto, Monto, Fecha, Categoría, Acciones).
6. Alternativo BTN-16: limpia SEL-13 y SEL-14 y recarga todos los gastos en TBL-32.

**Postcondición:** Ningún registro de Tab_gasto_operativo insertado, actualizado ni eliminado; TBL-32 refleja exactamente los registros que cumplen los criterios; filtros visibles; conexión activa.

**Notas:** Estrictamente de lectura. SEL-13 y SEL-14 son opcionales e independientes (conjunta o individualmente). MSG-114 evita que la ausencia de datos parezca un error. BTN-16 restaura el listado completo. MSG-113 solo se evalúa si se seleccionaron fechas; sin fechas no hay restricción temporal. Autor de plantilla AUT-0001; Fuente «FUE-DDDD / Ninguno».

## ESP-0041 — Actualización de Gastos Operativos

- **Versión / fecha:** 1.0.0 · 15/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0041 (el campo «Código ilación» dice por error «ESP-0041») · **Artefactos:** INT-041, MOD-18, INP-26, INP-27, INP-28, SEL-12, BTN-01, BTN-02, BTN-03, TBL-32, MSG-35, MSG-36, MSG-115, MSG-116, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «GestionGastosOperativos» (ESCRITURA): «El actor no cuenta con los permisos necesarios para editar gastos operativos.»
- Conexión: «Sin conexión con la base de datos db_siger.» · Tabla Tab_gasto_operativo: «Las tablas requeridas no están inicializadas u operativas.»
- La existencia del registro se valida formalmente en el procedimiento, justo antes del UPDATE (eliminación concurrente).

**Procedimiento:**
1. Acceso a «Gestión de Gastos Operativos»: renderiza INT-041 y carga todos los gastos en TBL-32.
2. BTN-03 en la fila: obtiene el gasto por id, abre MOD-18 y precarga INP-26 (concepto), INP-27 (monto), INP-28 (fecha) y SEL-12 (categoría).
3. El actor modifica y presiona BTN-01 en MOD-18.
4. Obligatorios (MSG-35, resaltando el campo): «El campo Concepto es obligatorio. Por favor, complételo para continuar.» · «El campo Monto es obligatorio. Por favor, complételo para continuar.» · «El campo Fecha es obligatorio. Por favor, complételo para continuar.» · «El campo Categoría es obligatorio. Por favor, seleccione una opción.»
5. Monto ≤ 0 o no numérico → MSG-36 «El monto ingresado no es válido. Debe ser un valor numérico mayor a cero.»
6. Registro inexistente → MSG-115 «El registro que intenta actualizar ya no existe. Puede haber sido eliminado previamente.», cierra MOD-18 y refresca TBL-32.
7. Actualiza Tab_gasto_operativo (id, concepto, monto, fecha, categoría); cierra MOD-18, refresca TBL-32 y muestra MSG-116 «El gasto operativo ha sido actualizado exitosamente.»
8. Alternativo BTN-02 en MOD-18: cierra el modal sin escritura en db_siger.

**Postcondición:** Valores corregidos persistidos sustituyendo los erróneos; monto numérico positivo válido para el cálculo de utilidad (ILA-0043); TBL-32 actualizada sin recarga manual; MOD-18 cerrado; conexión activa.

**Notas:** Edición en MOD-18 precargado. La existencia se valida inmediatamente antes del UPDATE para cubrir eliminación concurrente. MSG-35 se reutiliza para los cuatro obligatorios con interpolación. MSG-115 y MSG-116 se comparten con ILA-0046 (actualización de sueldo). A diferencia del registro (ESP-0039), aquí no se valida la fecha (sin MSG-37). Autor de plantilla AUT-0001; Fuente «FUE-DDDD / Ninguno».

## ESP-0042 — Eliminación de Gastos Operativos

- **Versión / fecha:** 1.0.0 · 15/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0042 (el campo «Código ilación» dice por error «ESP-0042») · **Artefactos:** INT-042, MOD-19, BTN-04, BTN-20, BTN-02, TBL-32, MSG-117, MSG-118, MSG-119, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «GestionGastosOperativos» (ELIMINACION): «El actor no cuenta con los permisos necesarios para eliminar gastos operativos.»
- Conexión: «Sin conexión con la base de datos db_siger.» · Tabla Tab_gasto_operativo: «Las tablas requeridas no están inicializadas u operativas.»
- La existencia del registro se valida en el procedimiento, antes del DELETE (eliminación concurrente).

**Procedimiento:**
1. Acceso a «Gestión de Gastos Operativos»: renderiza INT-042 y carga todos los gastos en TBL-32.
2. BTN-04 en la fila: abre MOD-19 y muestra MSG-117 «¿Está seguro de eliminar este gasto operativo? Esta acción no se puede deshacer.»
3. BTN-20 (Confirmar Eliminación): si el registro ya no existe → MSG-118 «El registro ya no existe o fue eliminado previamente.», cierra MOD-19, refresca TBL-32 y se detiene.
4. Elimina el registro por id de Tab_gasto_operativo; cierra MOD-19, refresca TBL-32 y muestra MSG-119 «El gasto operativo ha sido eliminado exitosamente.»
5. Cierra la conexión con db_siger (transacción terminal).
6. Alternativo BTN-02 en MOD-19: cierra el modal sin escritura; el registro se conserva.

**Postcondición:** El registro ya no existe en Tab_gasto_operativo (permanente e irreversible) y su id no retorna resultados; TBL-32 consistente con db_siger; MOD-19 cerrado; conexión cerrada correctamente.

**Notas:** Doble control: confirmación explícita en MOD-19 y validación de existencia inmediatamente antes del DELETE para evitar errores silenciosos. La conexión se cierra expresamente, a diferencia de otras operaciones. El gasto eliminado deja de contar en el cálculo de utilidad del período (ILA-0043), afectando el balance histórico si pertenece al período activo. Autor de plantilla AUT-0001; Fuente «FUE-DDDD / Ninguno».

## ESP-0043 — Calcular utilidad del período

- **Versión / fecha:** 1.0.0 · 15/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ESP-0043 (el campo «Código ilación» dice ESP-0043; corresponde a ILA-0043) · **Artefactos:** INT-043, SEL-14, BTN-99, LBL-29, LBL-30, LBL-31, MSG-113, MSG-120, MSG-121, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permisos de LECTURA en «ModuloIngresos» y «GestionGastosOperativos»: «El actor no cuenta con los permisos necesarios para consultar ingresos y gastos operativos.»
- Conexión: «Sin conexión con la base de datos db_siger.» · Tablas Tab_gasto_operativo, Tab_ingreso: «Las tablas requeridas no están inicializadas u operativas.»
- Puede existir o no al menos un registro en el período; si ambos totales son nulos se informa al actor.

**Procedimiento:**
1. El actor accede a «Gestión de Gastos Operativos», sección «Resumen/Utilidad»; se renderiza INT-043 y SEL-14.
2. Se obtiene el rango de SEL-14; el actor pulsa BTN-99 (Calcular Utilidad).
3. Si fechaInicio > fechaFin → MSG-113 «El periodo seleccionado no es válido. La fecha inicial no puede ser posterior a la fecha final.» y se detiene.
4. Suma montos de Tab_ingreso y de Tab_gasto_operativo con fecha BETWEEN fechaInicio AND fechaFin.
5. Si ambos totales son nulos o 0 → MSG-120 «No existen registros de ingresos ni de gastos para el periodo seleccionado.» y se detiene.
6. Nulos se tratan como 0; Utilidad = Total Ingresos − Total Gastos.
7. Muestra LBL-30 (ingresos), LBL-31 (gastos) y LBL-29 (utilidad).
8. Si utilidad < 0 aplica estilo de alerta «pérdida» a LBL-29.
9. MSG-121 «El cálculo de la utilidad del periodo se ha generado exitosamente.»

**Postcondición:** Tab_gasto_operativo y Tab_ingreso sin modificaciones; LBL-29/30/31 consistentes con db_siger; conexión activa.

**Notas:** Operación derivada de solo lectura (SELECT con SUM). La validación de existencia evita mostrar utilidad cero confundible con un período sin actividad. SEL-14 es compartido con ILA-0040 e ILA-0045; BTN-99 es exclusivo de esta especificación (la ILA usa BTN-08).

## ESP-0056 — Registro de Ingreso por Área de Negocio

- **Versión / fecha:** 01.00 · 14/07/26 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0056 · **Artefactos:** INT-0056, SEL-20, SEL-21, INP-62, INP-63, INP-64, BTN-61, BTN-02, TBL-28, LBL-20, MSG-133, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «GestionIngresos»: «El actor no cuenta con los permisos necesarios.»
- Tablas Tab_ING, Tab_ARN, Tab_MEC: «Sin conexión con la base de datos db_siger.» · «Las tablas requeridas no están inicializadas u operativas.»
- Al menos un área en Tab_ARN: «No existen áreas de negocio configuradas en el catálogo.»
- Mecánicos activos: se valida en el procedimiento solo para «Servicio de Taller».

**Procedimiento:**
1. El actor accede a «Registro de Ingresos»; se renderiza INT-0056 y se carga SEL-20 desde Tab_ARN (Servicio de Taller, Venta de Repuestos/Accesorios, Venta de Motos).
2. Si el área es «Servicio de Taller» y no hay mecánicos activos: «No existen mecánicos activos disponibles para asociar al ingreso.» en LBL-20; si los hay, habilita SEL-21 con mecánicos en estado «Activo».
3. Lee monto (INP-62), concepto (INP-63) y fecha (INP-64, por defecto la fecha actual, editable) y, si aplica, el mecánico; el actor pulsa BTN-61.
4. Validaciones en LBL-20: sin área → «Debe seleccionar un área de negocio.»; monto no numérico positivo → «El monto debe ser un valor numérico mayor a cero.»; concepto vacío → «El concepto del ingreso no puede estar vacío.»; taller sin mecánico → «Debe seleccionar un mecánico responsable del servicio.»
5. Transacción: INSERT en Tab_ING (área, mecánico o NULO si no es taller, monto, concepto, fecha, usuario); confirma.
6. Actualiza TBL-28; LBL-01 con MSG-133 «El ingreso ha sido registrado exitosamente en el sistema.»; limpia INT-0056 y retorna a la vista del módulo.
7. Alternativo BTN-02: descarta cambios y retorna a la vista del módulo.

**Postcondición:** Ingreso vinculado a su área y, si corresponde, a su mecánico; TBL-28 con fecha, área, monto y concepto; formulario limpio y disponible; conexión con db_siger abierta.

**Notas:** La validación de mecánicos activos es condicional a «Servicio de Taller» y va en el procedimiento. SEL-21 queda deshabilitado para otras áreas y mecanico se persiste NULO. INP-64 es editable para registros retroactivos justificados (no implementar como solo lectura). Cancelar no ejecuta INSERT. Tab_ING (INSERT); Tab_ARN, Tab_MEC (solo lectura).

## ESP-0057 — Eliminar Ingreso Registrado (con Auditoría)

- **Versión / fecha:** 01.00 · 14/07/26 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0057 · **Artefactos:** INT-0057, INP-69, INP-70, BTN-66, BTN-67, BTN-15, BTN-02, TBL-31, MOD-17, LBL-01, LBL-26, LBL-27, MSG-134, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «EliminacionIngresos»: «El actor no cuenta con los permisos de eliminación necesarios.»
- Conexión: «Sin conexión con la base de datos db_siger.» · Tablas Tab_ING, Tab_AUD: «Las tablas requeridas no están inicializadas u operativas.»
- Existe al menos un ingreso no cerrado (cerrado == FALSO): «No existen ingresos disponibles para eliminar (todos están cerrados/conciliados o no hay registros).»

**Procedimiento:**
1. El actor accede a «Gestión de Ingresos»; se renderiza INT-0057.
2. Búsqueda con INP-69 (código, fecha o área); TBL-31 muestra código, fecha, área, monto y concepto.
3. BTN-66 sin fila seleccionada → LBL-27 «Debe seleccionar un ingreso de la tabla antes de continuar.»; con fila, abre MOD-17 con LBL-26 «¿Está seguro de que desea eliminar el ingreso seleccionado? Esta acción es permanente e irreversible.»
4. El actor ingresa el motivo en INP-70.
5. BTN-67: motivo vacío → LBL-27 «Debe ingresar el motivo de la eliminación.»; ingreso inexistente en Tab_ING → LBL-27 «El ingreso seleccionado ya no existe en el sistema.»
6. Transacción: elimina el ingreso de Tab_ING e inserta en Tab_AUD (ingreso, usuario, fecha/hora, motivo); confirma.
7. Quita la fila de TBL-31, muestra en LBL-01 MSG-134 «El ingreso ha sido eliminado exitosamente del sistema. Esta acción no puede revertirse.», cierra MOD-17 y retorna a la vista del módulo.
8. Alternativo BTN-15 o BTN-02 en MOD-17: cierra MOD-17 y retorna; TBL-31 intacta, sin operaciones sobre db_siger.

**Postcondición:** El ingreso ya no existe en Tab_ING ni en totales/desgloses; Tab_AUD registra ingreso, usuario, fecha/hora y motivo; TBL-31 actualizada; MOD-17 cerrado; módulo disponible; conexión activa.

**Notas:** DELETE e INSERT de auditoría en una sola transacción atómica; si falla la auditoría se revierte la eliminación. BTN-15 y BTN-02 se formalizan con la misma salida. Se añadió el filtro cerrado == FALSO (ingresos en reportes cerrados/conciliados no son candidatos); se recomienda confirmar si debe ser también validación bloqueante al presionar BTN-67. Tablas: Tab_ING (DELETE), Tab_AUD (INSERT).

## ESP-0058 — Desglose de Ingresos del Área de Servicio por Mecánico

- **Versión / fecha:** 01.00 · 14/07/26 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0058 · **Artefactos:** INT-0058, SEL-24, SEL-25, INP-67, INP-68, BTN-64, BTN-65, TBL-30, LBL-24, LBL-25, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «LecturaIngresos»: «El actor no cuenta con los permisos necesarios.»
- Conexión: «Sin conexión con la base de datos db_siger.» · Tablas Tab_ING, Tab_MEC: «Las tablas requeridas no están inicializadas u operativas.»
- La ausencia de mecánicos con ingresos en el rango NO bloquea: es un resultado válido (tabla vacía).

**Procedimiento:**
1. El actor accede a «Desglose de Ingresos por Mecánico»; se renderiza INT-0058 y SEL-24 carga «Semanal» y «Mensual».
2. Según el tipo de período, el sistema precarga fechas sugeridas en INP-67 e INP-68; el actor las ajusta.
3. SEL-25 se carga desde Tab_MEC con la opción «Todos los mecánicos».
4. BTN-64: fecha vacía → LBL-24 «Debe completar la fecha de inicio y la fecha de fin.»; inicio > fin → LBL-24 «La fecha de inicio debe ser anterior o igual a la fecha de fin.»
5. Consulta Tab_ING (área «Servicio de Taller», rango de fechas, mecánico filtrado) agrupando por mecánico: COUNT de servicios y SUM de monto.
6. TBL-30 muestra mecánico, cantidad de servicios y monto total; LBL-25 muestra la suma de los montos de TBL-30.
7. El actor puede cambiar los filtros y volver a presionar BTN-64; cada clic repite validación y consulta.
8. Alternativo BTN-65: restablece SEL-24, INP-67, INP-68 y SEL-25, limpia TBL-30 y LBL-25, sin consultar db_siger.

**Postcondición:** Sin modificaciones en Tab_ING ni Tab_MEC; TBL-30 refleja el desglose según los filtros vigentes; LBL-25 es la suma exacta de TBL-30; conexión disponible.

**Notas:** Solo lectura, sin transacción (como ESP-0055). La precondición narrativa de la ilación sobre ingresos existentes no bloquea, para permitir una tabla vacía. LBL-25 se calcula sumando lo ya agregado en TBL-30, sin segunda consulta. BTN-65 no reconsulta (a diferencia de BTN-16 en ESP-0055). No se define MSG de éxito. Tablas: Tab_ING (SELECT con agregación por mecánico), Tab_MEC (solo lectura).

## ESP-0059 — Consulta de Total de Ingresos por Área y Período

- **Versión / fecha:** 01.00 · 14/07/26 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0059 · **Artefactos:** INT-0059, SEL-22, SEL-23, INP-65, INP-66, BTN-62, BTN-63, TBL-29, LBL-22, LBL-23, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «LecturaIngresos»: «El actor no cuenta con los permisos necesarios.»
- Conexión: «Sin conexión con la base de datos db_siger.» · Tablas Tab_ING, Tab_ARN: «Las tablas requeridas no están inicializadas u operativas.»
- Tab_ARN tiene al menos un área: «No existen áreas de negocio configuradas en el catálogo.»
- La ausencia de ingresos en el rango NO bloquea: es un resultado válido (tabla vacía).

**Procedimiento:**
1. El actor accede a «Consulta de Ingresos por Área»; se renderiza INT-0059 y SEL-22 carga «Semanal» y «Mensual».
2. Según el tipo, el sistema precarga la semana o el mes actual en INP-65 e INP-66 (editables).
3. SEL-23 se carga desde Tab_ARN con la opción «Todas las áreas».
4. BTN-62: fecha vacía → LBL-22 «Debe completar la fecha de inicio y la fecha de fin.»; inicio > fin → LBL-22 «La fecha de inicio debe ser anterior o igual a la fecha de fin.»
5. Consulta Tab_ING (rango de fechas, área filtrada) agrupando por área con SUM de monto.
6. TBL-29 muestra área y monto total; LBL-23 muestra la suma de TBL-29.
7. El actor puede cambiar los filtros y volver a presionar BTN-62; cada clic repite validación y consulta.
8. Alternativo BTN-63: restablece SEL-22, INP-65, INP-66 y SEL-23, limpia TBL-29 y LBL-23, sin consultar db_siger.

**Postcondición:** Sin modificaciones en Tab_ING ni Tab_ARN; TBL-29 refleja los totales por área según los filtros; LBL-23 es la suma exacta de TBL-29; conexión disponible.

**Notas:** Solo lectura, como ESP-0055 y ESP-0058. TBL-29 puede quedar vacía. BTN-63 no reconsulta, igual que BTN-65 en ESP-0058. Tablas: Tab_ING (SELECT con agregación), Tab_ARN (solo lectura).

## ESP-0060 — Generación y Visualización de Reporte Financiero por Período

- **Versión / fecha:** 01.00 · 14/07/26 · **Estado:** Pendiente / Concluido (sin resolver en la plantilla) · **Importancia:** Vital / Opcional (sin resolver en la plantilla)
- **Actores:** ACT-0001 · **Ilación:** ILA-0060 · **Artefactos:** INT-0060, SEL-29, SEL-30, INP-75, INP-76, BTN-68, BTN-69, TBL-37, TBL-38, GRF-01, LBL-34, LBL-35, MSG-140, MSG-141, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «GestionFinanciera»: «El actor no cuenta con los permisos necesarios.»
- Conexión: «Sin conexión con la base de datos db_siger.» · Tablas Tab_REP, Tab_DRA, Tab_ING, Tab_EGR, Tab_ARN, Tab_MEC: «Las tablas requeridas no están inicializadas u operativas.»
- Tab_ARN tiene al menos un área: «No existen áreas de negocio configuradas en el catálogo.»
- La existencia de movimientos en el rango NO bloquea: un período sin movimientos es un reporte válido con montos en cero.

**Procedimiento:**
1. El actor accede a «Generación de Reportes Financieros»; se renderiza INT-0060 y SEL-29 carga «Semanal» y «Mensual».
2. El sistema sugiere el rango en INP-75 e INP-76 (editables); SEL-30 se carga desde Tab_ARN con «Todas las áreas».
3. BTN-68: fecha vacía o inicio > fin → en LBL-34 MSG-140 «El rango de fechas seleccionado no es válido. Verifique que la fecha de inicio sea anterior o igual a la fecha de fin.»
4. Calcula por área SUM de ingresos (Tab_ING) y SUM de egresos (Tab_EGR) en el rango y área filtrada; los combina y calcula utilidad = ingresos − egresos.
5. Transacción: inserta el encabezado en Tab_REP (período, fechas, área, usuario, fecha) y una fila por área en Tab_DRA (reporte, área, ingresos, egresos, utilidad); confirma.
6. Muestra TBL-37 y GRF-01 con el resumen por área.
7. Rendimiento por mecánico: consulta Tab_ING del área «Servicio de Taller» en el rango, agrupada por mecánico (COUNT servicios, SUM monto); muestra LBL-35 y TBL-38.
8. Muestra MSG-141 «El reporte financiero ha sido generado exitosamente con el código [código de reporte].»
9. Alternativo BTN-69: descarta cambios, sin INSERT, y retorna al panel de Gestión Financiera.

**Postcondición:** Encabezado en Tab_REP y desglose por área en Tab_DRA; TBL-37, GRF-01 y TBL-38 renderizados; INT-0060 lista para un nuevo reporte; conexión activa.

**Notas:** Tab_REP y Tab_DRA se insertan en una sola transacción atómica para evitar reportes huérfanos. TBL-38 se calcula y muestra siempre, aunque el área filtrada no sea «Servicio de Taller»; se recomienda validar con el actor si debe condicionarse a «Servicio de Taller» o «Todas las áreas». Tablas: Tab_REP, Tab_DRA (INSERT); solo lectura: Tab_ING, Tab_EGR, Tab_ARN, Tab_MEC.

## ESP-0061 — Exportación e Impresión de Reporte Financiero

- **Versión / fecha:** 01.00 · 14/07/26 · **Estado:** Pendiente / Concluido (sin resolver en la plantilla) · **Importancia:** Vital / Opcional (sin resolver en la plantilla)
- **Actores:** ACT-0001 · **Ilación:** ILA-0061 · **Artefactos:** INT-0061, SEL-31, BTN-13, TBL-39, LBL-36, BTN-70, BTN-71, BTN-72, LBL-01, LBL-02, MSG-142, MSG-143, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «LecturaFinanciera»: «El actor no cuenta con los permisos necesarios.»
- Conexión: «Sin conexión con la base de datos db_siger.» · Tablas Tab_REP, Tab_DRA: «Las tablas requeridas no están inicializadas u operativas.»
- Existe al menos un reporte en Tab_REP: «No existen reportes financieros generados para exportar o imprimir.»
- Capacidad del cliente (generación de archivos, cola de impresión): «La estación de trabajo no cuenta con los componentes necesarios para exportar o imprimir.»

**Procedimiento:**
1. El actor accede a «Historial de Reportes Financieros»; se renderiza INT-0061.
2. Criterio en SEL-31 (código o rango de fechas) y BTN-13: consulta Tab_REP (código, período, área, fecha de generación) y muestra TBL-39.
3. Al seleccionar una fila, LBL-36 muestra el resumen del reporte.
4. BTN-70 (Exportar PDF) o BTN-71 (Imprimir): sin selección, reporte inexistente en Tab_REP o detalle incompleto en Tab_DRA → en LBL-02 MSG-142 «El reporte seleccionado no está disponible o su información está incompleta. Intente con otro reporte.»
5. Arma el detalle completo (ingresos, egresos, utilidad por área, gráfico, rendimiento por mecánico); con PDF genera el archivo y entrega la descarga; con Imprimir muestra la vista de impresión y la envía a la cola.
6. Transacción: actualiza en Tab_REP la fecha de última exportación con la fecha/hora actual; confirma.
7. Muestra en LBL-01 MSG-143 «La exportación/impresión del reporte se completó correctamente.»
8. Alternativo BTN-72: cierra la vista previa y retorna al historial sin archivo, sin impresión y sin UPDATE.

**Postcondición:** Montos y contenido de Tab_REP y Tab_DRA sin cambios; fecha de última exportación/impresión registrada en Tab_REP; PDF disponible o impresión encolada; sin copia persistente en db_siger; conexión activa.

**Notas:** La verificación de capacidades del cliente es una validación de robustez añadida a partir de la precondición narrativa. BTN-72 no ejecuta el UPDATE de trazabilidad. Tablas: Tab_REP (UPDATE de fecha de exportación/impresión), Tab_DRA (solo lectura).

## ESP-0062 — Exportación e Impresión de Reporte Financiero

- **Versión / fecha:** 01.00 · 14/07/26 · **Estado:** Pendiente / Concluido (sin resolver en la plantilla) · **Importancia:** Vital / Opcional (sin resolver en la plantilla)
- **Actores:** ACT-0001 · **Ilación:** ILA-0062 · **Artefactos:** INT-0061, SEL-31, BTN-13, TBL-39, LBL-36, BTN-70, BTN-71, BTN-72, LBL-01, LBL-02, MSG-142, MSG-143, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «LecturaFinanciera»: «El actor no cuenta con los permisos necesarios.»
- Conexión: «Sin conexión con la base de datos db_siger.» · Tablas Tab_REP, Tab_DRA: «Las tablas requeridas no están inicializadas u operativas.»
- Existe al menos un reporte en Tab_REP: «No existen reportes financieros generados para exportar o imprimir.»
- Capacidad del cliente (generación de archivos, cola de impresión): «La estación de trabajo no cuenta con los componentes necesarios para exportar o imprimir.»

**Procedimiento:**
1. El actor accede a «Historial de Reportes Financieros»; se renderiza INT-0061.
2. Criterio en SEL-31 (código o rango de fechas) y BTN-13: consulta Tab_REP (código, período, área, fecha de generación) y muestra TBL-39.
3. Al seleccionar una fila, LBL-36 muestra el resumen del reporte.
4. BTN-70 (Exportar PDF) o BTN-71 (Imprimir): sin selección, reporte inexistente en Tab_REP o detalle incompleto en Tab_DRA → en LBL-02 MSG-142 «El reporte seleccionado no está disponible o su información está incompleta. Intente con otro reporte.»
5. Arma el detalle completo (ingresos, egresos, utilidad por área, gráfico, rendimiento por mecánico); con PDF genera el archivo y entrega la descarga; con Imprimir muestra la vista de impresión y la envía a la cola.
6. Transacción: actualiza en Tab_REP la fecha de última exportación con la fecha/hora actual; confirma.
7. Muestra en LBL-01 MSG-143 «La exportación/impresión del reporte se completó correctamente.»
8. Alternativo BTN-72: cierra la vista previa y retorna al historial sin archivo, sin impresión y sin UPDATE.

**Postcondición:** Montos y contenido de Tab_REP y Tab_DRA sin cambios; fecha de última exportación/impresión registrada en Tab_REP; PDF disponible o impresión encolada; sin copia persistente en db_siger; conexión activa.

**Notas:** La verificación de capacidades del cliente es una validación de robustez añadida a partir de la precondición narrativa. BTN-72 no ejecuta el UPDATE de trazabilidad. Tablas: Tab_REP (UPDATE de fecha de exportación/impresión), Tab_DRA (solo lectura).

**Nota de transcripción:** ESP-0062 es idéntica a ESP-0061 (mismo nombre, pseudocódigo y artefactos, incluido INT-0061); solo cambia el código de ilación.

## ESP-0063 — Eliminación de Reporte Financiero Generado por Error

- **Versión / fecha:** 01.00 · 14/07/26 · **Estado:** Pendiente / Concluido (sin resolver en la plantilla) · **Importancia:** Vital / Opcional (sin resolver en la plantilla)
- **Actores:** ACT-0001 · **Ilación:** ILA-0063 · **Artefactos:** INT-0063, SEL-32, TBL-41, BTN-76, LBL-39, INP-77, BTN-77, BTN-78, LBL-01, LBL-02, MSG-146, MSG-147, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «EliminacionReportesFinancieros»: «El actor no cuenta con los permisos de eliminación necesarios.»
- Conexión: «Sin conexión con la base de datos db_siger.» · Tablas Tab_REP, Tab_DRA, Tab_AUD: «Las tablas requeridas no están inicializadas u operativas.»
- Existe al menos un reporte en Tab_REP: «No existen reportes financieros registrados para eliminar.»

**Procedimiento:**
1. El actor accede a «Historial de Reportes Financieros»; se renderiza INT-0063.
2. Búsqueda reactiva a SEL-32 (código, período o área; sin botón explícito): consulta Tab_REP (código, período, área, fecha de generación) y muestra TBL-41.
3. BTN-76 sin fila seleccionada → LBL-02 «Debe seleccionar un reporte de la tabla antes de continuar.»; con fila, abre el modal LBL-39 «¿Está seguro de que desea eliminar el reporte seleccionado?»
4. El actor ingresa el motivo en INP-77.
5. BTN-77: motivo vacío o reporte inexistente en Tab_REP → en LBL-02 MSG-146 «Debe ingresar un motivo válido y el reporte debe existir en el sistema para poder eliminarlo.»
6. Transacción: elimina el detalle en Tab_DRA, luego el encabezado en Tab_REP, e inserta en Tab_AUD (reporte, usuario, fecha/hora, motivo); confirma.
7. Quita la fila de TBL-41, muestra en LBL-01 MSG-147 «El reporte financiero ha sido eliminado exitosamente del sistema. Esta acción no puede revertirse.», cierra el modal y retorna al historial.
8. Alternativo BTN-78: cierra el modal y retorna; TBL-41 intacta, sin operaciones sobre db_siger.

**Postcondición:** El reporte ya no existe en Tab_REP ni su detalle en Tab_DRA; Tab_AUD registra reporte, usuario, fecha/hora y motivo; TBL-41 actualizada; modal cerrado; módulo disponible; conexión activa.

**Notas:** DELETE de Tab_DRA y Tab_REP e INSERT en Tab_AUD en una sola transacción atómica; el orden detalle→encabezado se infirió por integridad referencial (la ilación no lo indica) y se recomienda confirmarlo contra el esquema real. Tablas: Tab_REP (DELETE), Tab_DRA (DELETE), Tab_AUD (INSERT).

## ESP-0064 — Visualización de Productos Más Vendidos por Período y Categoría

- **Versión / fecha:** 1.0.0 · 15/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0064 · **Artefactos:** INT-064, SEL-33, SEL-34, INP-78, INP-79, BTN-79, BTN-80, TBL-42, GRF-02, LBL-01, MSG-148, MSG-149, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «EstadisticasVentas»: «El actor no cuenta con los permisos necesarios.»
- Conexión: «Sin conexión con la base de datos db_siger.» · Tablas Tab_VTA, Tab_PRD, Tab_CAT: «Las tablas requeridas no están inicializadas u operativas.»
- Existen ventas en Tab_VTA: «No existen registros de venta almacenados en Tab_VTA.»

**Procedimiento:**
1. El actor accede a «Estadísticas de Ventas - Productos Más Vendidos»; se renderiza INT-064 y SEL-33 carga «Semanal» y «Mensual».
2. Si no se selecciona tipo de período: LBL-01 «Debe seleccionar un tipo de período.»; si se selecciona, se habilitan INP-78 e INP-79 con valor sugerido según el período.
3. Se leen fecha de inicio y fin; SEL-34 carga las categorías de Tab_CAT más «Todas las categorías».
4. BTN-79: valida el rango de fechas; si falla → MSG-148.
5. Consulta productos más vendidos en Tab_VTA por rango y categoría, agrupado por Tab_PRD y ordenado por cantidad vendida DESC; sin resultados → MSG-149.
6. Muestra TBL-42 y GRF-02 con los resultados; el actor puede repetir con otros filtros.
7. Alternativo BTN-80: restablece SEL-33, SEL-34, INP-78, INP-79 a valores por defecto y limpia TBL-42 y GRF-02.

**Postcondición:** Tab_VTA, Tab_PRD y Tab_CAT sin modificaciones (solo SELECT con agregación y ordenamiento). TBL-42 y GRF-02 actualizados y visibles hasta un nuevo filtro. La conexión vuelve al pool; sesión intacta.

**Notas:** Solo lectura: una única operación SELECT (SUM/GROUP BY sobre Tab_VTA) ordenada DESC por cantidad vendida, sin transacción de escritura. Filtro de categoría opcional; el rango sugerido depende del período elegido y es ajustable. BTN-80 no consulta la BD. Los textos de MSG-148/MSG-149 no se repiten en la ESP (están en la ILA).

## ESP-0065 — Visualización de Modelos de Motos con Mayor Salida por Período

- **Versión / fecha:** 1.0.0 · 15/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0065 · **Artefactos:** INT-065, SEL-35, SEL-36, INP-80, INP-81, BTN-81, BTN-82, TBL-43, GRF-03, LBL-02, MSG-150, MSG-151, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «EstadisticasVentas»: «El actor no cuenta con los permisos necesarios.»
- Conexión: «Sin conexión con la base de datos db_siger.» · Tablas Tab_VMO, Tab_MOT: «Las tablas requeridas no están inicializadas u operativas.»
- Existen ventas de motos en Tab_VMO: «No existen registros de venta de motos almacenados en Tab_VMO.»

**Procedimiento:**
1. El actor accede a «Estadísticas de Ventas - Modelos con Mayor Salida»; se renderiza INT-065 y SEL-35 carga «Semanal» y «Mensual».
2. Si no se selecciona tipo de período: LBL-02 «Debe seleccionar un tipo de período.»; si se selecciona, se habilitan INP-80 e INP-81 con valor sugerido.
3. Se leen las fechas; SEL-36 carga «Todos», «Motos», «Motocargueros».
4. BTN-81: valida el rango de fechas; si falla → MSG-150.
5. Consulta modelos con mayor salida en Tab_VMO por rango y tipo de vehículo, agrupado por Tab_MOT y ordenado por unidades vendidas DESC; sin resultados → MSG-151.
6. Muestra TBL-43 y GRF-03; el actor puede repetir con otros filtros.
7. Alternativo BTN-82: restablece SEL-35, SEL-36, INP-80, INP-81 y limpia TBL-43 y GRF-03.

**Postcondición:** Tab_VMO y Tab_MOT sin modificaciones (solo SELECT). TBL-43 y GRF-03 actualizados y visibles hasta un nuevo filtro. Conexión de vuelta al pool; sesión intacta.

**Notas:** Solo lectura: SELECT con SUM/GROUP BY sobre Tab_VMO ordenado DESC por unidades vendidas, sin escritura. El filtro de tipo de vehículo discrimina «Motos» / «Motocargueros» o «Todos». BTN-82 no consulta la BD.
