# Especificaciones — MOD-01 Seguridad y Permisos

> Snapshot del Drive extraído el 2026-11-29. Fuente: carpeta «Elicitación de Requisitos». Se transcribe solo la última versión de cada documento. Ver [README](../README.md).

## ESP-0031 — Registrar Perfil de Permisos

- **Versión / fecha:** 1.0.0 · 15/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0031 · **Artefactos:** INT-031, TBL-26, BTN-46, INP-56, SEL-17, INP-57, CHK-01, BTN-01, BTN-02, MSG-94, MSG-95, MSG-96, MSG-97, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «GestionPermisos»: «El actor no cuenta con los permisos administrativos necesarios para registrar perfiles de permisos.»
- Conexión: «Sin conexión con la base de datos db_siger.»
- Tablas Tab_perfil_permiso y Tab_modulo: «Las tablas requeridas no están inicializadas u operativas.»
- Bloqueo de escritura en Tab_perfil_permiso: «La tabla Tab_perfil_permiso se encuentra bloqueada. Intente nuevamente.»
- Tab_modulo sin registros: «No existen módulos registrados en el catálogo del sistema.»
- Catálogo de roles (Gerente, Vendedor, Mecánico) no cargado: «El catálogo de roles no está disponible o desactualizado.»

**Procedimiento:**
1. El actor accede a Gestión de Permisos; se renderiza INT-031 y TBL-26 carga Tab_perfil_permiso (código, nombre, rol, módulos habilitados, acciones).
2. BTN-46: habilita INP-56, SEL-17 e INP-57 y carga CHK-01 con los módulos de Tab_modulo, todos desactivados.
3. Regla financiera: si el rol de SEL-17 es distinto de «Gerente», CHK-01 deshabilita Costos, Ganancias y Planillas; si es Gerente, las habilita.
4. BTN-01: nombre vacío o rol nulo → MSG-94 «El campo [nombre del campo] es obligatorio. Por favor, complételo para continuar.»
5. Ningún módulo seleccionado → MSG-95 «Debe habilitar al menos un módulo para el perfil de permisos. Un perfil sin módulos asignados no puede ser registrado.»
6. Nombre ya existente → MSG-96 «Ya existe un perfil de permisos registrado con el nombre ingresado. Por favor, utilice un nombre diferente para evitar la duplicidad en el catálogo.»
7. Rol distinto de Gerente con algún módulo financiero seleccionado → «Los módulos financieros solo pueden habilitarse para el rol Gerente.»
8. En una transacción inserta en Tab_perfil_permiso nombre, rol, descripción y módulos habilitados y confirma.
9. Agrega la fila a TBL-26, muestra MSG-97 «El perfil de permisos ha sido registrado exitosamente en el sistema.», limpia el formulario y desactiva CHK-01.
10. Alternativo BTN-02: descarta los cambios, deshabilita el formulario y retorna a TBL-26.

**Postcondición:** Perfil persistido con nombre, rol, descripción y módulos; ningún perfil distinto de Gerente con Costos, Ganancias o Planillas; sin nombres duplicados; TBL-26 actualizado sin recarga; formulario y CHK-01 limpios; conexión disponible.

**Notas:** Exige unicidad de nombre, al menos un módulo y la restricción financiera antes del INSERT, dentro de una transacción atómica. Cualquier fallo de validación detiene el flujo sin INSERT. Tablas: Tab_perfil_permiso (INSERT), Tab_modulo (SELECT).

## ESP-0032 — Consultar Perfil de Permisos

- **Versión / fecha:** 1.0.0 · 15/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0032 · **Artefactos:** INT-032, TBL-26, INP-58, BTN-13, BTN-47, BTN-16, BTN-15, MOD-11, MSG-98, MSG-99, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «ConsultaPermisos»: «El actor no cuenta con permisos de lectura sobre el módulo de Gestión de Permisos.»
- Conexión: «Sin conexión con la base de datos db_siger.»
- Tablas Tab_perfil_permiso y Tab_modulo: «Las tablas requeridas no están inicializadas u operativas.»

