# Especificaciones — MOD-07 Personal / RR.HH.

> Snapshot del Drive extraído el 2026-11-29. Fuente: carpeta «Elicitación de Requisitos». Se transcribe solo la última versión de cada documento. Ver [README](../README.md).

## ESP-0027 — Registrar Empleado

- **Versión / fecha:** 1.0.0 · 15/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0027 · **Artefactos:** INT-027, TBL-25, BTN-41, INP-49, INP-50, INP-51, INP-52, INP-53, INP-54, SEL-16, BTN-01, BTN-02, MSG-85, MSG-86, MSG-87, MSG-88, MSG-89, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «GestionPersonal»: «El actor no cuenta con los permisos administrativos necesarios para registrar empleados.»
- Conexión: «Sin conexión con la base de datos db_siger.» · Tabla Tab_empleado: «La tabla Tab_empleado no está inicializada u operativa.»
- Tab_empleado sin bloqueo de escritura: «La tabla Tab_empleado se encuentra bloqueada. Intente nuevamente.»
- Catálogo de roles (Gerente, Vendedor, Mecánico; EDU-0008): «El catálogo de roles no está disponible o desactualizado.»

**Procedimiento:**
1. El actor accede a «Gestión de Personal»; se renderiza INT-027 y se carga TBL-25 con todos los empleados (código, nombre completo, DNI, cargo, rol, acciones).
2. BTN-41 habilita el formulario (INP-49 a INP-54, SEL-16) y carga SEL-16 desde el catálogo de roles.
3. El actor captura nombre, DNI, dirección, teléfono, cargo, sueldo y rol, y pulsa BTN-01.
4. Algún obligatorio vacío o rol nulo: MSG-85 «El campo [nombre del campo] es obligatorio. Por favor, complételo para continuar.»
5. DNI con formato inválido: MSG-86 «El DNI ingresado no tiene un formato válido. Por favor, verifique el dato e intente nuevamente.»
6. Sueldo ≤ 0: MSG-87 «El sueldo ingresado debe ser un valor numérico positivo mayor que cero. Por favor, corrija el dato para continuar.»
7. DNI existente en Tab_empleado: MSG-88 «Ya existe un empleado registrado con el DNI ingresado. Por favor, verifique el dato para evitar la duplicidad en el registro de personal.»
8. Transacción: inserta el empleado (nombre completo, DNI, dirección, teléfono, cargo, sueldo, rol) y confirma.
9. Agrega la fila a TBL-25, muestra MSG-89 «El empleado ha sido registrado exitosamente en el sistema.» y limpia el formulario.
10. Alternativo BTN-02: descarta los cambios, deshabilita el formulario y retorna a TBL-25.

**Postcondición:** Empleado persistido en Tab_empleado con todos sus atributos y el rol vinculado (perfil de permisos, EDU-0008); sin DNI duplicados; TBL-25 actualizada sin recarga manual; formulario limpio; conexión con db_siger disponible.

**Notas:** El campo Comentario del documento no corresponde a este caso: describe la eliminación física de órdenes de servicio en estado «Recepcionado» (MSG-32, MSG-33, MSG-34, SEL-03, INP-08, LBL-04, log de auditoría; tablas Tab_orden_servicio DELETE y Tab_auditoria_orden_servicio INSERT). Parece copiado de otra especificación del MOD-02.

## ESP-0028 — Consultar Empleado

- **Versión / fecha:** 1.0.0 · 15/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0028 · **Artefactos:** INT-028, TBL-25, INP-55, BTN-13, BTN-42, BTN-16, BTN-15, MOD-08 (modal), MSG-90, MSG-91, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «ConsultaPersonal»: «El actor no cuenta con permisos de lectura sobre el módulo de Gestión de Personal.»
- Conexión: «Sin conexión con la base de datos db_siger.» · Tabla Tab_empleado: «La tabla Tab_empleado no está inicializada u operativa.»

**Procedimiento:**
1. El actor accede a «Gestión de Personal»; se renderiza INT-028 y se consultan todos los empleados ordenados por código ascendente. Si no hay: MSG-90 «No se encontraron empleados registrados en el sistema. Puede iniciar el registro de un nuevo empleado.» Se carga TBL-25 (código, nombre completo, DNI, cargo, rol, acciones).
2. Búsqueda opcional (INP-55, BTN-13). Criterio vacío: MSG-91 «Debe ingresar un criterio de búsqueda válido.» Búsqueda por nombre completo, DNI y cargo; sin resultados: MSG-91 «No se encontraron empleados que coincidan con el criterio de búsqueda ingresado. Verifique el dato e intente nuevamente.» Se actualiza TBL-25.
3. BTN-42 en la fila: se obtiene el empleado por código y se carga MOD-08 en modo solo lectura (código, nombre completo, DNI, dirección, teléfono, cargo, sueldo, rol).
4. BTN-15 cierra MOD-08 y retorna a TBL-25.
5. Alternativo BTN-16: limpia INP-55, recarga todos los empleados (código ASC) y actualiza TBL-25.

