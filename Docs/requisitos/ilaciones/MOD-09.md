# Ilaciones — MOD-09 Financiero y Reportes

> Snapshot del Drive extraído el 2026-11-29. Fuente: carpeta «Elicitación de Requisitos». Se transcribe solo la última versión de cada documento. Ver [README](../README.md).

## ILA-0008 — Registrar tipos de transacción del negocio

- **Versión / fecha:** 02.00 · 27/06/26 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0003 · **Especificación:** ESP-DDDD (sin vincular; existe ESP-0008) · **Artefactos:** INT-008, CCI-01

**Precondición:** El actor inició sesión con perfil de recepcionista con permisos de escritura sobre Gestión de Tipos de Transacción. El tipo a registrar no existe en Tab_tipo_transaccion (db_siger); la duplicidad comprometería el catálogo. Tipos reconocidos actualmente: «Servicio de taller», «Venta de repuestos/accesorios» y «Venta de motos»; el sistema debe admitir nuevos tipos si el negocio incorpora nuevas líneas. db_siger activa y Tab_tipo_transaccion operativa, sin bloqueos para INSERT.

**Flujo principal:**
1. El actor accede al módulo Gestión de Tipos de Transacción desde el menú principal.
2. El sistema carga INT-008 y consulta (SELECT) Tab_tipo_transaccion.
3. Presenta los registros en TBL-08 (código, nombre, descripción, estado).
4. El actor hace clic en BTN-12 (Nuevo Tipo de Transacción).
5. El sistema habilita el formulario con INP-10 (Nombre), INP-11 (Descripción) y SEL-06 (Estado: Activo / Inactivo).
6. El actor ingresa nombre (INP-10), descripción (INP-11) y selecciona el estado (SEL-06).
7. Clic en BTN-01 (Guardar).
8. Valida INP-10 no vacío; si está vacío muestra MSG-17 resaltando el campo y suspende.
9. Valida que el nombre no exista en Tab_tipo_transaccion; si existe muestra MSG-18 y suspende.
10. Valida que SEL-06 tenga valor; si no, muestra MSG-19 y suspende.
11. Ejecuta INSERT en Tab_tipo_transaccion con INP-10, INP-11 y SEL-06.
12. Cierra el formulario y actualiza TBL-08 con el nuevo tipo.
13. Muestra MSG-20.

**Flujos alternativos:**
- BTN-02 (Cancelar) en cualquier momento: descarta INP-10, INP-11 y SEL-06, cierra el formulario sin INSERT y retorna a TBL-08 en INT-008.

**Reglas y mensajes:**
- MSG-17: «El campo Nombre del tipo de transacción es obligatorio. Por favor, complételo para continuar.»
- MSG-18: «El tipo de transacción ingresado ya se encuentra registrado en el sistema. Por favor, ingrese un nombre diferente.»
- MSG-19: «Debe seleccionar un estado para el tipo de transacción antes de continuar.»
- MSG-20: «El tipo de transacción ha sido registrado exitosamente.»

**Postcondición:** Nuevo tipo persistido en Tab_tipo_transaccion (nombre, descripción, estado), disponible de inmediato para clasificar operaciones y para consultas, actualizaciones o eliminaciones futuras. TBL-08 actualizado automáticamente. Ningún registro previo modificado ni eliminado. Conexión cerrada correctamente y liberada al pool.

**Datos y controles:** Tab_tipo_transaccion (INSERT). INT-008 Gestión de Tipos de Transacción (listado y formulario) · INP-10 Input Text Nombre (obligatorio; vacío y duplicado) · INP-11 Textarea Descripción · SEL-06 Select Estado Activo/Inactivo (obligatorio) · BTN-12 Nuevo Tipo de Transacción · BTN-01 Guardar (catálogo) · BTN-02 Cancelar (catálogo) · TBL-08 columnas Código, Nombre, Descripción, Estado · MSG-17..MSG-20.

## ILA-0009 — Consultar los tipos de transacción registrados

- **Versión / fecha:** 02.00 · 21/06/26 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0003 · **Especificación:** ESP-DDDD (sin vincular; existe ESP-0009) · **Artefactos:** INT-009, CCI-01

**Precondición:** El actor inició sesión con perfil de recepcionista con permisos de lectura sobre Gestión de Tipos de Transacción. db_siger activa y Tab_tipo_transaccion operativa, sin bloqueos para SELECT. Pueden existir o no registros; en ambos casos el sistema presenta el listado o notifica la ausencia con el mensaje correspondiente.

**Flujo principal:**
1. El actor accede al módulo Gestión de Tipos de Transacción desde el menú principal.
2. El sistema carga INT-009 (Consulta de Tipos de Transacción) y ejecuta un SELECT sobre Tab_tipo_transaccion.
3. Presenta los registros en TBL-09 (código, nombre, descripción resumida, estado).
4. Si la tabla está vacía, muestra MSG-21 en el área de TBL-09.
5. Actualiza LBL-06 con el total de registros.
6. Opcionalmente, el actor ingresa un nombre en INP-12 y/o selecciona un estado en SEL-07.
7. Clic en BTN-13 (Buscar); el sistema aplica los filtros al SELECT, actualiza TBL-09 y LBL-06.
8. Si la búsqueda no retorna resultados, muestra MSG-22 en el área de TBL-09.
9. El actor hace clic en BTN-14 (Ver Detalle) en una fila; el sistema recupera el registro completo por su identificador.
10. Despliega MOD-01 (Detalle del Tipo de Transacción) en solo lectura: código, nombre completo, descripción detallada, estado y fecha de creación.
11. El actor revisa y hace clic en BTN-15 (Cerrar); el sistema cierra MOD-01 y retorna a TBL-09 sin modificar datos.

**Flujos alternativos:**
- BTN-16 (Limpiar Filtro): limpia INP-12 y SEL-07, ejecuta de nuevo el SELECT general y actualiza TBL-09 y LBL-06 con el total.

**Reglas y mensajes:**
- MSG-21: «No se encontraron tipos de transacción registrados en el sistema. Puede iniciar el registro de un nuevo tipo desde el módulo correspondiente.»
- MSG-22: «No se encontraron tipos de transacción que coincidan con el criterio de búsqueda ingresado. Verifique el dato e intente nuevamente.»

**Postcondición:** El actor visualiza el listado completo o filtrado y el detalle en MOD-01 (solo lectura). Proceso estrictamente no destructivo: nada se crea, modifica ni elimina en db_siger. Conexión cerrada al finalizar cada lectura y liberada al pool.

**Datos y controles:** Tab_tipo_transaccion (SELECT). INT-009 Consulta de Tipos de Transacción · INP-12 Input Text Nombre (opcional, filtro) · SEL-07 Select Estado Activo/Inactivo (opcional, filtro) · BTN-13 Buscar · BTN-14 Ver Detalle (por fila) · BTN-15 Cerrar (en MOD-01) · BTN-16 Limpiar Filtro · TBL-09 columnas Código, Nombre, Descripción resumida, Estado, Acciones · LBL-06 total de registros · MOD-01 modal de detalle (solo lectura; código de control, no confundir con el módulo MOD-01) · MSG-21, MSG-22.

## ILA-0010 — Actualización de información de tipos de transacción

- **Versión / fecha:** 02.00 · 27/06/26 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0003 · **Especificación:** ESP-DDDD (sin vincular; existe ESP-0010) · **Artefactos:** INT-010, CCI-01

**Precondición:** El actor inició sesión con perfil de recepcionista con permisos de escritura sobre Gestión de Tipos de Transacción. db_siger activa y Tab_tipo_transaccion operativa, sin bloqueos para UPDATE. El tipo a actualizar existe previamente en Tab_tipo_transaccion. No se permite cambiar el nombre por uno que ya exista para un registro distinto.