**Procedimiento:**
1. El actor accede a Gestión de Permisos; se renderiza INT-032 y se consultan todos los perfiles ordenados por código ascendente; si no hay ninguno → MSG-98 «No se encontraron perfiles de permisos registrados en el sistema. Puede iniciar el registro de un nuevo perfil.»; TBL-26 se carga con código, nombre, rol, módulos habilitados y acciones.
2. BTN-13: si INP-58 está vacío → «Debe ingresar un criterio de búsqueda válido.» y se detiene.
3. Filtra por nombrePerfil y rolAsociado; si no hay coincidencias → MSG-99 «No se encontraron perfiles que coincidan con el criterio de búsqueda ingresado. Verifique el dato e intente nuevamente.»; recarga TBL-26.
4. BTN-47: obtiene el perfil por código y las descripciones de sus módulos en Tab_modulo; carga MOD-11 en modo solo lectura (código, nombre, rol, descripción, módulos) y resalta Costos, Ganancias y Planillas.
5. BTN-15: cierra MOD-11 y retorna a TBL-26.
6. Alternativo BTN-16: limpia INP-58, vuelve a consultar todos los perfiles por código ascendente y recarga TBL-26.

**Postcondición:** Solo se ejecutaron SELECT sobre Tab_perfil_permiso y Tab_modulo; ambas tablas intactas; TBL-26 y MOD-11 consistentes con el estado de la base de datos y el perfil seleccionado; conexión disponible.

**Notas:** Proceso estrictamente de lectura. Búsqueda por coincidencia parcial en nombre de perfil o rol. MOD-11 resalta los módulos financieros restringidos para facilitar la auditoría; la edición se realiza mediante ESP-0033. Tablas: Tab_perfil_permiso (SELECT), Tab_modulo (SELECT).

## ESP-0033 — Actualizar Perfil de Permisos

- **Versión / fecha:** 1.0.0 · 15/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0033 · **Artefactos:** INT-033, TBL-26, INP-58, BTN-13, BTN-48, MOD-12, INP-56, INP-57, SEL-17, CHK-01, BTN-01, BTN-02, MSG-94, MSG-95, MSG-96, MSG-100, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «GestionPermisos»: «El actor no cuenta con los permisos administrativos necesarios para modificar perfiles de permisos.»
- Conexión: «Sin conexión con la base de datos db_siger.»
- Tablas Tab_perfil_permiso y Tab_modulo: «Las tablas requeridas no están inicializadas u operativas.»
- Bloqueo de escritura en Tab_perfil_permiso: «La tabla Tab_perfil_permiso se encuentra bloqueada. Intente nuevamente.»
- Perfil seleccionado en TBL-26: «Debe seleccionar un perfil de la lista antes de editar.»

**Procedimiento:**
1. El actor accede a Gestión de Permisos; se renderiza INT-033 y TBL-26 carga todos los perfiles.
2. BTN-13: filtra con INP-58 por nombrePerfil y rolAsociado y recarga TBL-26.
3. BTN-48: obtiene el perfil por código y los módulos con su estado; carga MOD-12 con INP-56, INP-57 y CHK-01 editables y SEL-17 en solo lectura.
4. Regla financiera sobre el estado precargado: rol distinto de «Gerente» → CHK-01 deshabilita Costos, Ganancias y Planillas; Gerente → las habilita.
5. BTN-01: nombre vacío → MSG-94 «El campo Nombre del Perfil es obligatorio. Por favor, complételo para continuar.»
6. Ningún módulo seleccionado → MSG-95 «Debe habilitar al menos un módulo para el perfil de permisos. Un perfil sin módulos asignados no puede ser guardado.»
7. Si el nombre cambió y existe en otro perfil (excluyendo el actual) → MSG-96 «Ya existe un perfil de permisos registrado con el nombre ingresado. Por favor, utilice un nombre diferente para evitar la duplicidad en el catálogo.»
8. Rol distinto de Gerente con algún módulo financiero seleccionado → «Los módulos financieros solo pueden habilitarse para el rol Gerente.»
9. En una transacción actualiza nombre, descripción y módulos habilitados (rol inalterado) y confirma.
10. Cierra MOD-12, actualiza la fila en TBL-26 y muestra MSG-100 «El perfil de permisos ha sido actualizado exitosamente. Los cambios serán aplicados a todos los usuarios asociados a este rol.»
11. Alternativo BTN-02: descarta los cambios, cierra MOD-12 y retorna a TBL-26.

**Postcondición:** Nombre, descripción y módulos persistidos; rol sin cambios; ningún perfil distinto de Gerente con acceso financiero; TBL-26 actualizado sin recarga; MOD-12 cerrado; conexión disponible.

