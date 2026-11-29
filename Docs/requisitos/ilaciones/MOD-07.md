# Ilaciones — MOD-07 Personal / RR.HH.

> Snapshot del Drive extraído el 2026-11-29. Fuente: carpeta «Elicitación de Requisitos». Se transcribe solo la última versión de cada documento. Ver [README](../README.md).

## ILA-0027 — Registrar Empleado

- **Versión / fecha:** 01.00 · 23/06/2026 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0007 · **Especificación:** ESP-DDDD (sin asignar en el documento) · **Artefactos:** INT-027, CCI-01

**Precondición:** El actor inició sesión con credenciales válidas y un perfil con permisos administrativos de escritura sobre el módulo de Gestión de Personal (gerente o administrador). db_siger activa para validar unicidad y persistir; Tab_empleado operativa y sin bloqueos para INSERT. El catálogo de roles (Gerente, Vendedor, Mecánico) está cargado para SEL-16; el rol vincula al empleado con su perfil de permisos (EDU-0008). No existe otro empleado con el mismo DNI (identificador único). El actor dispone de todos los datos obligatorios: nombre completo, DNI, dirección, teléfono, cargo y sueldo.

**Flujo principal:**
1. El actor accede al módulo de Gestión de Personal desde el menú principal.
2. El sistema carga INT-027 (Gestión de Personal), consulta (SELECT) Tab_empleado y presenta TBL-25 (Código, Nombre Completo, DNI, Cargo, Rol, Acciones).
3. El actor presiona BTN-41 (Nuevo Empleado); el sistema habilita el formulario con INP-49 (Nombre Completo), INP-50 (DNI), INP-51 (Dirección), INP-52 (Teléfono), INP-53 (Cargo), INP-54 (Sueldo) y SEL-16 (Rol).
4. El actor completa: INP-49 nombre según documento de identidad; INP-50 DNI (identificador único); INP-51 domicilio; INP-52 teléfono; INP-53 cargo (p. ej. Gerente General, Vendedor de Piso, Mecánico de Taller); INP-54 sueldo en la moneda del sistema; SEL-16 rol (Gerente, Vendedor o Mecánico), que determina el perfil de permisos (EDU-0008).
5. El actor presiona BTN-01 (Guardar).
6. El sistema verifica los obligatorios (INP-49, INP-50, INP-51, INP-52, INP-53, INP-54, SEL-16); si alguno está vacío, MSG-85 resaltando el campo.
7. Valida que INP-50 tenga solo dígitos y la longitud configurada; si no, MSG-86.
8. Valida que INP-54 sea un número positivo mayor que cero; si no, MSG-87.
9. Consulta Tab_empleado para verificar que el DNI no exista; si está duplicado, MSG-88.
10. Ejecuta INSERT en Tab_empleado con nombre completo, DNI, dirección, teléfono, cargo, sueldo y rol.
11. Actualiza TBL-25 automáticamente, muestra MSG-89 y limpia el formulario.

**Flujos alternativos:**
- Cancelar: BTN-02 (Cancelar) antes de BTN-01 descarta los datos, deshabilita el panel de captura y retorna a TBL-25 sin escribir en db_siger.

**Reglas y mensajes:**
- MSG-85: «El campo [nombre del campo] es obligatorio. Por favor, complételo para continuar.»
- MSG-86: «El DNI ingresado no tiene un formato válido. Por favor, verifique el dato e intente nuevamente.»
- MSG-87: «El sueldo ingresado debe ser un valor numérico positivo mayor que cero. Por favor, corrija el dato para continuar.»
- MSG-88: «Ya existe un empleado registrado con el DNI ingresado. Por favor, verifique el dato para evitar la duplicidad en el registro de personal.»
- MSG-89: «El empleado ha sido registrado exitosamente en el sistema.»

**Postcondición:** El empleado queda registrado de forma permanente en Tab_empleado con todos sus atributos y el rol de SEL-16 vinculado, que determina su perfil de permisos (EDU-0008 – Gestión de Permisos). TBL-25 en INT-027 refleja el nuevo empleado de inmediato. Las validaciones (obligatorios, formato de DNI, sueldo, unicidad de DNI) impiden registros incompletos o duplicados. La conexión con db_siger permanece abierta.