**Postcondición:** Operación solo SELECT, Tab_empleado intacta; TBL-25 fiel al estado actual; MOD-08 corresponde al registro seleccionado; conexión con db_siger disponible.

**Notas:** Estrictamente de lectura; búsqueda por coincidencia parcial en nombre completo, DNI o cargo. MOD-08 siempre en solo lectura; cualquier edición se realiza mediante ESP-0029. Tabla afectada: Tab_empleado (SELECT).

## ESP-0029 — Actualizar Empleado

- **Versión / fecha:** 1.0.0 · 15/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0029 · **Artefactos:** INT-029, TBL-25, INP-55, BTN-13, BTN-43, MOD-09, INP-49, INP-50, INP-51, INP-52, INP-53, INP-54, SEL-16, BTN-01, BTN-02, MSG-85, MSG-87, MSG-92, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «GestionPersonal»: «El actor no cuenta con los permisos administrativos necesarios para modificar empleados.»
- Conexión: «Sin conexión con la base de datos db_siger.»
- Tabla Tab_empleado: «La tabla Tab_empleado no está inicializada u operativa.»
- Bloqueo de escritura en Tab_empleado: «La tabla Tab_empleado se encuentra bloqueada. Intente nuevamente.»
- Empleado seleccionado en TBL-25: «Debe seleccionar un empleado de la lista antes de editar.»

**Procedimiento:**
1. El actor accede a Gestión de Personal; se renderiza INT-029 y TBL-25 carga todos los registros de Tab_empleado.
2. BTN-13: filtra Tab_empleado con el criterio de INP-55 sobre nombreCompleto, dni y cargo, y recarga TBL-25.
3. BTN-43 en la fila: obtiene el empleado por código y abre MOD-09 con INP-49 (nombre), INP-50 (DNI) y SEL-16 (rol) en solo lectura, e INP-51 a INP-54 (dirección, teléfono, cargo, sueldo) editables.
4. BTN-01: si alguno de los cuatro campos editables está vacío → MSG-85 «El campo [nombre del campo] es obligatorio. Por favor, complételo para continuar.» y se detiene.
5. Si sueldo ≤ 0 → MSG-87 «El sueldo ingresado debe ser un valor numérico positivo mayor que cero. Por favor, corrija el dato para continuar.» y se detiene.
6. En una transacción actualiza en Tab_empleado dirección, teléfono, cargo y sueldo (nombre, DNI y rol inalterados) y confirma.
7. Cierra MOD-09, actualiza la fila en TBL-25 y muestra MSG-92 «Los datos del empleado han sido actualizados exitosamente.»
8. Alternativo BTN-02: descarta los cambios, cierra MOD-09 y retorna a TBL-25.

**Postcondición:** Nuevos valores de dirección, teléfono, cargo y sueldo persistidos en Tab_empleado; nombre completo, DNI y rol sin cambios; TBL-25 refleja los valores sin recarga; MOD-09 cerrado; conexión con db_siger disponible.

**Notas:** Solo dirección, teléfono, cargo y sueldo son editables; nombre y DNI son atributos de identidad. SEL-16 (Rol) permanece en solo lectura: el cambio de rol se gestiona exclusivamente en EDU-0008 — Gestión de Permisos. Regla de cierre: solo se persiste si los campos obligatorios están completos y el sueldo es > 0; cualquier fallo detiene el flujo sin UPDATE. Tabla afectada: Tab_empleado (UPDATE).

## ESP-0030 — Eliminar Empleado

- **Versión / fecha:** 1.0.0 · 15/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0030 · **Artefactos:** INT-030, TBL-25, INP-55, BTN-13, BTN-44, BTN-45, BTN-15, BTN-02, MOD-10, LBL-17, MSG-93, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «EliminacionPersonal»: «El actor no cuenta con los permisos administrativos de eliminación necesarios.»
- Conexión: «Sin conexión con la base de datos db_siger.»
- Tabla Tab_empleado: «La tabla Tab_empleado no está inicializada u operativa.»
- Bloqueo de escritura en Tab_empleado: «La tabla Tab_empleado se encuentra bloqueada. Intente nuevamente.»
- Empleado seleccionado en TBL-25: «Debe seleccionar un empleado de la lista antes de eliminar.»