**Notas:** Editables: nombre, descripción y módulos; el rol (SEL-17) es solo lectura porque un cambio de rol implica crear un nuevo perfil. La restricción financiera se reaplica sobre el estado precargado en cada edición. Regla de cierre: solo se persiste con nombre obligatorio y único, al menos un módulo y respeto de la restricción financiera; cualquier fallo detiene el flujo sin UPDATE. Tablas: Tab_perfil_permiso (UPDATE), Tab_modulo (SELECT).

## ESP-0034 — Eliminar Perfil de Permisos

- **Versión / fecha:** 1.0.0 · 15/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0034 · **Artefactos:** INT-034, TBL-26, INP-58, BTN-13, BTN-49, BTN-50, BTN-15, BTN-02, MOD-13, LBL-18, MSG-101, MSG-102, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «EliminacionPermisos»: «El actor no cuenta con los permisos administrativos de eliminación necesarios.»
- Conexión: «Sin conexión con la base de datos db_siger.»
- Tablas Tab_perfil_permiso y Tab_usuario: «Las tablas requeridas no están inicializadas u operativas.»
- Bloqueo de escritura en Tab_perfil_permiso: «La tabla Tab_perfil_permiso se encuentra bloqueada. Intente nuevamente.»
- Perfil seleccionado en TBL-26: «Debe seleccionar un perfil de la lista antes de eliminar.»

**Procedimiento:**
1. El actor accede a Gestión de Permisos; se renderiza INT-034 y TBL-26 carga todos los perfiles.
2. BTN-13: filtra con INP-58 por nombrePerfil y rolAsociado y recarga TBL-26.
3. BTN-49: obtiene el perfil por código y cuenta los usuarios activos del rol en Tab_usuario; si hay > 0 → MSG-101 «No es posible eliminar el perfil de permisos seleccionado porque existen usuarios activos asociados a este rol en el sistema. Por favor, reasigne dichos usuarios a otro perfil o desactívelos antes de proceder con la eliminación.» y se detiene.
4. Abre MOD-13 con nombre y rol y muestra LBL-18 «¿Está seguro de que desea eliminar el perfil de permisos <nombrePerfil> asociado al rol <rolAsociado>? Esta acción es permanente e irreversible. El perfil eliminado no podrá recuperarse y deberá ser creado nuevamente si se requiere en el futuro.»
5. BTN-50: vuelve a contar usuarios activos del rol (condición de carrera); si hay > 0 → MSG-101 «No es posible eliminar el perfil: se detectaron usuarios activos asociados al rol durante la confirmación.», cierra MOD-13 y se detiene.
6. En una transacción elimina el perfil de Tab_perfil_permiso y confirma.
7. Cierra MOD-13, quita la fila de TBL-26 y muestra MSG-102 «El perfil de permisos ha sido eliminado exitosamente del sistema. Esta acción no puede revertirse.»
8. Alternativo BTN-15 o BTN-02: cierra MOD-13 y retorna a TBL-26; el perfil permanece intacto.

**Postcondición:** El perfil ya no existe en Tab_perfil_permiso; ningún usuario queda sin perfil asignado; TBL-26 actualizado sin recarga; MOD-13 cerrado; la conexión de la operación terminal se cierra de forma controlada.

**Notas:** La eliminación se bloquea preventivamente con MSG-101 antes de abrir el modal si el rol tiene usuarios activos, y se re-verifica al confirmar con BTN-50 para cubrir la condición de carrera. Cerrar o cancelar antes preserva el registro. Tablas: Tab_perfil_permiso (DELETE), Tab_usuario (SELECT).

## ESP-0066 — Inicio de Sesión y Restricción de Acceso por Perfil

- **Versión / fecha:** 1.0.0 · 15/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0066 · **Artefactos:** INT-066, INP-82, INP-83, BTN-83, BTN-84, MSG-162, MSG-163, MSG-164, CCI-01

**Precondición (validaciones):**
- Conexión: «Sin conexión con la base de datos db_siger.» · Tablas Tab_USR, Tab_PRF: «Las tablas requeridas no están inicializadas u operativas.»
- Existen perfiles en Tab_PRF: «No existen perfiles configurados en Tab_PRF.»