**Datos y controles:** Tab_empleado (INSERT). INT-027 Gestión de Personal · INP-49 Nombre completo · INP-50 DNI (identificador único) · INP-51 Dirección · INP-52 Teléfono · INP-53 Cargo · INP-54 Sueldo (numérico, > 0) · SEL-16 Rol (Gerente, Vendedor, Mecánico; perfil de permisos según EDU-0008) · BTN-01 Guardar · BTN-02 Cancelar · BTN-41 Nuevo Empleado · TBL-25 (Código, Nombre Completo, DNI, Cargo, Rol, Acciones) · MSG-85, MSG-86, MSG-87, MSG-88, MSG-89.

## ILA-0028 — Consultar Empleado

- **Versión / fecha:** 01.00 · 23/06/2026 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0007 · **Especificación:** ESP-DDDD (sin asignar en el documento) · **Artefactos:** INT-028, CCI-01

**Precondición:** El actor inició sesión con credenciales válidas y un perfil con al menos permisos de lectura sobre el módulo de Gestión de Personal (datos laborales y personales restringidos a personal habilitado). db_siger activa con respuesta aceptable para SELECT; Tab_empleado operativa y sin bloqueos de lectura. Estado consistente: puede o no haber empleados; en ambos casos se presenta el listado o se notifica la ausencia.

**Flujo principal:**
1. El actor accede al módulo de Gestión de Personal desde el menú principal.
2. El sistema carga INT-028 (Gestión de Personal) y ejecuta automáticamente un SELECT sobre Tab_empleado con todos los empleados vigentes.
3. Presenta TBL-25 (Código, Nombre Completo, DNI, Cargo, Rol, Acciones) ordenado por código ascendente. Si Tab_empleado está vacía, muestra MSG-90 en el área de TBL-25.
4. El actor puede ingresar en INP-55 (Campo de Búsqueda de Empleados) nombre completo, DNI o cargo y presionar BTN-13 (Buscar Empleado).
5. El sistema ejecuta un SELECT filtrado por coincidencia parcial en nombre completo, DNI y cargo y actualiza TBL-25; si no hay resultados, muestra MSG-91.
6. El actor presiona BTN-42 (Ver Detalle de Empleado) en la fila del empleado.
7. El sistema consulta Tab_empleado por código exacto y abre MOD-08 (Modal de Detalle del Empleado) en solo lectura: Código, Nombre Completo, DNI, Dirección, Teléfono, Cargo, Sueldo y Rol asignado.
8. El actor revisa los datos y presiona BTN-15 (Cerrar) para volver a TBL-25.

**Flujos alternativos:**
- Limpiar filtro: BTN-16 (Limpiar Filtro de Empleados) vacía INP-55, vuelve a ejecutar el SELECT general y actualiza TBL-25 con todos los empleados.

**Reglas y mensajes:**
- MSG-90: «No se encontraron empleados registrados en el sistema. Puede iniciar el registro de un nuevo empleado.»
- MSG-91: «No se encontraron empleados que coincidan con el criterio de búsqueda ingresado. Verifique el dato e intente nuevamente.»

**Postcondición:** El actor visualiza el listado completo o filtrado y el detalle de cada empleado (incluidos sueldo y rol), fiel y en tiempo real respecto a Tab_empleado. Operación solo lectura (SELECT), sin modificar las tablas. La conexión con db_siger permanece abierta para encadenar actualización o eliminación.

**Datos y controles:** Tab_empleado (SELECT). INT-028 Gestión de Personal · INP-55 Búsqueda por nombre completo, DNI o cargo · BTN-13 Buscar · BTN-42 Ver Detalle · BTN-15 Cerrar MOD-08 · BTN-16 Limpiar Filtro · TBL-25 (Código, Nombre Completo, DNI, Cargo, Rol, Acciones) · MOD-08 Modal de detalle (solo lectura) · MSG-90, MSG-91.

## ILA-0029 — Actualizar Empleado

- **Versión / fecha:** 01.00 · 23/06/2026 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0007 · **Especificación:** ESP-DDDD (sin asignar en el documento) · **Artefactos:** INT-029, CCI-01

**Precondición:** El actor inició sesión con un perfil con permisos administrativos de escritura sobre el módulo de Gestión de Personal. db_siger activa y Tab_empleado operativa y sin bloqueos para SELECT/UPDATE. Existe al menos un empleado en Tab_empleado y el actor lo seleccionó desde TBL-25. Son actualizables dirección, teléfono, cargo y sueldo; nombre completo y DNI (datos de identidad) se presentan en solo lectura.