**Flujo principal:**
1. El actor accede al módulo Gestión de Tipos de Transacción desde el menú principal.
2. El sistema carga INT-010 (Edición de Tipo de Transacción) y ejecuta un SELECT sobre Tab_tipo_transaccion.
3. Presenta los registros en TBL-15 (código, nombre, descripción, estado).
4. El actor localiza el tipo a modificar con SEL-10 (Selector del tipo a editar).
5. El sistema recupera el registro completo por su identificador.
6. Habilita el formulario precargando INP-10 (Nombre), INP-11 (Descripción) y SEL-06 (Estado: Activo / Inactivo).
7. El actor modifica, si lo requiere, nombre, descripción y/o estado.
8. Clic en BTN-01 (Guardar).
9. Valida INP-10 no vacío; si está vacío muestra MSG-17, resalta el campo y suspende.
10. Valida que el nombre no exista en otro registro distinto al editado; si existe muestra MSG-41 y suspende.
11. Valida que SEL-06 tenga valor; si no, muestra MSG-19 y suspende.
12. Ejecuta UPDATE en Tab_tipo_transaccion con INP-10, INP-11 y SEL-06.
13. Registra internamente fecha, hora y usuario responsable del cambio.
14. Cierra el formulario y actualiza TBL-15.
15. Muestra MSG-40.

**Flujos alternativos:**
- BTN-02 (Cancelar) en cualquier momento: descarta los cambios en INP-10, INP-11 y SEL-06, cierra el formulario sin UPDATE y retorna a TBL-15 en INT-010.

**Reglas y mensajes:**
- MSG-17: «El campo Nombre del tipo de transacción es obligatorio. Por favor, complételo para continuar.»
- MSG-41: «El nombre ingresado ya está registrado para otro tipo de transacción. Por favor, ingrese un nombre diferente.»
- MSG-19: «Debe seleccionar un estado para el tipo de transacción antes de continuar.»
- MSG-40: «La información del tipo de transacción ha sido actualizada exitosamente.»

**Postcondición:** Tipo actualizado de forma permanente en Tab_tipo_transaccion (nombre, descripción, estado) con trazabilidad (fecha, hora, usuario). TBL-15 actualizado automáticamente. Ningún otro registro creado ni eliminado. Conexión cerrada y liberada al pool.

**Datos y controles:** Tab_tipo_transaccion (UPDATE con trazabilidad de fecha, hora y usuario). INT-010 Edición de Tipo de Transacción · SEL-10 Select/Buscador del tipo a editar (nuevo) · INP-10 Nombre (obligatorio; vacío y duplicado para registro distinto) · INP-11 Descripción · SEL-06 Estado Activo/Inactivo (obligatorio) · BTN-01 Guardar · BTN-02 Cancelar · TBL-15 columnas Código, Nombre, Descripción, Estado (nuevo) · MSG-17, MSG-19 (catálogo) · MSG-40, MSG-41 (nuevos).

## ILA-0011 — Eliminar tipos de transacción

- **Versión / fecha:** 02.00 · 27/06/26 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0003 · **Especificación:** ESP-DDDD (sin vincular; existe ESP-0011) · **Artefactos:** INT-011, CCI-01

**Precondición:** El actor inició sesión con perfil de recepcionista con permisos de escritura sobre Gestión de Tipos de Transacción. db_siger activa y Tab_tipo_transaccion operativa, sin bloqueos para DELETE. Existen registros en Tab_tipo_transaccion (si no, TBL-16 queda vacío). Solo se eliminan tipos no referenciados activamente en operaciones comerciales; si está en uso, se bloquea para preservar la integridad referencial.

**Flujo principal:**
1. El actor accede al módulo Gestión de Tipos de Transacción desde el menú principal.
2. El sistema carga INT-011 (Eliminación de Tipo de Transacción) y ejecuta un SELECT sobre Tab_tipo_transaccion.
3. Presenta los registros en TBL-16 (código, nombre, descripción, estado, acción).
4. Si la tabla está vacía, muestra MSG-21 en el área de TBL-16 y el flujo se detiene.
5. Opcionalmente, el actor ingresa un nombre en INP-12 y pulsa BTN-13 (Buscar); el sistema filtra y actualiza TBL-16.
6. Si la búsqueda no retorna resultados, muestra MSG-22.
7. El actor hace clic en BTN-17 (Seleccionar) en la fila; el sistema recupera el registro completo por su identificador.
8. Presenta los datos en LBL-08 (panel solo lectura: código, nombre, descripción, estado, fecha de creación).
9. Muestra MSG-42 advirtiendo que la eliminación es irreversible y permanente.
10. El actor selecciona el motivo en SEL-11 (obligatorio) e, opcionalmente, observaciones en INP-29.
11. Clic en BTN-18 (Confirmar Eliminación).
12. Verifica que SEL-11 tenga valor; si no, muestra MSG-32 y suspende.
13. Verifica que el tipo no esté referenciado en operaciones comerciales activas; si está en uso, no ejecuta DELETE, muestra MSG-44 e interrumpe el flujo.
14. Si la verificación es exitosa, ejecuta DELETE en Tab_tipo_transaccion.
15. Registra en el log de auditoría fecha, hora, motivo y usuario responsable.
16. Actualiza TBL-16 quitando el registro.
17. Muestra MSG-43.

**Flujos alternativos:**
- BTN-02 (Cancelar) en cualquier momento de la selección o confirmación: descarta la selección y los datos de SEL-11 e INP-29, no ejecuta DELETE y retorna a TBL-16 en INT-011.

**Reglas y mensajes:**
- MSG-21: «No se encontraron tipos de transacción registrados en el sistema. Puede iniciar el registro de un nuevo tipo desde el módulo correspondiente.»
- MSG-22: «No se encontraron tipos de transacción que coincidan con el criterio de búsqueda ingresado. Verifique el dato e intente nuevamente.»
- MSG-42: advertencia de irreversibilidad (texto no literal en la ILA).
- MSG-32: «Debe seleccionar el motivo de eliminación antes de continuar.»
- MSG-44: «El tipo de transacción no puede ser eliminado porque se encuentra asociado a operaciones comerciales activas en el sistema.»
- MSG-43: «El tipo de transacción ha sido eliminado exitosamente del sistema.»

**Postcondición:** Tipo eliminado de forma permanente de Tab_tipo_transaccion (irrecuperable desde la interfaz). Log de auditoría con fecha, hora, motivo y usuario. TBL-16 actualizado. Ningún otro registro modificado; integridad referencial preservada. Conexión cerrada y liberada al pool.

**Datos y controles:** Tab_tipo_transaccion (DELETE con registro en log de auditoría). INT-011 Eliminación de Tipo de Transacción · INP-12 Nombre (opcional, filtro; catálogo) · INP-29 Textarea Observaciones (opcional; nuevo) · SEL-11 Select Motivo de eliminación (obligatorio; nuevo) · BTN-13 Buscar (catálogo) · BTN-17 Seleccionar (nuevo) · BTN-18 Confirmar Eliminación (nuevo) · BTN-02 Cancelar (catálogo) · TBL-16 columnas Código, Nombre, Descripción, Estado, Acciones (nuevo) · LBL-08 panel de datos del tipo seleccionado (nuevo) · MSG-21, MSG-22, MSG-32 (catálogo) · MSG-42, MSG-43, MSG-44 (nuevos).

## ILA-0039 — Registro de Gasto Operativo

- **Versión / fecha:** 01.00 · 23/06/26 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0010 · **Especificación:** ESP-DDDD (sin asignar; existe ESP-0039) · **Artefactos:** INT-039, CCI-01

**Precondición:** El actor inició sesión con credenciales válidas y un perfil con permisos de escritura sobre el módulo de gastos operativos; cada gasto queda vinculado de forma trazable al usuario que lo generó. db_siger activa para completar la inserción. Tab_gasto_operativo disponible y estructurada (de ella dependen los cálculos de utilidad del período). Catálogo de categorías de gasto (alquiler, insumos, servicios básicos) definido y accesible para SEL-12. El sistema permite registrar un gasto sin exigir comprobante de pago (egresos menores como waipes, brochas o lubricantes no suelen tener factura; exigirlo distorsionaría el cálculo de utilidad).