**Procedimiento:**
1. El actor accede a «Inicio de Sesión»; se renderiza INT-066.
2. Lee usuario (INP-82) y contraseña (INP-83); clic en BTN-83. Si alguno está vacío → MSG-162.
3. Valida credenciales en Tab_USR; si el usuario no existe, la contraseña no coincide o el estado no es «Activo» → MSG-163.
4. Obtiene el perfil de Tab_PRF y genera la sesión.
5. Construye el menú según el perfil; si es «Operario», oculta el módulo «Financiero».
6. Actualiza en Tab_USR la fecha/hora de último acceso.
7. Muestra MSG-164 con el nombre del usuario y redirige al panel principal del perfil.
8. Alternativo BTN-84: redirige al módulo de recuperación de contraseña.

**Postcondición:** Sesión activa vinculada al usuario y su perfil; Tab_USR refleja el último acceso; menú según perfil, con el módulo financiero inaccesible para perfiles distintos de «Administrador»; conexión de vuelta al pool.

**Notas:** Sin inserciones: SELECT sobre Tab_USR y Tab_PRF y un único UPDATE (último acceso). La restricción del módulo financiero se resuelve en la construcción del menú, no con un permiso adicional en BD: con perfil «Operario» el módulo no se renderiza ni es accesible por navegación directa. BTN-84 no genera sesión. Tab_USR (UPDATE), Tab_PRF (SELECT).

## ESP-0067 — Registro y Consulta de Cuentas de Usuario

- **Versión / fecha:** 1.0.0 · 15/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0067 · **Artefactos:** INT-067, SEL-41, SEL-37, BTN-13, INP-84, INP-85, INP-86, INP-87, BTN-85, BTN-86, TBL-44, MSG-152, MSG-153, MSG-154, MSG-155, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «GestionUsuarios»: «El actor no cuenta con los permisos necesarios.»
- Conexión: «Sin conexión con la base de datos db_siger.» · Tablas Tab_USR, Tab_PRF: «Las tablas requeridas no están inicializadas u operativas.»
- Existen perfiles en Tab_PRF: «No existen perfiles configurados en Tab_PRF.»

**Procedimiento:**
1. El actor accede a «Gestión de Usuarios»; se renderiza INT-067 y TBL-44 muestra todas las cuentas de Tab_USR.
2. Búsqueda opcional: criterio de SEL-41 + BTN-13 (Buscar) filtra Tab_USR y actualiza TBL-44.
3. Lee INP-84, INP-85, INP-86, INP-87 y el perfil de SEL-37; clic en BTN-85.
4. Algún campo vacío o perfil nulo → MSG-152.
5. Contraseña distinta de su confirmación → MSG-153.
6. Usuario ya existente en Tab_USR → MSG-154.
7. Encripta la contraseña; en una transacción registra en Tab_USR (nombre completo, usuario, contraseña encriptada, perfil, estado «Activo») y confirma.
8. Agrega la fila a TBL-44, muestra MSG-155, limpia el formulario y muestra TBL-44.
9. Alternativo BTN-86: descarta los cambios, limpia el formulario y retorna a la vista del módulo.

**Postcondición:** Cuenta registrada permanentemente en Tab_USR (contraseña encriptada, perfil, estado «Activo»); TBL-44 actualizada sin recargar; formulario vacío; conexión de vuelta al pool.

**Notas:** Combina lectura (listado y búsqueda) con escritura (registro). La unicidad se verifica antes de insertar; si falla no se abre transacción. Encriptación + INSERT en una transacción atómica única. Cancelar no ejecuta INSERT y deja TBL-44 intacto. Tab_USR (SELECT, INSERT), Tab_PRF (SELECT). Los textos de MSG-152..155 no se repiten en la ESP (están en la ILA).

## ESP-0068 — Consulta de Cuenta de Usuario

- **Versión / fecha:** 1.0.0 · 15/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0068 · **Artefactos:** INT-068, SEL-38, BTN-13, TBL-45, LBL-40, BTN-87, MSG-156, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «GestionUsuarios»: «El actor no cuenta con los permisos necesarios.»
- Conexión: «Sin conexión con la base de datos db_siger.» · Tabla Tab_USR: «Las tablas requeridas no están inicializadas u operativas.»
- Existen cuentas en Tab_USR: «No existen cuentas de usuario registradas en Tab_USR.»

**Procedimiento:**
1. El actor accede a «Gestión de Usuarios»; se renderiza INT-068 y TBL-45 muestra todas las cuentas de Tab_USR.
2. Criterio de SEL-38 + BTN-13 (Buscar): filtra Tab_USR; sin resultados → MSG-156; actualiza TBL-45.
3. El actor selecciona una fila de TBL-45; LBL-40 muestra su detalle.
4. Alternativo BTN-87: cierra LBL-40 y vuelve a mostrar el listado completo en TBL-45.