**Flujo principal:**
1. El actor accede al módulo Gestión de Personal desde el menú principal.
2. El sistema carga INT-029 (Pantalla de Gestión de Personal) y muestra en TBL-25 el resultado de un SELECT sobre Tab_empleado.
3. El actor localiza al empleado con INP-55 (Campo de Búsqueda) y BTN-13 (Buscar Empleado), o desplazándose por TBL-25.
4. El actor presiona BTN-43 (Editar Empleado) en la fila del empleado.
5. El sistema consulta Tab_empleado por el código del empleado y recupera sus atributos actuales.
6. El sistema abre MOD-09 (Modal de Edición de Empleado) precargado: INP-49 (Nombre Completo) e INP-50 (DNI) en solo lectura; INP-51 (Dirección), INP-52 (Teléfono), INP-53 (Cargo) e INP-54 (Sueldo) editables.
7. SEL-16 (Rol) se muestra en solo lectura: el cambio de rol implica cambio de perfil de permisos y se gestiona en EDU-0008 – Gestión de Permisos.
8. El actor modifica los campos que correspondan.
9. El actor presiona BTN-01 (Guardar).
10. El sistema verifica que INP-51, INP-52, INP-53 e INP-54 no estén vacíos; si alguno lo está, muestra MSG-85 resaltando el campo y suspende el proceso.
11. El sistema verifica que INP-54 sea un número positivo mayor que cero; si no, muestra MSG-87 y suspende el proceso.
12. Superadas las validaciones, ejecuta UPDATE sobre Tab_empleado con dirección, teléfono, cargo y sueldo.
13. Cierra MOD-09 y actualiza automáticamente la fila en TBL-25 sin recarga manual.
14. Muestra MSG-92 como confirmación.

**Flujos alternativos:**
- BTN-02 (Cancelar) en MOD-09 antes de BTN-01: descarta las modificaciones, cierra MOD-09 sin UPDATE y regresa a TBL-25 sin alteraciones.

**Reglas y mensajes:**
- MSG-85: "El campo [nombre del campo] es obligatorio. Por favor, complételo para continuar."
- MSG-87: "El sueldo ingresado debe ser un valor numérico positivo mayor que cero. Por favor, corrija el dato para continuar."
- MSG-92: "Los datos del empleado han sido actualizados exitosamente."

**Postcondición:** Dirección, teléfono, cargo y sueldo persistidos en Tab_empleado; nombre completo, DNI y rol inalterados (el rol solo se gestiona en Gestión de Permisos, EDU-0008). TBL-25 refleja los datos actualizados de inmediato. Las validaciones se ejecutan antes del UPDATE. La conexión con db_siger permanece abierta.

**Datos y controles:** Tab_empleado (UPDATE). INT-029 Pantalla de Gestión de Personal · INP-49 Nombre completo (solo lectura) · INP-50 DNI (solo lectura) · INP-51 Dirección · INP-52 Teléfono · INP-53 Cargo · INP-54 Sueldo (numérico, > 0) · INP-55 Criterio de búsqueda · SEL-16 Rol (solo lectura) · BTN-01 Guardar · BTN-02 Cancelar · BTN-13 Buscar · BTN-43 Editar Empleado · TBL-25 Lista de empleados · MOD-09 Modal de edición · MSG-85 / MSG-87 errores · MSG-92 confirmación.

## ILA-0030 — Eliminar Empleado

- **Versión / fecha:** 01.00 · 23/06/2026 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0007 · **Especificación:** ESP-DDDD (sin asignar en el documento) · **Artefactos:** INT-030, CCI-01

**Precondición:** El actor inició sesión con un perfil con permisos administrativos de eliminación sobre el módulo de Gestión de Personal. db_siger activa para verificar integridad referencial (SELECT) y eliminar (DELETE) de forma atómica sin dejar referencias huérfanas; Tab_empleado operativa y sin bloqueos. Existe al menos un empleado y el actor lo seleccionó en TBL-25. El empleado ya no debe formar parte activa del negocio: la eliminación es definitiva e irreversible; para empleados en actividad corresponde actualizar sus datos.