**Flujo principal:**
1. El actor accede a INT-010 (Gestión de Gastos Operativos) desde el menú principal.
2. El sistema muestra el formulario con INP-26 (Concepto), INP-27 (Monto), INP-28 (Fecha) y SEL-12 (Categoría), y carga en SEL-12 el catálogo de categorías desde db_siger.
3. El actor ingresa concepto, monto y fecha y selecciona la categoría.
4. Presiona BTN-01 (Guardar).
5. El sistema valida que Concepto, Monto, Fecha y Categoría no estén vacíos; si alguno lo está, muestra MSG-35 resaltando el campo y se detiene.
6. Valida que el monto sea numérico positivo mayor a cero; si no, MSG-36.
7. Valida formato de fecha y que no sea posterior a la fecha actual; si no, MSG-37.
8. Confirma que la ausencia de comprobante no impide continuar.
9. Inserta concepto, monto, fecha y categoría en Tab_gasto_operativo.
10. Actualiza TBL-32 con el nuevo registro y muestra LBL-01.

**Flujos alternativos:**
- BTN-02 (Cancelar): descarta los datos del formulario y retorna a la vista principal de INT-010 sin insertar.

**Reglas y mensajes:**
- El comprobante de pago no es obligatorio.
- MSG-35: «El campo [nombre del campo] es obligatorio. Por favor, complételo para continuar.»
- MSG-36: «El monto ingresado no es válido. Debe ser un valor numérico mayor a cero.»
- MSG-37: «La fecha ingresada no es válida. Verifique el formato o que no corresponda a una fecha futura.»
- LBL-01: «El gasto operativo ha sido registrado exitosamente.»

**Postcondición:** El gasto queda persistido en Tab_gasto_operativo (concepto, monto, fecha, categoría), trazable y disponible para consulta, actualización o eliminación. TBL-32 de INT-039 refleja el nuevo registro de inmediato. Monto y fecha válidos garantizan los cálculos posteriores de utilidad del período (el documento cita ILA-0005). Conexión con db_siger abierta.

**Datos y controles:** Tab_gasto_operativo (INSERT). INT-039 Pantalla de Gestión de Gastos Operativos (el flujo menciona INT-010) · INP-26 Concepto · INP-27 Monto · INP-28 Fecha (el Comentario rotula los tres como INP-26) · SEL-12 Categoría · BTN-01 Guardar · BTN-02 Cancelar · TBL-32 Historial de gastos (Concepto, Monto, Fecha, Categoría, Acciones) · MSG-35/36/37 errores · LBL-01 confirmación.

## ILA-0040 — Consulta de Gastos Operativos

- **Versión / fecha:** 01.00 · 28/06/26 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0010 · **Especificación:** ESP-DDDD (sin asignar; existe ESP-0040) · **Artefactos:** INT-040, CCI-01

**Precondición:** El actor inició sesión con credenciales válidas y permisos de lectura sobre el módulo de gastos operativos (información financiera solo visible para personal autorizado). db_siger activa. Tab_gasto_operativo disponible como fuente única del listado y de los filtros de categoría y período. Catálogo de categorías disponible para SEL-13. Puede haber o no registros; si no hay coincidencias, el sistema lo informa explícitamente en lugar de mostrar una tabla vacía sin explicación.

**Flujo principal:**
1. El actor accede a INT-010 (Gestión de Gastos Operativos).
2. El sistema recupera de Tab_gasto_operativo el listado completo y lo muestra por defecto en TBL-32.
3. Muestra SEL-13 (filtro de categoría) y SEL-14 (filtro de período).
4. El actor selecciona opcionalmente una categoría en SEL-13 y/o un rango de fechas en SEL-14.
5. Presiona BTN-13 (Buscar).
6. Si se seleccionó un período, valida que la fecha inicial no sea posterior a la final; si lo es, MSG-113 y se detiene.
7. Construye y ejecuta el SELECT sobre Tab_gasto_operativo con los criterios.
8. Sin coincidencias: MSG-114 y TBL-32 vacía.
9. Con coincidencias: actualiza TBL-32 con Concepto, Monto, Fecha, Categoría y Acciones.

**Flujos alternativos:**
- BTN-16 (Limpiar filtros): descarta los criterios de SEL-13 y SEL-14 y restaura en TBL-32 el listado completo sin filtros.

**Reglas y mensajes:**
- MSG-113: «El periodo seleccionado no es válido. La fecha inicial no puede ser posterior a la fecha final.»
- MSG-114: «No se encontraron gastos registrados para los criterios seleccionados.»

**Postcondición:** TBL-32 (INT-010) refleja exactamente los gastos que cumplen los criterios, fiel al estado de db_siger. Los filtros de SEL-13 y SEL-14 permanecen visibles para ajustes posteriores. Operación exclusivamente de lectura, sin modificar Tab_gasto_operativo. Conexión con db_siger abierta.

**Datos y controles:** tab_gasto_operativo (SELECT). INT-040 Pantalla de Gestión de Gastos Operativos (el flujo menciona INT-010) · SEL-13 Filtro de categoría · SEL-14 Rango de período (fecha inicial / final) · BTN-13 Buscar · BTN-16 Limpiar filtros · TBL-32 Historial de gastos · MSG-113 período inválido · MSG-114 sin resultados.

## ILA-0041 — Actualización de Gastos Operativos

- **Versión / fecha:** 01.00 · 28/06/26 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0010 · **Especificación:** ESP-DDDD (sin asignar; existe ESP-0041) · **Artefactos:** INT-041, CCI-01

**Precondición:** El actor inició sesión con credenciales válidas y un perfil con permisos de edición sobre el módulo de gastos operativos. db_siger activa para ejecutar la actualización sin dejar el registro inconsistente. Tab_gasto_operativo disponible. El registro a modificar existe y se identifica por su clave primaria; si no existe o fue eliminado por otro proceso, la actualización no puede aplicarse.

**Flujo principal:**
1. El actor accede a INT-010 y visualiza el listado de gastos en TBL-32.
2. Presiona BTN-03 (Editar) en la fila del gasto.
3. El sistema recupera de Tab_gasto_operativo concepto, monto, fecha y categoría.
4. Muestra MOD-18 (modal de edición) precargando INP-26, INP-27, INP-28 y SEL-12.
5. El actor modifica el concepto y/o el monto.
6. Presiona BTN-01 (Guardar) en MOD-18.
7. Valida que Concepto, Monto, Fecha y Categoría no estén vacíos; si alguno lo está, MSG-01.
8. Valida que el monto sea numérico positivo mayor a cero; si no, MSG-02.
9. Valida que el registro aún exista; si no, MSG-03 y cierra MOD-18 sin actualizar.
10. Ejecuta UPDATE sobre Tab_gasto_operativo (concepto, monto, fecha y/o categoría).
11. Actualiza TBL-32 y muestra MSG-04.

**Flujos alternativos:**
- BTN-02 (Cancelar) en MOD-18: cierra el modal sin persistir cambios, conservando los valores originales.

**Reglas y mensajes:**
- MSG-01: «El campo [nombre del campo] es obligatorio. Por favor, complételo para continuar.» (el documento lo indica como reutilizado de ILA-0001)
- MSG-02: «El monto ingresado no es válido. Debe ser un valor numérico mayor a cero.» (reutilizado de ILA-0001)
- MSG-03: «El registro que intenta actualizar ya no existe. Puede haber sido eliminado previamente.»
- MSG-04: «El gasto operativo ha sido actualizado exitosamente.»
- Nota: el Comentario numera estos mensajes como MSG-35, MSG-36, «MSG-:115» (registro inexistente) y MSG-116 (actualización exitosa).

**Postcondición:** El registro queda persistido con los valores corregidos de concepto y/o monto, sustituyendo los erróneos. TBL-32 de INT-010 refleja los nuevos valores de inmediato. Las validaciones previas evitan que el cálculo de utilidad del período (el documento cita ILA-0005) use datos corruptos o incompletos. Conexión con db_siger abierta.

**Datos y controles:** Tab_gasto_operativo (UPDATE). INT-041 Pantalla de Gestión de Gastos Operativos (reutilizada; el flujo menciona INT-010) · MOD-18 Modal de edición precargado · INP-26, INP-27, INP-28, SEL-12 reutilizados (el documento dice «de ILA-0001») · BTN-01 Guardar · BTN-02 Cancelar · BTN-03 Editar · TBL-32 Historial de gastos · MSG-35 campo vacío · MSG-36 monto inválido · MSG-115 registro inexistente · MSG-116 actualización exitosa.