**Procedimiento:**
1. El actor accede a Gestión de Personal; se renderiza INT-030 y TBL-25 carga todos los registros de Tab_empleado.
2. BTN-13: filtra con el criterio de INP-55 sobre nombreCompleto, dni y cargo, y recarga TBL-25.
3. BTN-44 en la fila: obtiene el empleado por código, abre MOD-10 con nombre y DNI y muestra LBL-17 «¿Está seguro de que desea eliminar el registro del empleado <nombreCompleto> con DNI <dni>? Esta acción es permanente e irreversible. El registro eliminado no podrá recuperarse y deberá ser creado nuevamente si se requiere en el futuro.»
4. BTN-45: verifica referencias en otras tablas; si existen → «No es posible eliminar al empleado: existen registros asociados (órdenes de servicio u otras referencias) que impiden la baja.», cierra MOD-10 y se detiene.
5. En una transacción elimina el registro de Tab_empleado y confirma.
6. Cierra MOD-10, quita la fila de TBL-25 y muestra MSG-93 «El registro del empleado ha sido eliminado exitosamente del sistema. Esta acción no puede revertirse.»
7. Alternativo BTN-15 o BTN-02: cierra MOD-10 y retorna a TBL-25; el registro permanece intacto.

**Postcondición:** El registro ya no existe en Tab_empleado; no quedan referencias huérfanas; TBL-25 actualizado sin recarga; MOD-10 cerrado; la conexión de la operación terminal se cierra de forma controlada.

**Notas:** Operación terminal, definitiva e irreversible con confirmación explícita (BTN-45); cerrar o cancelar antes preserva el registro. Antes del DELETE se valida la ausencia de referencias huérfanas. Regla de cierre: solo se eliminan empleados que ya no forman parte activa del negocio; para personal en actividad corresponde la actualización (ESP-0029). Tabla afectada: Tab_empleado (DELETE).

## ESP-0044 — Registrar sueldo base de empleado

- **Versión / fecha:** 1.0.0 · 15/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ESP-0044 (el campo «Código ilación» dice ESP-0044; corresponde a ILA-0044) · **Artefactos:** INT-044, SEL-26, INP-54, INP-71, BTN-01, BTN-02, BTN-98, TBL-33, MSG-122, MSG-123, MSG-124, MSG-125, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Perfil Gerente: «Acceso denegado. Solo el perfil Gerente puede registrar sueldos base.»
- Conexión: «Sin conexión con la base de datos db_siger.» · Tablas Tab_sueldo_empleado, Tab_empleado: «Las tablas requeridas no están inicializadas u operativas.»
- Al menos un empleado activo: «No existen empleados activos registrados. Registre al menos un empleado antes de asignar sueldos.»

**Procedimiento:**
1. El actor accede a «Gestión de Sueldos»; se renderiza INT-044.
2. BTN-98 (Nuevo Sueldo): carga SEL-26 con empleados activos de Tab_empleado; muestra INP-54 e INP-71.
3. El actor completa los datos y pulsa BTN-01 (Guardar).
4. Campos obligatorios (MSG-122, resaltando el campo): «El campo Empleado es obligatorio. Por favor, complételo para continuar.» / «El campo Monto es obligatorio. Por favor, complételo para continuar.» / «El campo Fecha de vigencia es obligatorio. Por favor, complételo para continuar.»
5. Monto ≤ 0 o no numérico → MSG-123 «El monto ingresado no es válido. Debe ser un valor numérico mayor a cero.»
6. Sueldo vigente existente → MSG-124 «El empleado seleccionado ya cuenta con un sueldo base vigente. Utilice la opción Actualizar para modificarlo.»
7. Inserta en Tab_sueldo_empleado (id_empleado, monto, fecha_vigencia); actualiza TBL-33.
8. MSG-125 «El sueldo base del empleado ha sido registrado exitosamente.»; limpia el formulario.
9. Alternativo BTN-02: descarta cambios y retorna a la vista principal de Gestión de Sueldos.

**Postcondición:** Sueldo persistido en Tab_sueldo_empleado con FK a Tab_empleado; único sueldo vigente por empleado; TBL-33 consistente; conexión activa.

**Notas:** Acceso exclusivo del perfil Gerente (confidencialidad, EDU-0011). La unicidad (MSG-124) es la validación de negocio más crítica: evita ambigüedad en el registro de pagos (ILA-0048). BTN-98 es el punto de entrada del formulario. Tab_empleado: SELECT para validación y carga de SEL-26.

## ESP-0045 — Consultar historial de pagos por empleado y período