**Flujo principal:**
1. El actor accede al módulo Gestión de Personal desde el menú principal.
2. El sistema carga INT-030 (Pantalla de Gestión de Personal) y muestra en TBL-25 el resultado de un SELECT sobre Tab_empleado.
3. El actor localiza al empleado con INP-55 y BTN-13 (Buscar Empleado), o desplazándose por TBL-25.
4. El actor presiona BTN-44 (Eliminar Empleado) en la fila del empleado.
5. El sistema abre MOD-10 (Modal de Confirmación de Eliminación de Empleado) con nombre completo y DNI, y LBL-17 con la advertencia de irreversibilidad.
6. El actor lee la advertencia y decide si continuar.
7. El actor presiona BTN-45 (Confirmar Eliminación de Empleado).
8. El sistema ejecuta DELETE sobre Tab_empleado, eliminando permanentemente el registro.
9. Cierra MOD-10 y quita la fila de TBL-25 sin recarga manual.
10. Muestra MSG-93.

**Flujos alternativos:**
- BTN-15 (Cerrar) o BTN-02 (Cancelar) en MOD-10 antes de BTN-45: cierra el modal sin DELETE y regresa a TBL-25 con el listado intacto.

**Reglas y mensajes:**
- LBL-17: "¿Está seguro de que desea eliminar el registro del empleado [Nombre Completo] con DNI [DNI]? Esta acción es permanente e irreversible. El registro eliminado no podrá recuperarse y deberá ser creado nuevamente si se requiere en el futuro."
- MSG-93: "El registro del empleado ha sido eliminado exitosamente del sistema. Esta acción no puede revertirse."

**Postcondición:** El registro ya no existe en Tab_empleado (no recuperable desde la interfaz). TBL-25 de INT-030 refleja el listado sin el registro. La eliminación solo ocurre tras confirmación explícita con BTN-45. La conexión con db_siger se cierra de forma controlada al terminar (transacción terminal de alta criticidad).

**Datos y controles:** Tab_empleado (DELETE). INT-030 Pantalla de Gestión de Personal · INP-55 Criterio de búsqueda (nombre, DNI o cargo) · BTN-02 Cancelar · BTN-13 Buscar · BTN-44 Eliminar Empleado · BTN-45 Confirmar Eliminación · TBL-25 Lista de empleados · MOD-10 Modal de confirmación · LBL-17 Advertencia · MSG-93 confirmación. (BTN-15 Cerrar se usa en el flujo alternativo pero no figura en el Comentario.)

## ILA-0044 — Registrar sueldo base de empleado

- **Versión / fecha:** 01.00 · 28/06/26 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0011 · **Especificación:** ESP-DDDD (sin asignar) · **Artefactos:** INT-044, CCI-01

**Precondición:** El actor inició sesión con el perfil de Gerente (información salarial confidencial; otros perfiles no deben acceder). db_siger activa; Tab_sueldo_empleado disponible (de ella dependen las validaciones al registrar pagos, ILA-0010). El empleado debe existir en Tab_empleado (EDU-0007). No debe existir un sueldo base vigente para el mismo empleado en Tab_sueldo_empleado (evita ambigüedad en la remuneración vigente y en la nómina).

**Flujo principal:**
1. El actor (Gerente) accede a INT-044 (Gestión de Sueldos).
2. El sistema muestra el formulario con SEL-26 (Empleado), INP-54 (Monto del sueldo) e INP-71 (Fecha de vigencia) y carga en SEL-26 los empleados activos de Tab_empleado.
3. El actor selecciona el empleado, ingresa el monto y la fecha de vigencia.
4. El actor presiona BTN-01 (Guardar).
5. El sistema valida que Empleado, Monto y Fecha de vigencia no estén vacíos; si alguno lo está muestra MSG-122 y detiene el proceso.
6. Valida que el monto sea numérico mayor a cero; si no, MSG-123 y detiene.
7. Valida que el empleado no tenga un sueldo base vigente; si lo tiene, MSG-124 y detiene.
8. Inserta en Tab_sueldo_empleado empleado, monto y fecha de vigencia.
9. Actualiza TBL-33 con el nuevo registro.
10. Muestra MSG-125.

**Flujos alternativos:**
- BTN-02 (Cancelar): descarta los datos del formulario y retorna a la vista principal de INT-044 sin insertar nada en db_siger.