## ILA-0042 — Eliminación de Gastos Operativos

- **Versión / fecha:** 01.00 · 28/06/26 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0010 · **Especificación:** ESP-DDDD (sin asignar; existe ESP-0042) · **Artefactos:** INT-042, CCI-01

**Precondición:** El actor inició sesión con credenciales válidas y un perfil con permisos de eliminación sobre el módulo de gastos operativos (operación irreversible). db_siger activa para ejecutar la eliminación y cerrarla formalmente sin transacciones pendientes. Tab_gasto_operativo disponible. El registro existe; si ya no existe al confirmar, el sistema lo informa en lugar de generar un error silencioso.

**Flujo principal:**
1. El actor visualiza el listado de gastos en TBL-32.
2. Presiona BTN-04 (Eliminar) en la fila del gasto.
3. El sistema muestra MOD-19 (modal de confirmación) con MSG-117.
4. El actor presiona BTN-07 (Confirmar) en MOD-19.
5. El sistema valida que el registro aún exista; si no, muestra MSG-118 y actualiza TBL-32 sin más operaciones.
6. Ejecuta DELETE sobre Tab_gasto_operativo.
7. Actualiza TBL-32 removiendo el registro y muestra MSG-119.
8. Cierra la conexión con db_siger.

**Flujos alternativos:**
- BTN-02 (Cancelar) en MOD-19: cierra el modal sin eliminar, conservando el registro.

**Reglas y mensajes:**
- MSG-117: «¿Está seguro de eliminar este gasto operativo? Esta acción no se puede deshacer.»
- MSG-118: «El registro ya no existe o fue eliminado previamente.»
- MSG-119: «El gasto operativo ha sido eliminado exitosamente.»

**Postcondición:** El registro deja de existir de forma permanente en Tab_gasto_operativo, sin recuperación mediante el sistema (por eso se exige confirmación). TBL-32 de INT-010 refleja su ausencia de inmediato. La validación de existencia evita inconsistencias ante eliminación concurrente. La conexión con db_siger se cierra tras la transacción terminal.

**Datos y controles:** Tab_gasto_operativo (DELETE). INT-042 (el texto menciona INT-010) · MOD-19 Confirmación de eliminación · BTN-04 Eliminar · BTN-20 Confirmar en MOD-19 (el flujo dice BTN-07) · BTN-02 Cancelar · TBL-32 Historial de gastos (reutilizada) · MSG-117 confirmación previa · MSG-118 registro inexistente · MSG-119 eliminación exitosa.

## ILA-0043 — Calcular utilidad del período

- **Versión / fecha:** 01.00 · 28/06/26 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0010 · **Especificación:** ESP-DDDD (sin asignar) · **Artefactos:** INT-043, CCI-01

**Precondición:** El actor inició sesión con un perfil con permisos de lectura sobre los módulos de ingresos y gastos operativos (información financiera sensible). db_siger activa; tablas Tab_gasto_operativo y Tab_ingreso disponibles. Debe existir al menos un registro de ingreso o gasto en el período; si no hay ninguno, el sistema debe advertirlo explícitamente en lugar de mostrar una utilidad de cero sin contexto.

**Flujo principal:**
1. El actor accede a la sección Resumen/Utilidad dentro de INT-010.
2. El sistema muestra SEL-03 (selector de período).
3. El actor selecciona el período en SEL-03.
4. El actor presiona BTN-08 (Calcular Utilidad).
5. El sistema valida que la fecha inicial no sea posterior a la final; si no es válido muestra MSG-113.
6. Recupera de Tab_ingreso el total de ingresos del período.
7. Recupera de Tab_gasto_operativo el total de gastos del período.
8. Si ambos totales son nulos por ausencia de registros, muestra MSG-120 y detiene el cálculo.
9. Calcula Utilidad = Total Ingresos − Total Gastos.
10. Actualiza LBL-30 (Total Ingresos), LBL-31 (Total Gastos) y LBL-29 (Utilidad del Período).
11. Muestra MSG-121.

**Flujos alternativos:**
- Utilidad negativa: el sistema resalta LBL-29 con un estilo visual distintivo que indica pérdida del período, sin interrumpir el proceso ni impedir consultar otros períodos.

**Reglas y mensajes:**
- MSG-113: «El periodo seleccionado no es válido. La fecha inicial no puede ser posterior a la fecha final.»
- MSG-120: «No existen registros de ingresos ni de gastos para el periodo seleccionado.»
- MSG-121: «El cálculo de la utilidad del periodo se ha generado exitosamente.»

**Postcondición:** LBL-29, LBL-30 y LBL-31 de INT-010 reflejan los montos del período, alineados con Tab_ingreso y Tab_gasto_operativo. Operación exclusivamente de lectura y agregación (sin INSERT/UPDATE/DELETE). La validación previa garantiza que LBL-29 tenga significado financiero real. La conexión con db_siger permanece abierta.

**Datos y controles:** Tab_gasto_operativo (SELECT), Tab_ingreso (SELECT). INT-043 Pantalla de Gestión de Gastos Operativos, sección Resumen/Utilidad · SEL-14 Selector de período · BTN-08 Calcular Utilidad · LBL-29 Utilidad del Período · LBL-30 Total de Ingresos · LBL-31 Total de Gastos · MSG-113 Rango de período inválido · MSG-120 Sin registros · MSG-121 Cálculo exitoso.
- Nota: el procedimiento cita INT-010 y SEL-03, mientras el Comentario y los artefactos citan INT-043 y SEL-14.

## ILA-0056 — Registro de Ingreso por Área de Negocio

- **Versión / fecha:** 01.00 · 01/07/2026 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0014 · **Especificación:** ESP-DDDD (corresponde a ESP-0056) · **Artefactos:** INT-056, CCI-01

**Precondición:** El actor inició sesión con un perfil autorizado con permisos de escritura sobre el módulo de gestión de ingresos. Existe en Tab_ARN (Área de Negocio, db_siger) el catálogo de áreas: Servicio de Taller, Venta de Repuestos/Accesorios y Venta de Motos. Si el área es «Servicio de Taller», existe al menos un mecánico activo en Tab_MEC. Conexión activa con db_siger para la inserción atómica en Tab_ING.

**Flujo principal:**
1. El actor accede al módulo «Registro de Ingresos» desde el panel de gestión financiera.
2. El sistema carga INT-0014A (encabezado, código de la ilación, banner informativo, selector de área, campos de registro y tabla de ingresos recientes).
3. Presenta SEL-20 (Seleccionar Área de Negocio): Servicio de Taller, Venta de Repuestos/Accesorios, Venta de Motos.
4. El actor selecciona el área; si es «Servicio de Taller», el sistema habilita SEL-21 (Seleccionar Mecánico) con solo mecánicos activos de Tab_MEC.
5. El actor ingresa el monto en INP-62 y el concepto en INP-63.
6. INP-64 (Fecha de Registro) muestra por defecto la fecha actual, modificable para un registro retroactivo justificado.
7. El actor presiona BTN-61 (Registrar Ingreso).
8. Valida: área seleccionada, monto numérico mayor a cero, concepto no vacío y, si es «Servicio de Taller», mecánico seleccionado.
9. Si falla alguna, muestra LBL-20 (Mensaje de Error de Registro) con el motivo y no continúa.
10. Si son correctas, INSERT en Tab_ING vinculando el área y, si corresponde, el mecánico.
11. Actualiza TBL-28 (Ingresos Recientes) con fecha, área, monto y concepto.
12. Muestra MSG-133.
13. Limpia el formulario y retorna a la vista principal del módulo.

**Flujos alternativos:**
- BTN-02 (Cancelar): cancela sin INSERT en db_siger y retorna a la vista principal de Gestión de Ingresos.

**Reglas y mensajes:**
- MSG-133: «El ingreso ha sido registrado exitosamente en el sistema.»

**Postcondición:** Ingreso registrado en Tab_ING con su área (Tab_ARN) y, si es de servicio, vinculado al mecánico (Tab_MEC), con trazabilidad del origen. TBL-28 en INT-0014A se actualiza de inmediato; el formulario se limpia y queda disponible para otro registro. La transacción atómica sobre Tab_ING se cierra garantizando integridad referencial. La conexión retorna al pool y la sesión del actor sigue intacta.