- **Versión / fecha:** 1.0.0 · 15/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ESP-0045 (el campo «Código ilación» dice ESP-0045; corresponde a ILA-0045) · **Artefactos:** INT-045, SEL-26, SEL-14, BTN-13, BTN-16, TBL-34, MSG-113, MSG-114, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Perfil Gerente: «Acceso denegado. Solo el perfil Gerente puede consultar el historial de pagos.»
- Conexión: «Sin conexión con la base de datos db_siger.» · Tablas Tab_pago_sueldo, Tab_empleado: «Las tablas requeridas no están inicializadas u operativas.»
- Pueden existir o no pagos; la ausencia de resultados se informa explícitamente.

**Procedimiento:**
1. El actor accede a «Gestión de Sueldos», sección «Historial de Pagos»; se renderiza INT-045.
2. Carga inicial sin filtros: TBL-34 con todos los pagos de Tab_pago_sueldo.
3. Carga SEL-26 con todos los empleados de Tab_empleado y muestra SEL-14; ambos filtros opcionales.
4. BTN-13 (Buscar). Si hay período y fechaInicio > fechaFin → MSG-113 «El periodo seleccionado no es válido. La fecha inicial no puede ser posterior a la fecha final.» y se detiene.
5. Consulta Tab_pago_sueldo con filtros de empleado y fechas.
6. Sin resultados → MSG-114 «No se encontraron pagos registrados para los criterios seleccionados.» y TBL-34 vacía; si hay, carga TBL-34 (Empleado, Monto, Fecha de pago, Acciones).
7. Alternativo BTN-16: limpia SEL-26 y SEL-14 y recarga TBL-34 con todos los pagos.

**Postcondición:** Tab_pago_sueldo sin modificaciones; TBL-34 consistente con los criterios; filtros visibles; conexión activa.

**Notas:** Solo lectura, restringida al perfil Gerente. Filtros opcionales, independientes y combinables. MSG-113 y MSG-114 compartidos con ILA-0040 e ILA-0043. TBL-34 (historial de pagos) es distinta de TBL-33 (sueldos base).

## ESP-0046 — Actualizar sueldo de empleado

- **Versión / fecha:** 1.0.0 · 15/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0046 · **Artefactos:** INT-046, MOD-20, SEL-26, INP-54, INP-71, BTN-01, BTN-02, BTN-03, TBL-33, MSG-115, MSG-116, MSG-122, MSG-123, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Perfil Gerente: «Acceso denegado. Solo el perfil Gerente puede modificar sueldos de empleados.»
- Conexión: «Sin conexión con la base de datos db_siger.» · Tabla Tab_sueldo_empleado: «Las tablas requeridas no están inicializadas u operativas.»
- La existencia del registro se valida en el procedimiento, antes del UPDATE (eliminación concurrente).

**Procedimiento:**
1. El actor accede a «Gestión de Sueldos»; se renderiza INT-046 y TBL-33 con todos los sueldos.
2. BTN-03 (Editar) en la fila: recupera el sueldo por id y abre MOD-20 precargando SEL-26 (solo lectura), INP-54 e INP-71.
3. El actor modifica y pulsa BTN-01 (Guardar).
4. Campos obligatorios (MSG-122, resaltando el campo): «El campo Monto es obligatorio. Por favor, complételo para continuar.» / «El campo Fecha de vigencia es obligatorio. Por favor, complételo para continuar.»
5. Monto ≤ 0 o no numérico → MSG-123 «El monto ingresado no es válido. Debe ser un valor numérico mayor a cero.»
6. Registro inexistente → MSG-115 «El registro de sueldo que intenta actualizar ya no existe. Puede haber sido eliminado previamente.»; cierra MOD-20 y refresca TBL-33.
7. UPDATE en Tab_sueldo_empleado (monto, fecha_vigencia); cierra MOD-20; refresca TBL-33.
8. MSG-116 «El sueldo del empleado ha sido actualizado exitosamente.»
9. Alternativo BTN-02 en MOD-20: cierra el modal sin escrituras.

**Postcondición:** Nuevo monto persistido sustituyendo el anterior; base salarial íntegra para pagos futuros (ILA-0048); TBL-33 consistente; MOD-20 cerrado; conexión activa.

**Notas:** Solo perfil Gerente. El empleado no es editable: para cambiarlo se elimina el registro y se crea uno nuevo. MSG-115 protege ante eliminación concurrente. MSG-115 y MSG-116 compartidos con ILA-0041 (actualización de gastos).

## ESP-0047 — Eliminar registro de sueldo de empleado