**Reglas y mensajes:**
- MSG-122: «El campo [nombre del campo] es obligatorio. Por favor, complételo para continuar.»
- MSG-123: «El monto ingresado no es válido. Debe ser un valor numérico mayor a cero.»
- MSG-124: «El empleado seleccionado ya cuenta con un sueldo base vigente. Utilice la opción Actualizar para modificarlo.»
- MSG-125: «El sueldo base del empleado ha sido registrado exitosamente.»

**Postcondición:** El sueldo base queda persistido en Tab_sueldo_empleado, vinculado por clave foránea a Tab_empleado. TBL-33 lo refleja de inmediato. Cada empleado tiene un único sueldo base vigente. La conexión con db_siger permanece abierta.

**Datos y controles:** Tab_sueldo_empleado (INSERT), Tab_empleado (SELECT, validación de existencia). INT-044 Pantalla de Gestión de Sueldos · SEL-26 Selector de Empleado (desde Tab_empleado) · INP-54 Monto del sueldo base · INP-71 Fecha de vigencia · BTN-01 Guardar · BTN-02 Cancelar · BTN-98 Nuevo Sueldo · TBL-33 Sueldos base por empleado (Empleado, Monto, Fecha de vigencia, Acciones) · MSG-122 Campo obligatorio vacío · MSG-123 Monto inválido · MSG-124 Sueldo vigente duplicado · MSG-125 Registro exitoso.

## ILA-0045 — Consultar historial de pagos por empleado y período

- **Versión / fecha:** 01.00 · 28/06/26 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0011 · **Especificación:** ESP-DDDD (sin asignar) · **Artefactos:** INT-045, CCI-01

**Precondición:** El actor inició sesión con el perfil de Gerente. db_siger activa; Tab_pago_sueldo disponible (fuente única de pagos y de los filtros) y Tab_empleado disponible para poblar el filtro por empleado. Pueden existir o no pagos para el empleado/período; si no hay coincidencias se informa explícitamente en lugar de mostrar un listado vacío sin contexto.

**Flujo principal:**
1. El actor (Gerente) accede a INT-045, sección Historial de Pagos.
2. El sistema recupera de Tab_pago_sueldo todos los pagos y los muestra por defecto en TBL-34.
3. Muestra SEL-26 (filtro de empleado) y SEL-14 (filtro de período).
4. El actor selecciona opcionalmente un empleado y/o un rango de fechas.
5. El actor presiona BTN-13 (Buscar).
6. Si se seleccionó un período, valida que la fecha inicial no sea posterior a la final; si no es válido muestra MSG-113 (reutilizado de ILA-0002) y detiene.
7. Construye y ejecuta el SELECT sobre Tab_pago_sueldo con los filtros.
8. Si no hay coincidencias, muestra MSG-114 y TBL-34 vacía.
9. Si hay registros, actualiza TBL-34 con Empleado, Monto, Fecha de pago y Acciones.

**Flujos alternativos:**
- BTN-16 (Limpiar filtros): descarta los criterios de SEL-26 y SEL-14 y restaura en TBL-34 el listado completo sin filtros.

**Reglas y mensajes:**
- MSG-113: «El periodo seleccionado no es válido. La fecha inicial no puede ser posterior a la fecha final.»
- MSG-114: «No se encontraron pagos registrados para los criterios seleccionados.»

**Postcondición:** TBL-34 refleja exactamente los pagos que cumplen los criterios, conforme a db_siger. Los filtros permanecen visibles tras la consulta. No se modifica Tab_pago_sueldo (solo lectura). La conexión con db_siger permanece abierta.

**Datos y controles:** Tab_pago_sueldo (SELECT). INT-045 Pantalla de Gestión de Sueldos · SEL-26 Selector de Empleado (reutilizado como filtro) · SEL-14 Selector de rango de período (reutilizado de gastos operativos, EDU-0010) · BTN-13 Buscar · BTN-16 Limpiar filtros · TBL-34 Historial de pagos (Empleado, Monto, Fecha de pago, Acciones) · MSG-113 Rango inválido · MSG-114 Sin resultados.

## ILA-0046 — Actualizar sueldo de empleado

- **Versión / fecha:** 01.00 · 28/06/26 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0011 · **Especificación:** ESP-DDDD (sin asignar) · **Artefactos:** INT-046, CCI-01