**Datos y controles:** Tab_ING (INSERT); Tab_ARN, Tab_MEC (solo lectura/validación). INT-056 Pantalla de Registro de Ingresos (el procedimiento la llama INT-0014A) · SEL-20 Área de Negocio · SEL-21 Mecánico responsable · INP-62 Monto · INP-63 Concepto · INP-64 Fecha de Registro · BTN-61 Registrar Ingreso · BTN-02 Cancelar · TBL-28 Ingresos recientes · LBL-20 Error de validación · MSG-133 Confirmación.

## ILA-0057 — Eliminar Ingreso Registrado (con Auditoría)

- **Versión / fecha:** 01.00 · 23/06/2026 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0014 · **Especificación:** ESP-DDDD · **Artefactos:** INT-057, CCI-01

**Precondición:** El actor inició sesión con un perfil autorizado con permisos de eliminación sobre el módulo de gestión de ingresos. Existe un ingreso registrado en Tab_ING (db_siger), identificable de forma única, que aún no ha sido incluido en un reporte financiero cerrado o conciliado. Existe la tabla Tab_AUD (Auditoría) configurada para almacenar usuario, fecha y hora, motivo e identificador del ingreso eliminado. Conexión activa con db_siger para ejecutar de forma atómica el DELETE en Tab_ING y el INSERT en Tab_AUD.

**Flujo principal:**
1. El actor accede al módulo «Gestión de Ingresos» desde el panel de gestión financiera.
2. El sistema carga INT-0014D con encabezado, código de la ilación, banner informativo, buscador de ingresos y tabla de registros.
3. El actor usa INP-69 (Buscar Ingreso por Código, Fecha o Área) para localizar el ingreso.
4. El sistema muestra en TBL-31 (Tabla de Ingresos Registrados) los registros coincidentes: código, fecha, área, monto y concepto.
5. El actor selecciona el ingreso en TBL-31 y presiona BTN-66 (Eliminar Ingreso).
6. El sistema abre MOD-17 (Modal de Confirmación de Eliminación de Ingreso) con LBL-26: "¿Está seguro de que desea eliminar el ingreso seleccionado? Esta acción es permanente e irreversible."
7. El actor ingresa el motivo en INP-70 (Motivo de Eliminación de Ingreso).
8. El actor presiona BTN-67 (Confirmar Eliminación de Ingreso).
9. El sistema valida que el motivo no esté vacío y que el ingreso aún exista en Tab_ING; si falla, muestra LBL-27 (Mensaje de Error de Eliminación) con el motivo y no permite continuar.
10. Si es correcto, ejecuta DELETE en Tab_ING y, en la misma transacción, INSERT en Tab_AUD (usuario, fecha y hora, motivo, identificador del ingreso).
11. Actualiza TBL-31 removiendo el registro.
12. Muestra MSG-134.
13. Cierra MOD-17 automáticamente y retorna a la vista principal del módulo.

**Flujos alternativos:**
- BTN-15 (Cerrar) o BTN-02 (Cancelar) en MOD-17 antes de BTN-67: cierra el modal sin DELETE ni INSERT y retorna a TBL-31 con el listado intacto.

**Reglas y mensajes:**
- LBL-26: "¿Está seguro de que desea eliminar el ingreso seleccionado? Esta acción es permanente e irreversible."
- MSG-134: "El ingreso ha sido eliminado exitosamente del sistema. Esta acción no puede revertirse."
- LBL-27: mensaje de error de validación (motivo vacío o ingreso inexistente).

**Postcondición:** El ingreso queda eliminado permanentemente de Tab_ING y deja de formar parte de totales y desgloses. Queda en Tab_AUD un registro de auditoría con identificador del ingreso, usuario, fecha y hora, y motivo. TBL-31 en INT-0014D se actualiza, MOD-17 se cierra y el sistema queda consistente. La transacción atómica sobre Tab_ING y Tab_AUD se cierra garantizando la integridad referencial; la conexión vuelve al pool y la sesión sigue intacta.

**Datos y controles:** Tab_ING (DELETE), Tab_AUD (INSERT). INT-057 Pantalla de Gestión de Ingresos (Eliminación) · INP-69 Buscador de Ingresos por Código, Fecha o Área · INP-70 Motivo de Eliminación de Ingreso · BTN-66 Eliminar Ingreso · BTN-67 Confirmar Eliminación · BTN-15 Cerrar · BTN-02 Cancelar · TBL-31 Ingresos registrados · MOD-17 Modal de confirmación · LBL-26 Advertencia · LBL-27 Error de validación · MSG-134 Ingreso eliminado. (El procedimiento nombra la interfaz INT-0014D; los artefactos, INT-057.)

## ILA-0058 — Desglose de Ingresos del Área de Servicio por Mecánico

- **Versión / fecha:** 01.00 · 01/07/2026 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0014 · **Especificación:** ESP-DDDD · **Artefactos:** INT-058, CCI-01

**Precondición:** El actor inició sesión con un perfil autorizado con permisos de lectura sobre el módulo de desglose de ingresos por mecánico. Existe al menos un mecánico registrado en Tab_MEC (db_siger) con ingresos asociados en Tab_ING del área «Servicio de Taller» dentro del rango a consultar. Los ingresos del área de servicio en Tab_ING deben contar obligatoriamente con el identificador del mecánico asignado. Conexión activa con db_siger.

**Flujo principal:**
1. El actor accede al módulo «Desglose de Ingresos por Mecánico» desde el panel de gestión financiera, en la sección del área de servicio.
2. El sistema carga INT-0014C con encabezado, código de la ilación, banner informativo, selector de período, selector de mecánico y tabla de resultados.
3. El sistema presenta SEL-24 (Seleccionar Tipo de Período - Desglose) con «Semanal» y «Mensual», habilitando INP-67 (Fecha de Inicio) e INP-68 (Fecha de Fin) con valores sugeridos según la opción.
4. El actor selecciona o ajusta el rango de fechas.
5. El sistema presenta SEL-25 (Seleccionar Mecánico): «Todos los mecánicos» o un mecánico de Tab_MEC.
6. El actor presiona BTN-64 (Generar Desglose).
7. El sistema valida que ambas fechas estén completas y que la de inicio sea anterior o igual a la de fin; si falla, muestra LBL-24 (Mensaje de Error de Desglose) y no permite continuar.
8. Si es correcta, ejecuta SELECT sobre Tab_ING filtrando el área «Servicio de Taller» en el período, agrupando por el identificador de mecánico de Tab_MEC.
9. Muestra TBL-30 (Tabla de Ingresos por Mecánico) con cada mecánico, la cantidad de servicios atendidos y el monto total del período.
10. Muestra LBL-25 (Total del Área de Servicio) con la suma consolidada.
11. El actor puede modificar los filtros y presionar BTN-64 de nuevo cuantas veces quiera.

**Flujos alternativos:**
- BTN-65 (Limpiar Filtros - Desglose): restablece selectores y fechas a sus valores por defecto y limpia TBL-30 y LBL-25, sin ejecutar consulta.

**Reglas y mensajes:**
- LBL-24: mensaje de error de validación del rango de fechas. No requiere MSG adicional (consulta de solo lectura sin confirmación transaccional).

**Postcondición:** Ninguna modificación en Tab_ING, Tab_MEC ni otra tabla (solo SELECT). TBL-30 y LBL-25 en INT-0014C quedan con los resultados del mecánico y período filtrados hasta que el actor cambie los criterios o salga. La conexión vuelve al pool y la sesión sigue intacta.

**Datos y controles:** Tab_ING (SELECT con agregación/agrupación por mecánico), Tab_MEC (solo lectura). INT-058 Pantalla de Desglose de Ingresos por Mecánico · SEL-24 Tipo de Período (Desglose) · SEL-25 Mecánico · INP-67 Fecha de Inicio · INP-68 Fecha de Fin · BTN-64 Generar Desglose · BTN-65 Limpiar filtros y resultados · TBL-30 Ingresos por mecánico · LBL-24 Error de validación · LBL-25 Total del Área de Servicio. (El procedimiento nombra INT-0014C; los artefactos, INT-058.)