- **Versión / fecha:** 1.0.0 · 15/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0047 · **Artefactos:** INT-047, MOD-21, BTN-04, BTN-20, BTN-02, TBL-33, MSG-126, MSG-127, MSG-128, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Perfil Gerente: «Acceso denegado. Solo el perfil Gerente puede eliminar registros de sueldo.»
- Conexión: «Sin conexión con la base de datos db_siger.» · Tabla Tab_sueldo_empleado: «Las tablas requeridas no están inicializadas u operativas.»
- La eliminación debe corresponder a un empleado que ya no forma parte del negocio; la existencia se valida en el procedimiento (concurrencia).

**Procedimiento:**
1. El actor accede a «Gestión de Sueldos»; se renderiza INT-047 y TBL-33 con todos los sueldos.
2. BTN-04 (Eliminar) en la fila: abre MOD-21 con MSG-126 «¿Está seguro de eliminar el registro de sueldo de este empleado? Esta acción no se puede deshacer.»
3. BTN-20 (Confirmar Eliminación).
4. Registro inexistente → MSG-127 «El registro ya no existe o fue eliminado previamente.»; cierra MOD-21, refresca TBL-33 y se detiene.
5. DELETE en Tab_sueldo_empleado por id; cierra MOD-21; refresca TBL-33.
6. MSG-128 «El registro de sueldo ha sido eliminado exitosamente.»
7. Cierra la conexión con db_siger (transacción terminal).
8. Alternativo BTN-02 en MOD-21: cierra el modal sin escrituras; el registro se conserva.

**Postcondición:** Registro eliminado de forma permanente (la búsqueda por id no retorna resultado); TBL-33 consistente; MOD-21 cerrado; conexión con db_siger cerrada.

**Notas:** Solo perfil Gerente. Doble control: confirmación explícita (MOD-21) + validación de concurrencia antes del DELETE. Cierre de conexión siguiendo el patrón de ILA-0042 (eliminación de gastos). En la ilación los mensajes aparecen con prefijo «MG-»; los códigos correctos del catálogo son MSG-126, MSG-127 y MSG-128.

## ESP-0048 — Registrar pago de sueldo

- **Versión / fecha:** 1.0.0 · 15/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0048 · **Artefactos:** INT-048, SEL-26, INP-72, INP-73, LBL-32, BTN-01, BTN-02, TBL-34, MSG-129, MSG-130, MSG-131, MSG-132, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Perfil Gerente: «Acceso denegado. Solo el perfil Gerente puede registrar pagos de sueldo.»
- Conexión: «Sin conexión con la base de datos db_siger.» · Tablas Tab_pago_sueldo, Tab_sueldo_empleado, Tab_empleado: «Las tablas requeridas no están inicializadas u operativas.»
- Al menos un empleado con sueldo vigente: «No existen empleados con sueldo base vigente registrado. Registre un sueldo base antes de continuar.»

**Procedimiento:**
1. El actor accede a «Gestión de Sueldos», sección «Registrar Pago»; se renderiza INT-048.
2. Carga SEL-26 solo con empleados con sueldo base vigente; muestra INP-72, INP-73 y LBL-32.
3. Al seleccionar empleado, LBL-32 muestra su sueldo base vigente (informativo).
4. El actor ingresa monto y fecha y pulsa BTN-01 (Guardar).
5. Campos obligatorios (MSG-129, resaltando el campo): «El campo Empleado es obligatorio. Por favor, complételo para continuar.» / «El campo Monto es obligatorio. Por favor, complételo para continuar.» / «El campo Fecha de pago es obligatorio. Por favor, complételo para continuar.»
6. Monto ≤ 0 o no numérico → MSG-130 «El monto ingresado no es válido. Debe ser un valor numérico mayor a cero.»
7. Fecha de pago > fecha actual → MSG-131 «La fecha de pago no es válida. Verifique que no corresponda a una fecha futura.»
8. Inserta en Tab_pago_sueldo (id_empleado, monto, fecha_pago); actualiza TBL-34.
9. MSG-132 «El pago del sueldo ha sido registrado exitosamente.»; limpia el formulario.
10. Alternativo BTN-02: descarta cambios y retorna a la vista principal de Gestión de Sueldos.

**Postcondición:** Pago persistido en Tab_pago_sueldo vinculado al empleado y referenciado a su sueldo vigente; TBL-34 consistente; conexión activa.

**Notas:** Solo perfil Gerente. LBL-32 es informativo: se permite registrar un monto distinto al sueldo base (pagos parciales o adelantos) sin bloqueo por discrepancia. La fecha no puede ser futura. Los pagos conforman el historial de ILA-0045. La ilación menciona TBL-02, pero el artefacto correcto del catálogo es TBL-34.