**Precondición:** El actor inició sesión con el perfil de Gerente (la modificación de una remuneración corresponde exclusivamente a ese rol). db_siger activa; Tab_sueldo_empleado disponible. Debe existir el registro de sueldo base del empleado a modificar.

**Flujo principal:**
1. El actor (Gerente) accede a INT-046 y visualiza los sueldos en TBL-33 (según ILA-0006).
2. Presiona BTN-03 (Editar) en la fila del empleado.
3. El sistema recupera de Tab_sueldo_empleado el monto y la fecha de vigencia.
4. Muestra MOD-20 (modal de edición) precargando SEL-26 (empleado, no editable), INP-54 (Monto) e INP-71 (Fecha de vigencia).
5. El actor modifica el monto y presiona BTN-01 (Guardar) en MOD-20.
6. Valida que Monto y Fecha de vigencia no estén vacíos; si no, MSG-122 (reutilizado de ILA-0006).
7. Valida monto numérico mayor a cero; si no, MSG-123 (reutilizado de ILA-0006).
8. Valida que el registro aún exista; si no, MSG-115 y cierra MOD-20 sin actualizar.
9. Ejecuta UPDATE sobre Tab_sueldo_empleado (monto y/o fecha de vigencia).
10. Actualiza TBL-33 y muestra MSG-116.

**Flujos alternativos:**
- BTN-02 (Cancelar) en MOD-20: cierra el modal sin persistir cambios, conservando los valores originales.

**Reglas y mensajes:**
- MSG-122: «El campo [nombre del campo] es obligatorio. Por favor, complételo para continuar.»
- MSG-123: «El monto ingresado no es válido. Debe ser un valor numérico mayor a cero.»
- MSG-115: «El registro de sueldo que intenta actualizar ya no existe. Puede haber sido eliminado previamente.»
- MSG-116: «El sueldo del empleado ha sido actualizado exitosamente.»

**Postcondición:** El nuevo monto queda persistido en Tab_sueldo_empleado sustituyendo el anterior. TBL-33 de INT-046 refleja los valores de inmediato. La validación de existencia evita que pagos futuros (ILA-0010) se registren contra un sueldo incorrecto o inexistente. La conexión con db_siger permanece abierta.

**Datos y controles:** Tab_sueldo_empleado (UPDATE). INT-046 Pantalla de Gestión de Sueldos (reutilizada) · MOD-20 Modal de edición de sueldo base · SEL-26, INP-54, INP-71 (sin descripción en el Comentario) · BTN-01 Guardar · BTN-02 Cancelar · BTN-03 Editar (reutilizado de gastos operativos) · TBL-33 Sueldos base por empleado · MSG-122 · MSG-123 · MSG-115 Registro inexistente · MSG-116 Actualización exitosa.
- Nota: la ILA cita ILA-0006 e ILA-0010 como origen de TBL-33/mensajes y de pagos; la ESP corrige pagos a ILA-0048.

## ILA-0047 — Eliminar registro de sueldo de empleado

- **Versión / fecha:** 01.00 · 28/06/26 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0011 · **Especificación:** ESP-DDDD (sin asignar) · **Artefactos:** INT-0047, CCI-01

**Precondición:** El actor inició sesión con el perfil de Gerente (operación irreversible sobre información salarial). db_siger activa, sin dejar transacciones pendientes; Tab_sueldo_empleado disponible. El registro debe existir y corresponder a un empleado que ya no forma parte del negocio; si ya no existe al confirmar, el sistema debe informarlo en lugar de generar un error silencioso.

**Flujo principal:**
1. El actor (Gerente) visualiza los sueldos en TBL-33.
2. Presiona BTN-04 (Eliminar) en la fila del sueldo.
3. El sistema muestra MOD-21 (modal de confirmación) con MG-126.
4. El actor presiona BTN-20 (Confirmar) en MOD-21.
5. Valida que el registro aún exista; si no, muestra MG-127 y actualiza TBL-33 sin otra operación.
6. Ejecuta DELETE definitivo sobre Tab_sueldo_empleado.
7. Actualiza TBL-33 removiendo el registro.
8. Muestra MG-128.
9. Cierra la conexión con db_siger.

**Flujos alternativos:**
- BTN-02 (Cancelar) en MOD-21: cierra el modal sin eliminar; el registro se conserva.