## ILA-0059 — Consulta de Total de Ingresos por Área y Período

- **Versión / fecha:** 01.00 · 01/07/2026 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0014 · **Especificación:** ESP-DDDD · **Artefactos:** INT-059, CCI-01

**Precondición:** El actor inició sesión con un perfil autorizado con permisos de lectura sobre el módulo de consulta de ingresos. Existe al menos un registro en Tab_ING (db_siger) dentro del rango a consultar. El catálogo de áreas de negocio está configurado en Tab_ARN para agrupar los ingresos por área. Conexión activa con db_siger.

**Flujo principal:**
1. El actor accede al módulo «Consulta de Ingresos por Área» desde el panel de gestión financiera.
2. El sistema carga INT-0014B con encabezado, código de la ilación, banner informativo, selector de tipo de período, selector de área y tabla de resultados.
3. El sistema presenta SEL-22 (Seleccionar Tipo de Período) con «Semanal» y «Mensual»; el actor elige uno.
4. El sistema habilita INP-65 (Fecha de Inicio) e INP-66 (Fecha de Fin), sugiriendo la semana o mes actual; el actor puede ajustar el rango.
5. El sistema presenta SEL-23 (Seleccionar Área de Negocio): «Todas las áreas» o un área específica (Servicio de Taller, Venta de Repuestos/Accesorios, Venta de Motos).
6. El actor presiona BTN-62 (Consultar).
7. El sistema valida que ambas fechas estén completas y que la de inicio sea anterior o igual a la de fin; si falla, muestra LBL-22 (Mensaje de Error de Consulta) y no permite continuar.
8. Si es correcta, ejecuta SELECT sobre Tab_ING agrupando los montos por área en el rango.
9. Muestra TBL-29 (Tabla de Ingresos por Área) con el monto total acumulado de cada área.
10. Muestra LBL-23 (Total General de Ingresos) con la suma consolidada.
11. El actor puede modificar los filtros y presionar BTN-62 de nuevo cuantas veces quiera.

**Flujos alternativos:**
- BTN-63 (Limpiar Filtros): restablece selectores y fechas a sus valores por defecto y limpia TBL-29 y LBL-23, sin ejecutar consulta.

**Reglas y mensajes:**
- LBL-22: mensaje de error de validación del rango de fechas.

**Postcondición:** Ninguna modificación en Tab_ING ni otra tabla (solo SELECT). TBL-29 y LBL-23 en INT-0014B quedan con los resultados del área y período filtrados hasta que el actor cambie los criterios o salga. La conexión vuelve al pool y la sesión sigue intacta.

**Datos y controles:** Tab_ING (SELECT con agregación/agrupación), Tab_ARN (solo lectura). INT-059 Pantalla de Consulta de Ingresos por Área · SEL-22 Tipo de Período (Consulta) · SEL-23 Área de Negocio (Consulta) · INP-65 Fecha de Inicio · INP-66 Fecha de Fin · BTN-62 Consultar · BTN-63 Limpiar filtros y resultados · TBL-29 Ingresos por área · LBL-22 Error de validación · LBL-23 Total General de Ingresos. (El procedimiento nombra INT-0014B; los artefactos, INT-059.)

## ILA-0060 — Generación y Visualización de Reporte Financiero por Período

- **Versión / fecha:** 01.00 · 23/06/2026 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0015 · **Especificación:** ESP-DDDD · **Artefactos:** INT-0060, CCI-01

**Precondición:** El actor inició sesión con un perfil autorizado con permisos de escritura sobre el módulo financiero para generar reportes. Existe al menos un registro en Tab_ING y, de corresponder, en Tab_EGR (db_siger) dentro del rango a reportar. El catálogo de áreas de negocio está configurado en Tab_ARN. Conexión activa con db_siger para el cálculo, la agregación y la inserción del reporte.

**Flujo principal:**
1. El actor accede al módulo «Generación de Reportes Financieros» desde el panel de gestión financiera.
2. El sistema carga INT-0005 con encabezado, código de la ilación, banner informativo, selector de período, selector de área y panel de visualización LBL-34.
3. El sistema presenta SEL-29 (Seleccionar Tipo de Período) con «Semanal» y «Mensual».
4. El actor elige el tipo; el sistema habilita INP-75 (Fecha de Inicio) e INP-76 (Fecha de Fin) con un rango sugerido; el actor puede ajustarlo.
5. El sistema presenta SEL-30 (Seleccionar Área de Negocio): «Todas las áreas» o un área específica.
6. El actor presiona BTN-68 (Generar Reporte).
7. El sistema valida que la fecha de inicio sea anterior o igual a la de fin y que el rango no esté vacío; si falla, muestra MSG-140 y no permite continuar.
8. Si es correcto, calcula por área el total de ingresos (Tab_ING), el total de egresos (Tab_EGR) y la utilidad (ingresos menos egresos) del período.
9. Ejecuta INSERT del encabezado en Tab_REP y del detalle por área en Tab_DRA, asignando un código único de reporte.
10. Muestra TBL-37 (Tabla Resumen de Ingresos, Egresos y Utilidad por Área).
11. Muestra GRF-01 (Gráfico Comparativo de Ingresos por Área de Negocio) con la proporción de ingresos por área.
12. Muestra LBL-35 (Sección de Rendimiento por Mecánico) y TBL-38 (Tabla de Rendimiento por Mecánico) con cada mecánico del área de servicio, la cantidad de servicios y los ingresos del período.
13. Muestra MSG-141.

**Flujos alternativos:**
- BTN-69 (Cancelar): cancela sin ejecutar INSERT y retorna al panel de Gestión Financiera sin generar ningún reporte.

**Reglas y mensajes:**
- MSG-140: "El rango de fechas seleccionado no es válido. Verifique que la fecha de inicio sea anterior o igual a la fecha de fin."
- MSG-141: "El reporte financiero ha sido generado exitosamente con el código [código de reporte]."

**Postcondición:** El reporte queda registrado permanentemente en Tab_REP con su desglose por área en Tab_DRA, disponible para consultas, actualizaciones o exportaciones. TBL-37, TBL-38 y GRF-01 en INT-0005 quedan renderizados hasta un nuevo reporte o la salida del módulo. La transacción atómica sobre Tab_REP y Tab_DRA se cierra garantizando la integridad referencial; la conexión vuelve al pool y la sesión sigue intacta.

**Datos y controles:** Tab_REP (INSERT), Tab_DRA (INSERT); solo lectura: Tab_ING, Tab_EGR, Tab_ARN, Tab_MEC. INT-0005 Pantalla de Generación de Reportes Financieros · SEL-29 Tipo de Período · SEL-30 Área de Negocio · INP-75 Fecha de Inicio · INP-76 Fecha de Fin · BTN-68 Generar Reporte · BTN-69 Cancelar · TBL-37 Resumen por Área · TBL-38 Rendimiento por Mecánico · GRF-01 Comparativo de Ingresos por Área · LBL-34 Panel de Visualización · LBL-35 Sección Rendimiento por Mecánico · MSG-140 Rango inválido · MSG-141 Reporte generado. (El procedimiento y el comentario nombran INT-0005; los artefactos, INT-0060.)

## ILA-0061 — Exportación e Impresión de Reporte Financiero

- **Versión / fecha:** 01.00 · 23/06/2026 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0015 · **Especificación:** ESP-DDDD · **Artefactos:** INT-0061, CCI-01

**Precondición:** El actor inició sesión con un perfil autorizado con permisos de lectura sobre el módulo financiero para exportar o imprimir reportes. Existe al menos un reporte en Tab_REP (db_siger) con su detalle en Tab_DRA. El navegador o estación de trabajo tiene habilitados los componentes necesarios (generación de archivos o acceso a la cola de impresión). Conexión activa con db_siger para leer el reporte y su detalle.