**Postcondición:** Tab_USR sin modificaciones (solo SELECT). TBL-45 y LBL-40 actualizados según la búsqueda; conexión de vuelta al pool.

**Notas:** Íntegramente de solo lectura, sin transacción. LBL-40 se alimenta de la fila seleccionada en TBL-45 sin consulta adicional. Cerrar Detalle no afecta el listado ni la BD.

## ESP-0069 — Actualización de Perfil y Contraseña de Cuenta de Usuario

- **Versión / fecha:** 1.0.0 · 15/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0069 · **Artefactos:** INT-069 (reutilizada de ILA-0068), SEL-39, INP-88, INP-89, BTN-88, BTN-89, BTN-90, BTN-13, TBL-45, LBL-40, MSG-157, MSG-158, MSG-159, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «GestionUsuarios»: «El actor no cuenta con los permisos necesarios.»
- Conexión: «Sin conexión con la base de datos db_siger.» · Tablas Tab_USR, Tab_PRF: «Las tablas requeridas no están inicializadas u operativas.»
- Cuenta seleccionada: «Debe seleccionar previamente una cuenta desde la consulta de usuarios (ILA-0068).»

**Procedimiento:**
1. BTN-88 habilita SEL-39 (con el perfil actual), INP-88 e INP-89.
2. Lee nuevo perfil, nueva contraseña y confirmación; clic en BTN-89.
3. Nueva contraseña no vacía y distinta de la confirmación → MSG-157.
4. Perfil nulo → MSG-158.
5. En una transacción: actualiza el perfil en Tab_USR; si hay nueva contraseña, la encripta y la actualiza; confirma.
6. Actualiza la fila en TBL-45, muestra MSG-159 y retorna a la vista de consulta.
7. Alternativo BTN-90: descarta los cambios y muestra LBL-40 con la cuenta original.

**Postcondición:** Perfil actualizado permanentemente en Tab_USR; la contraseña solo si se ingresó una nueva; el resto de datos sin cambios. TBL-45 refleja el perfil vigente; conexión de vuelta al pool.

**Notas:** Reutiliza INT-069, TBL-45 y LBL-40 de ILA-0068/ESP-0068 partiendo de una cuenta ya seleccionada. Contraseña opcional dentro de la misma transacción (vacía → solo perfil); ambas actualizaciones son atómicas. Cancelar no ejecuta UPDATE. Tab_USR (UPDATE), Tab_PRF (SELECT).

## ESP-0070 — Desactivación de Cuenta de Usuario

- **Versión / fecha:** 1.0.0 · 15/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0070 · **Artefactos:** INT-070, SEL-40, BTN-13, TBL-46, BTN-91, BTN-92, BTN-93, LBL-41, MSG-160, MSG-161, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «GestionUsuarios»: «El actor no cuenta con los permisos necesarios.»
- Conexión: «Sin conexión con la base de datos db_siger.» · Tabla Tab_USR: «Las tablas requeridas no están inicializadas u operativas.»
- Existen cuentas activas: «No existen cuentas activas disponibles para desactivar.»

**Procedimiento:**
1. El actor accede a «Gestión de Usuarios»; se renderiza INT-070.
2. Criterio de SEL-40 + BTN-13 (Buscar): busca en Tab_USR y muestra TBL-46.
3. El actor selecciona una fila y pulsa BTN-91; si es su propia cuenta o su estado no es «Activo» → MSG-160.
4. Muestra LBL-41: «¿Confirma que desea desactivar esta cuenta?»
5. BTN-92: en una transacción actualiza el estado en Tab_USR a «Inactivo» y confirma.
6. Actualiza la fila en TBL-46, muestra MSG-161, cierra LBL-41 y retorna a la vista del módulo.
7. Alternativo BTN-93: cierra LBL-41 y retorna sin cambios.

**Postcondición:** Estado «Inactivo» permanente en Tab_USR (impide futuros inicios de sesión); historial de accesos y operaciones intacto; TBL-46 actualizada; modal cerrado; conexión de vuelta al pool.

**Notas:** UPDATE de un único campo de estado; no se elimina el registro ni el historial, preservando la integridad referencial. Se impide la autodesactivación y se valida que la cuenta no esté ya inactiva antes del modal. Cancelar no ejecuta UPDATE.