**Reglas y mensajes:**
- MG-126: «¿Está seguro de eliminar el registro de sueldo de este empleado? Esta acción no se puede deshacer.»
- MG-127: «El registro ya no existe o fue eliminado previamente.»
- MG-128: «El registro de sueldo ha sido eliminado exitosamente.»

**Postcondición:** El registro deja de existir permanentemente en Tab_sueldo_empleado, sin recuperación por el sistema (la confirmación previa es indispensable). TBL-33 de INT-011 refleja la ausencia de inmediato. La validación de existencia evita inconsistencias por eliminación concurrente. La conexión con db_siger se cierra (transacción terminal de alta criticidad).

**Datos y controles:** Tab_sueldo_empleado (DELETE). INT-0047 (sin descripción) · MOD-21 Modal de confirmación de eliminación de sueldo · BTN-04 Eliminar · BTN-20 Confirmar Eliminación · BTN-02 Cancelar · TBL-33 Sueldos base por empleado · MG-126 Confirmación previa · MG-127 Registro inexistente · MG-128 Eliminación exitosa.
- Nota: los mensajes usan prefijo «MG-» (la ESP indica que son MSG-126/127/128); la postcondición cita INT-011 y los artefactos INT-0047.

## ILA-0048 — Registrar pago de sueldo

- **Versión / fecha:** 01.00 · 28/06/26 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0011 · **Especificación:** ESP-DDDD (sin asignar) · **Artefactos:** INT-048, CCI-01

**Precondición:** El actor inició sesión con el perfil de Gerente (movimiento financiero sensible). db_siger activa; Tab_pago_sueldo disponible (de ella depende el historial consultable en ILA-0007). Debe existir un sueldo base vigente para el empleado en Tab_sueldo_empleado, como referencia salarial válida del pago.

**Flujo principal:**
1. El actor (Gerente) accede a INT-048, sección Registrar Pago.
2. El sistema muestra SEL-26 (Empleado), INP-72 (Monto del pago) e INP-73 (Fecha del pago) y carga en SEL-26 los empleados con sueldo base vigente (Tab_empleado + Tab_sueldo_empleado).
3. El actor selecciona el empleado; el sistema muestra en LBL-32 su sueldo base vigente como referencia.
4. El actor ingresa el monto pagado y la fecha del pago.
5. Presiona BTN-01 (Guardar).
6. Valida que Empleado, Monto y Fecha de pago no estén vacíos; si no, MSG-129 y detiene.
7. Valida monto numérico mayor a cero; si no, MSG-130 y detiene.
8. Valida que la fecha de pago no sea posterior a la fecha actual; si no, MSG-131 y detiene.
9. Inserta en Tab_pago_sueldo empleado, monto y fecha de pago.
10. Actualiza TBL-02 con el nuevo pago y muestra MSG-132.

**Flujos alternativos:**
- BTN-02 (Cancelar): descarta los datos y retorna a la vista principal de INT-048 sin insertar.

**Reglas y mensajes:**
- MSG-129: «El campo [nombre del campo] es obligatorio. Por favor, complételo para continuar.»
- MSG-130: «El monto ingresado no es válido. Debe ser un valor numérico mayor a cero.»
- MSG-131: «La fecha de pago no es válida. Verifique que no corresponda a una fecha futura.»
- MSG-132: «El pago del sueldo ha sido registrado exitosamente.»

**Postcondición:** El pago queda persistido en Tab_pago_sueldo vinculado al empleado, con monto y fecha. TBL-02 de INT-048 lo refleja de inmediato (consistente con lo consultable en ILA-0007). Cada pago queda referenciado a una remuneración válida (trazabilidad). La conexión con db_siger permanece abierta.

**Datos y controles:** Tab_pago_sueldo (INSERT); Tab_sueldo_empleado y Tab_empleado (SELECT, validación de existencia). INT-048 Pantalla de Gestión de Sueldos · SEL-26 Selector de Empleado · INP-72 Monto del pago · INP-73 Fecha del pago · LBL-32 Sueldo base vigente (referencia) · BTN-01 Guardar · BTN-02 Cancelar · TBL-02 Historial de pagos · MSG-129 Campo obligatorio · MSG-130 Monto inválido · MSG-131 Fecha inválida · MSG-132 Pago registrado.
- Nota: la ILA cita ILA-0007 para el historial (en la ESP: ILA-0045) y TBL-02 (la ESP corrige a TBL-34).