**Flujo principal:**
1. El actor accede al módulo «Historial de Reportes Financieros» desde el panel de gestión financiera.
2. El sistema carga INT-0006 con encabezado, código de la ilación, banner informativo, buscador de reportes y tabla de reportes generados.
3. El actor usa SEL-31 (Buscar Reporte por Código o Rango de Fechas).
4. El sistema muestra en TBL-39 (Tabla de Reportes Generados) los coincidentes: código, período, área y fecha de generación.
5. El actor selecciona un reporte; el sistema muestra LBL-36 (Resumen del Reporte Seleccionado) con vista previa de los montos principales.
6. El actor presiona BTN-70 (Exportar PDF) o BTN-71 (Imprimir).
7. El sistema valida que el reporte exista en Tab_REP y que su detalle en Tab_DRA esté completo; si falla, muestra MSG-142 y no permite continuar.
8. Con BTN-70, genera un PDF con el detalle completo (ingresos, egresos, utilidad por área, gráfico comparativo y rendimiento por mecánico) y lo entrega para descarga.
9. Con BTN-71, presenta una vista de impresión formateada y la envía a la cola de impresión del navegador o sistema operativo.
10. Ejecuta UPDATE en Tab_REP con la fecha de última exportación o impresión.
11. Muestra MSG-143.

**Flujos alternativos:**
- BTN-72 (Cancelar): cierra la vista previa o el cuadro de exportación/impresión y retorna al Historial de Reportes Financieros sin generar archivo ni imprimir.

**Reglas y mensajes:**
- MSG-142: "El reporte seleccionado no está disponible o su información está incompleta. Intente con otro reporte."
- MSG-143: "La exportación/impresión del reporte se completó correctamente."

**Postcondición:** No se modifican los montos ni el contenido financiero en Tab_REP y Tab_DRA. Se actualiza en Tab_REP la fecha de última exportación o impresión. El PDF queda en la estación del actor o la impresión queda encolada, sin copia persistente en db_siger. La conexión vuelve al pool y la sesión sigue intacta.

**Datos y controles:** Tab_REP (UPDATE de fecha de exportación/impresión); Tab_DRA (solo lectura). INT-061 Pantalla de Historial de Reportes Financieros · SEL-31 Buscador de Reportes · BTN-13 Ejecuta la búsqueda filtrada en TBL-39 · BTN-70 Exportar PDF · BTN-71 Imprimir · BTN-72 Cancelar · TBL-39 Reportes Generados · LBL-36 Resumen del Reporte Seleccionado · MSG-142 Reporte no disponible/incompleto · MSG-143 Exportación/impresión exitosa. (El procedimiento nombra INT-0006; artefactos INT-0061; comentario INT-061.)

## ILA-0062 — Exportación e Impresión de Reporte Financiero

- **Versión / fecha:** 01.00 · 23/06/2026 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0015 · **Especificación:** ESP-DDDD · **Artefactos:** INT-0061, CCI-01

**Precondición:** El actor inició sesión con un perfil autorizado con permisos de lectura sobre el módulo financiero para exportar o imprimir reportes. Existe al menos un reporte en Tab_REP (db_siger) con su detalle en Tab_DRA. El navegador o estación de trabajo tiene habilitados los componentes necesarios (generación de archivos o acceso a la cola de impresión). Conexión activa con db_siger para leer el reporte y su detalle.

**Flujo principal:**
1. El actor accede al módulo «Historial de Reportes Financieros» desde el panel de gestión financiera.
2. El sistema carga INT-0006 con encabezado, código de la ilación, banner informativo, buscador de reportes y tabla de reportes generados.
3. El actor usa SEL-31 (Buscar Reporte por Código o Rango de Fechas).
4. El sistema muestra en TBL-39 (Tabla de Reportes Generados) los coincidentes: código, período, área y fecha de generación.
5. El actor selecciona un reporte; el sistema muestra LBL-36 (Resumen del Reporte Seleccionado) con vista previa de los montos principales.
6. El actor presiona BTN-70 (Exportar PDF) o BTN-71 (Imprimir).
7. El sistema valida que el reporte exista en Tab_REP y que su detalle en Tab_DRA esté completo; si falla, muestra MSG-142 y no permite continuar.
8. Con BTN-70, genera un PDF con el detalle completo (ingresos, egresos, utilidad por área, gráfico comparativo y rendimiento por mecánico) y lo entrega para descarga.
9. Con BTN-71, presenta una vista de impresión formateada y la envía a la cola de impresión del navegador o sistema operativo.
10. Ejecuta UPDATE en Tab_REP con la fecha de última exportación o impresión.
11. Muestra MSG-143.

**Flujos alternativos:**
- BTN-72 (Cancelar): cierra la vista previa o el cuadro de exportación/impresión y retorna al Historial de Reportes Financieros sin generar archivo ni imprimir.

**Reglas y mensajes:**
- MSG-142: "El reporte seleccionado no está disponible o su información está incompleta. Intente con otro reporte."
- MSG-143: "La exportación/impresión del reporte se completó correctamente."

**Postcondición:** No se modifican los montos ni el contenido financiero en Tab_REP y Tab_DRA. Se actualiza en Tab_REP la fecha de última exportación o impresión. El PDF queda en la estación del actor o la impresión queda encolada, sin copia persistente en db_siger. La conexión vuelve al pool y la sesión sigue intacta.

**Datos y controles:** Tab_REP (UPDATE de fecha de exportación/impresión); Tab_DRA (solo lectura). INT-062 Pantalla de Historial de Reportes Financieros · SEL-31 Buscador de Reportes · BTN-13 Buscar · BTN-14 Ver Detalle · BTN-70 Exportar PDF · BTN-71 Imprimir · BTN-72 Cancelar · TBL-39 Reportes Generados · LBL-36 Resumen del Reporte Seleccionado · MSG-142 Reporte no disponible/incompleto · MSG-143 Exportación/impresión exitosa. (El procedimiento nombra INT-0006; artefactos INT-0061; comentario INT-062.)

**Nota de transcripción:** ILA-0062 es un duplicado de ILA-0061 (mismo nombre, precondición, flujo, postcondición y artefacto INT-0061); solo difiere el Comentario (INT-062 y BTN-14 «Ver Detalle», que el flujo no usa).

## ILA-0063 — Eliminación de Reporte Financiero Generado por Error

- **Versión / fecha:** 01.00 · 23/06/2026 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0015 · **Especificación:** ESP-DDDD · **Artefactos:** INT-0063, CCI-01

**Precondición:** El actor inició sesión con un perfil autorizado con permisos de eliminación sobre el módulo financiero. Existe un reporte en Tab_REP (db_siger), identificable de forma única, con su detalle en Tab_DRA. Existe la tabla Tab_AUD (Auditoría) configurada para almacenar usuario, fecha y hora, motivo e identificador del reporte eliminado. Conexión activa con db_siger para ejecutar de forma atómica los DELETE (reporte y detalle) y el INSERT de auditoría.

**Flujo principal:**
1. El actor accede al módulo «Historial de Reportes Financieros» desde el panel de gestión financiera.
2. El sistema carga INT-0008 con encabezado, código de la ilación, banner informativo, buscador de reportes y tabla de registros.
3. El actor usa SEL-32 (Buscar Reporte por Código, Período o Área).
4. El sistema muestra en TBL-41 (Tabla de Reportes Generados) los coincidentes.
5. El actor selecciona el reporte y presiona BTN-76 (Eliminar).
6. El sistema muestra un modal de confirmación con LBL-39 (Mensaje de Confirmación), solicitando justificar la eliminación.
7. El actor ingresa el motivo en INP-77 (Motivo de Eliminación).
8. El actor presiona BTN-77 (Confirmar Eliminación).
9. El sistema valida que el motivo no esté vacío y que el reporte aún exista en Tab_REP; si falla, muestra MSG-146 y no permite continuar.
10. Si es correcto, ejecuta DELETE del registro en Tab_REP y de su detalle en Tab_DRA y, en la misma transacción, INSERT en Tab_AUD (usuario, fecha y hora, motivo, identificador del reporte).
11. Actualiza TBL-41 removiendo el registro.
12. Muestra MSG-147.

**Flujos alternativos:**
- BTN-78 (Cancelar): cierra el modal sin DELETE ni INSERT y retorna al Historial de Reportes Financieros sin eliminar ni auditar.

**Reglas y mensajes:**
- MSG-146: "Debe ingresar un motivo válido y el reporte debe existir en el sistema para poder eliminarlo."
- MSG-147: "El reporte financiero ha sido eliminado exitosamente del sistema. Esta acción no puede revertirse."

**Postcondición:** El reporte y su detalle por área quedan eliminados permanentemente de Tab_REP y Tab_DRA y dejan de estar disponibles para consultas, exportaciones o actualizaciones. Queda en Tab_AUD un registro de auditoría con identificador del reporte, usuario, fecha y hora, y motivo. TBL-41 en INT-0008 se actualiza, el modal se cierra y el sistema queda consistente. La transacción atómica sobre Tab_REP, Tab_DRA y Tab_AUD se cierra garantizando la integridad referencial; la conexión vuelve al pool y la sesión sigue intacta.

**Datos y controles:** Tab_REP (DELETE), Tab_DRA (DELETE), Tab_AUD (INSERT). INT-063 Pantalla de Historial de Reportes Financieros (vista de eliminación) · SEL-32 Buscador de Reportes · INP-77 Motivo de Eliminación · BTN-76 Eliminar · BTN-77 Confirmar Eliminación · BTN-78 Cancelar · TBL-41 Reportes Generados · LBL-39 Mensaje de Confirmación · MSG-146 Motivo vacío/reporte inexistente · MSG-147 Reporte eliminado. (El procedimiento nombra INT-0008; artefactos INT-0063; comentario INT-063.)

## ILA-0064 — Visualización de Productos Más Vendidos por Período y Categoría

- **Versión / fecha:** 01.00 · 23/06/2026 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0016 · **Especificación:** ESP-DDDD (sin asignar) · **Artefactos:** INT-064, CCI-01

**Precondición:** El actor inició sesión con un perfil con permisos de lectura sobre el módulo de estadísticas de ventas. Existe al menos un registro de venta en Tab_VTA (db_siger), vinculado a productos en Tab_PRD, dentro del rango de fechas a consultar. El catálogo de categorías está configurado en Tab_CAT y cada producto de Tab_PRD tiene una categoría asignada. Conexión activa con db_siger para consultar, agregar y ordenar.

**Flujo principal:**
1. El actor accede al módulo «Estadísticas de Ventas», sección «Productos Más Vendidos».
2. El sistema carga la interfaz INT-0009 (así en el texto; los artefactos dicen INT-064) con encabezado, código de ilación, banner informativo, selector de período, selector de categoría y panel de visualización.
3. El sistema presenta SEL-33 (Seleccionar Tipo de Período) con «Semanal» y «Mensual».
4. El actor elige el tipo de período; el sistema habilita INP-78 (Fecha de Inicio) e INP-79 (Fecha de Fin) con un rango sugerido por defecto.
5. El actor puede ajustar manualmente el rango de fechas.
6. El sistema presenta SEL-34 (Seleccionar Categoría) con las categorías de Tab_CAT y la opción «Todas las categorías».
7. El actor elige una categoría o mantiene «Todas las categorías».
8. El actor presiona BTN-79 (Generar Estadística).
9. El sistema valida que ambas fechas estén completas y que la de inicio sea anterior o igual a la de fin; si falla, muestra MSG-148 y no continúa.
10. Si es válida, ejecuta un SELECT sobre Tab_VTA agrupando cantidades vendidas por producto (Tab_PRD) en el período y categoría, ordenado de mayor a menor cantidad.
11. Sin registros: muestra MSG-149 en el área de resultados.
12. Con registros: muestra TBL-42 (ranking con código, nombre, categoría, cantidad vendida y monto total) y GRF-02 (gráfico de barras del top de productos por cantidad).
13. El actor puede modificar período o categoría y repetir la consulta.

**Flujos alternativos:** BTN-80 (Limpiar Filtros): restablece selectores y fechas a sus valores por defecto y limpia TBL-42 y GRF-02, sin ejecutar consulta.

**Reglas y mensajes:**
- MSG-148 (error): «El rango de fechas seleccionado no es válido. Verifique los datos ingresados.»
- MSG-149 (informativo): «No se encontraron ventas registradas para el período y categoría seleccionados.»

**Postcondición:** Sin modificaciones en Tab_VTA, Tab_PRD ni Tab_CAT (solo SELECT). TBL-42 y GRF-02 quedan actualizados en pantalla hasta cambiar criterios o salir. La conexión vuelve al pool y la sesión sigue intacta.

**Datos y controles:** Tab_VTA (SELECT con agregación y ordenamiento); Tab_PRD, Tab_CAT (solo lectura). INT-064 Pantalla de Estadísticas de Productos Más Vendidos · SEL-33 Tipo de Período · SEL-34 Categoría · INP-78 Fecha de Inicio · INP-79 Fecha de Fin · BTN-79 Generar Estadística · BTN-80 Limpiar Filtros · TBL-42 Productos Más Vendidos · GRF-02 Gráfico de Barras · MSG-148 · MSG-149.

## ILA-0065 — Visualización de Modelos de Motos con Mayor Salida por Período

- **Versión / fecha:** 01.00 · 23/06/2026 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0016 · **Especificación:** ESP-DDDD (sin asignar) · **Artefactos:** INT-065, CCI-01

**Precondición:** El actor inició sesión con un perfil con permisos de lectura sobre el módulo de estadísticas de ventas. Existe al menos una venta de moto en Tab_VMO (db_siger), vinculada a modelos de Tab_MOT, dentro del rango a consultar. El catálogo de modelos de motos y motocargueros está configurado en Tab_MOT y cada venta tiene un modelo asociado. Conexión activa con db_siger para consultar, agregar y ordenar.

**Flujo principal:**
1. El actor accede al módulo «Estadísticas de Ventas», sección «Modelos con Mayor Salida».
2. El sistema carga la interfaz INT-0010 (así en el texto; los artefactos dicen INT-065) con encabezado, código de ilación, banner informativo, selector de período y panel de visualización.
3. El sistema presenta SEL-35 (Seleccionar Tipo de Período) con «Semanal» y «Mensual».
4. El actor elige el tipo de período; el sistema habilita INP-80 (Fecha de Inicio) e INP-81 (Fecha de Fin) con un rango sugerido por defecto.
5. El actor puede ajustar manualmente el rango de fechas.
6. El sistema presenta SEL-36 (Seleccionar Tipo de Vehículo): «Todos», «Motos», «Motocargueros».
7. El actor elige el tipo de vehículo o mantiene «Todos».
8. El actor presiona BTN-81 (Generar Estadística).
9. El sistema valida que ambas fechas estén completas y la de inicio sea anterior o igual a la de fin; si falla, muestra MSG-150 y no continúa.
10. Si es válida, consulta Tab_VMO agrupando unidades vendidas por modelo (Tab_MOT) en el período y tipo de vehículo, ordenado de mayor a menor.
11. Sin registros: muestra MSG-151 en el área de resultados.
12. Con registros: muestra TBL-43 (ranking con código, nombre, tipo de vehículo, unidades vendidas y monto total) y GRF-03 (gráfico de barras del top de modelos por unidades).
13. El actor puede modificar período o tipo de vehículo y repetir la consulta.

**Flujos alternativos:** BTN-82 (Limpiar Filtros): restablece selectores y fechas a sus valores por defecto y limpia TBL-43 y GRF-03, sin ejecutar consulta.

**Reglas y mensajes:**
- MSG-150 (error): «El rango de fechas seleccionado no es válido. Verifique los datos ingresados.»
- MSG-151 (informativo): «No se encontraron ventas de motos registradas para el período y tipo de vehículo seleccionados.»

**Postcondición:** Sin modificaciones en Tab_VMO ni Tab_MOT (solo SELECT). TBL-43 y GRF-03 quedan actualizados en INT-0010 hasta cambiar criterios o salir. La conexión vuelve al pool y la sesión sigue intacta.

**Datos y controles:** Tab_VMO (SELECT con agregación y ordenamiento); Tab_MOT (solo lectura). INT-065 Pantalla de Estadísticas de Modelos con Mayor Salida · SEL-35 Tipo de Período · SEL-36 Tipo de Vehículo · INP-80 Fecha de Inicio · INP-81 Fecha de Fin · BTN-81 Generar Estadística · BTN-82 Limpiar Filtros · TBL-43 Modelos con Mayor Salida · GRF-03 Gráfico de Barras · MSG-150 · MSG-151.
