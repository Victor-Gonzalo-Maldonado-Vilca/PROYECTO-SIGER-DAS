# Ilaciones — MOD-01 Seguridad y Permisos

> Snapshot del Drive extraído el 2026-11-29. Fuente: carpeta «Elicitación de Requisitos». Se transcribe solo la última versión de cada documento. Ver [README](../README.md).

## ILA-0031 — Registrar Perfil de Permisos

- **Versión / fecha:** 01.00 · 23/06/2026 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0008 · **Especificación:** ESP-DDDD (sin asignar en el documento) · **Artefactos:** INT-031, CCI-01

**Precondición:** El actor inició sesión con un perfil con permisos administrativos de escritura sobre Gestión de Permisos (gerente o administrador). db_siger activa; Tab_perfil_permiso operativa y sin bloqueos para INSERT; Tab_modulo operativa con el catálogo completo de módulos, incluidos los financieros restringidos (costos, ganancias, planillas). No existe un perfil registrado con el mismo nombre de rol (gerente, vendedor o mecánico). El catálogo de roles está cargado para SEL-17.

**Flujo principal:**
1. El actor accede al módulo Gestión de Permisos desde el menú principal.
2. El sistema carga INT-031 (Pantalla de Gestión de Permisos) y consulta Tab_perfil_permiso.
3. Muestra TBL-26 con columnas Código, Nombre del Perfil, Rol Asociado, Módulos Habilitados y Acciones.
4. El actor presiona BTN-46 (Nuevo Perfil).
5. El sistema habilita el formulario: INP-56 (Nombre del Perfil), SEL-17 (Rol Asociado), INP-57 (Descripción del Perfil).
6. Consulta Tab_modulo y presenta CHK-01 (Lista de Módulos Habilitados) con una casilla por módulo.
7. El actor ingresa el nombre del perfil en INP-56 (p. ej. "Perfil Gerente", "Perfil Vendedor", "Perfil Mecánico").
8. Selecciona el rol en SEL-17: Gerente, Vendedor o Mecánico.
9. Ingresa en INP-57 la descripción del alcance y propósito.
10. Activa en CHK-01 los módulos a los que el perfil tendrá acceso.
11. Si el rol es distinto de "Gerente", el sistema deshabilita automáticamente las casillas de los módulos financieros (Costos, Ganancias, Planillas).
12. Si el rol es "Gerente", mantiene habilitadas todas las casillas.
13. El actor presiona BTN-01 (Guardar).
14. El sistema verifica INP-56 y SEL-17; si alguno está vacío, muestra MSG-94 resaltando el campo y suspende.
15. Verifica que haya al menos un módulo en CHK-01; si no, muestra MSG-95 y detiene.
16. Verifica en Tab_perfil_permiso que el nombre de INP-56 no esté registrado; si lo está, muestra MSG-96 y detiene.
17. Ejecuta INSERT en Tab_perfil_permiso con nombre, rol, descripción y módulos habilitados.
18. Agrega la fila a TBL-26 sin recarga manual.
19. Muestra MSG-97.
20. Limpia el formulario y desactiva todas las casillas de CHK-01.

**Flujos alternativos:**
- BTN-02 (Cancelar) antes de BTN-01: descarta los datos, deshabilita el panel de captura y regresa a TBL-26 sin escribir en db_siger.

**Reglas y mensajes:**
- Restricción financiera: solo el rol Gerente puede tener habilitados Costos, Ganancias y Planillas.
- MSG-94: "El campo [nombre del campo] es obligatorio. Por favor, complételo para continuar."
- MSG-95: "Debe habilitar al menos un módulo para el perfil de permisos. Un perfil sin módulos asignados no puede ser registrado."
- MSG-96: "Ya existe un perfil de permisos registrado con el nombre ingresado. Por favor, utilice un nombre diferente para evitar la duplicidad en el catálogo."
- MSG-97: "El perfil de permisos ha sido registrado exitosamente en el sistema."

**Postcondición:** Nuevo perfil persistido en Tab_perfil_permiso con nombre, rol, descripción y módulos habilitados. Ningún perfil de vendedor o mecánico queda con acceso financiero. TBL-26 refleja el nuevo perfil de inmediato. Las validaciones (obligatorios, módulo mínimo, unicidad) se ejecutan antes del INSERT. La conexión con db_siger permanece abierta.

**Datos y controles:** Tab_perfil_permiso (INSERT), Tab_modulo (SELECT). INT-031 Pantalla de Gestión de Permisos · INP-56 Nombre del perfil · INP-57 Descripción · SEL-17 Rol asociado (Gerente, Vendedor, Mecánico) · CHK-01 Módulos habilitados (financieros deshabilitados para roles distintos de Gerente) · BTN-46 Nuevo Perfil · BTN-01 Guardar · BTN-02 Cancelar · TBL-26 Perfiles registrados · MSG-94 a MSG-96 errores · MSG-97 confirmación.

## ILA-0032 — Consultar Perfil de Permisos

- **Versión / fecha:** 01.00 · 23/06/2026 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0008 · **Especificación:** ESP-DDDD (sin asignar en el documento) · **Artefactos:** INT-032, CCI-01

**Precondición:** El actor inició sesión con un perfil con al menos permisos de lectura sobre Gestión de Permisos. db_siger activa; Tab_perfil_permiso operativa para lectura (fuente del listado y del detalle); Tab_modulo operativa para mostrar el nombre completo de los módulos habilitados en MOD-11. Puede haber o no perfiles registrados; el sistema maneja ambos casos.

**Flujo principal:**
1. El actor accede al módulo Gestión de Permisos desde el menú principal.
2. El sistema carga INT-032 (Pantalla de Gestión de Permisos) y consulta automáticamente todos los perfiles de Tab_perfil_permiso.
3. Muestra TBL-26 (Código, Nombre del Perfil, Rol Asociado, Módulos Habilitados, Acciones) ordenado por código ascendente.
4. Si no hay registros, muestra MSG-98 en el área de TBL-26.
5. El actor puede ingresar en INP-58 (Campo de Búsqueda) un nombre de perfil o de rol.
6. Presiona BTN-13 (Buscar).
7. El sistema filtra Tab_perfil_permiso por coincidencia parcial en nombre del perfil y rol asociado.
8. Actualiza TBL-26 con los registros coincidentes.
9. Si no hay resultados, muestra MSG-99 en el área de TBL-26.
10. El actor presiona BTN-47 (Ver Detalle) en la fila del perfil.
11. El sistema consulta el perfil por su código y la descripción de cada módulo habilitado en Tab_modulo.
12. Abre MOD-11 (Modal de Detalle del Perfil de Permisos) en solo lectura con Código, Nombre, Rol, Descripción y módulos habilitados con su nombre completo.
13. Resalta en MOD-11 con un indicador diferenciado los módulos financieros restringidos (Costos, Ganancias, Planillas).
14. El actor revisa la configuración de accesos.
15. Presiona BTN-15 (Cerrar) y regresa a TBL-26.

**Flujos alternativos:**
- BTN-16 (Limpiar Filtro): limpia INP-58, repite la consulta general y recarga TBL-26 con todos los perfiles.

**Reglas y mensajes:**
- MSG-98: "No se encontraron perfiles de permisos registrados en el sistema. Puede iniciar el registro de un nuevo perfil."
- MSG-99: "No se encontraron perfiles que coincidan con el criterio de búsqueda ingresado. Verifique el dato e intente nuevamente."

**Postcondición:** El actor visualiza el listado completo o filtrado y el detalle de cada perfil, fiel al contenido de Tab_perfil_permiso y Tab_modulo. Operación estrictamente de lectura, sin modificar datos. La conexión con db_siger permanece abierta para encadenar actualización o eliminación.

**Datos y controles:** Tab_perfil_permiso (SELECT), Tab_modulo (SELECT). INT-032 Pantalla de Gestión de Permisos · INP-58 Criterio de búsqueda (nombre de perfil o rol) · BTN-13 Buscar · BTN-47 Ver Detalle · BTN-15 Cerrar · BTN-16 Limpiar Filtro · TBL-26 Perfiles · MOD-11 Detalle en solo lectura con módulos financieros resaltados · MSG-98 / MSG-99 informativos.

## ILA-0033 — Actualizar Perfil de Permisos

- **Versión / fecha:** 01.00 · 23/06/2026 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0008 · **Especificación:** ESP-DDDD (sin asignar en el documento) · **Artefactos:** INT-033, CCI-01

**Precondición:** El actor inició sesión con un perfil con permisos administrativos de escritura sobre Gestión de Permisos (gerente o administrador), ya que los cambios impactan a todos los usuarios del rol. db_siger activa para SELECT y UPDATE atómicos; Tab_perfil_permiso operativa y sin bloqueos; Tab_modulo operativa con el catálogo actualizado. Existe al menos un perfil y el actor lo seleccionó en TBL-26.

**Flujo principal:**
1. El actor accede al módulo Gestión de Permisos desde el menú principal.
2. El sistema carga INT-033 (Pantalla de Gestión de Permisos) y muestra Tab_perfil_permiso en TBL-26.
3. El actor localiza el perfil con INP-58 y BTN-13 (Buscar), o desplazándose por TBL-26.
4. Presiona BTN-48 (Editar) en la fila del perfil.
5. El sistema consulta el perfil por su código.
6. Consulta Tab_modulo para obtener el catálogo y el estado de habilitación actual del perfil en cada módulo.
7. Abre MOD-12 (Modal de Edición de Perfil de Permisos) con INP-56 (Nombre del Perfil), INP-57 (Descripción) y CHK-01 (Módulos Habilitados) precargados.
8. SEL-17 (Rol Asociado) se muestra en solo lectura: cambiar el rol requiere crear un nuevo perfil.
9. Si el rol es distinto de "Gerente", los módulos financieros (Costos, Ganancias, Planillas) quedan deshabilitados e impedidos de activación, sin importar la configuración previa.
10. Si el rol es "Gerente", todas las casillas quedan habilitadas.
11. El actor modifica nombre, descripción y casillas de CHK-01.
12. Presiona BTN-01 (Guardar).
13. El sistema verifica que INP-56 no esté vacío; si lo está, muestra MSG-94 resaltando el campo y suspende.
14. Verifica que al menos una casilla de CHK-01 esté activa; si no, muestra MSG-95 y detiene.
15. Si el nombre cambió, verifica que no corresponda a otro perfil (excluyendo el actual); si existe, muestra MSG-96 y detiene.
16. Ejecuta UPDATE en Tab_perfil_permiso con nombre, descripción y módulos habilitados.
17. Cierra MOD-12 y actualiza la fila en TBL-26 sin recarga manual.
18. Muestra MSG-100.

**Flujos alternativos:**
- BTN-02 (Cancelar) en MOD-12 antes de BTN-01: descarta las modificaciones, cierra MOD-12 sin UPDATE y regresa a TBL-26 sin alteraciones.

**Reglas y mensajes:**
- Restricción financiera: ningún perfil de rol Vendedor o Mecánico puede quedar con acceso a Costos, Ganancias o Planillas, ni tras una actualización.
- MSG-94: "El campo Nombre del Perfil es obligatorio. Por favor, complételo para continuar."
- MSG-95: "Debe habilitar al menos un módulo para el perfil de permisos. Un perfil sin módulos asignados no puede ser guardado."
- MSG-96: "Ya existe un perfil de permisos registrado con el nombre ingresado. Por favor, utilice un nombre diferente para evitar la duplicidad en el catálogo."
- MSG-100: "El perfil de permisos ha sido actualizado exitosamente. Los cambios serán aplicados a todos los usuarios asociados a este rol."

**Postcondición:** Nombre, descripción y módulos habilitados persistidos en Tab_perfil_permiso; restricción financiera garantizada; TBL-26 refleja los cambios de inmediato; validaciones previas al UPDATE; conexión con db_siger abierta.

**Datos y controles:** Tab_perfil_permiso (UPDATE), Tab_modulo (SELECT). INT-033 Pantalla de Gestión de Permisos · INP-56 Nombre (editable) · INP-57 Descripción (editable) · INP-58 Criterio de búsqueda · SEL-17 Rol (solo lectura) · CHK-01 Módulos habilitados (precargado; financieros deshabilitados para roles distintos de Gerente) · BTN-01 Guardar · BTN-02 Cancelar · BTN-13 Buscar · BTN-48 Editar · TBL-26 Perfiles · MOD-12 Modal de edición · MSG-94 a MSG-96 errores · MSG-100 confirmación.

## ILA-0034 — Eliminar Perfil de Permisos

- **Versión / fecha:** 01.00 · 23/06/2026 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0008 · **Especificación:** ESP-DDDD (sin asignar en el documento) · **Artefactos:** INT-034, CCI-01

**Precondición:** El actor inició sesión con un perfil con permisos administrativos de eliminación sobre Gestión de Permisos. db_siger activa para verificar integridad (SELECT) y eliminar (DELETE) de forma atómica sin dejar roles activos sin cobertura; Tab_perfil_permiso operativa y sin bloqueos; Tab_usuario operativa para verificar usuarios activos asociados al rol. Existe al menos un perfil; el perfil a eliminar corresponde a un rol que ya no existe o no tiene vigencia en el negocio y fue seleccionado en TBL-26.

**Flujo principal:**
1. El actor accede al módulo Gestión de Permisos desde el menú principal.
2. El sistema carga INT-034 (Pantalla de Gestión de Permisos) y muestra Tab_perfil_permiso en TBL-26.
3. El actor localiza el perfil con INP-58 y BTN-13 (Buscar), o desplazándose por TBL-26.
4. Presiona BTN-49 (Eliminar) en la fila del perfil.
5. El sistema consulta Tab_usuario para verificar si hay usuarios activos con el rol asociado al perfil.
6. Si existen, muestra MSG-101 y detiene el proceso sin operar sobre la base de datos.
7. Si no existen, abre MOD-13 (Modal de Confirmación de Eliminación) con nombre del perfil y rol, y LBL-18 con la advertencia.
8. El actor lee la advertencia y decide si continuar.
9. Presiona BTN-50 (Confirmar Eliminación).
10. El sistema ejecuta DELETE sobre Tab_perfil_permiso, eliminando el perfil y su configuración de módulos.
11. Cierra MOD-13 y quita la fila de TBL-26 sin recarga manual.
12. Muestra MSG-102.

**Flujos alternativos:**
- BTN-15 (Cerrar) o BTN-02 (Cancelar) en MOD-13 antes de BTN-50: cierra el modal sin DELETE y regresa a TBL-26 con el listado intacto.

**Reglas y mensajes:**
- Solo se eliminan perfiles sin usuarios activos vinculados al rol.
- MSG-101: "No es posible eliminar el perfil de permisos seleccionado porque existen usuarios activos asociados a este rol en el sistema. Por favor, reasigne dichos usuarios a otro perfil o desactívelos antes de proceder con la eliminación."
- LBL-18: "¿Está seguro de que desea eliminar el perfil de permisos [Nombre del Perfil] asociado al rol [Nombre del Rol]? Esta acción es permanente e irreversible. El perfil eliminado no podrá recuperarse y deberá ser creado nuevamente si se requiere en el futuro."
- MSG-102: "El perfil de permisos ha sido eliminado exitosamente del sistema. Esta acción no puede revertirse."

**Postcondición:** El perfil ya no existe en Tab_perfil_permiso (no recuperable desde la interfaz). Ningún usuario queda sin perfil asignado. TBL-26 de INT-034 refleja el listado sin el registro. La conexión con db_siger se cierra de forma controlada (transacción terminal de alta criticidad).

**Datos y controles:** Tab_perfil_permiso (DELETE), Tab_usuario (SELECT). INT-034 Pantalla de Gestión de Permisos · INP-58 Criterio de búsqueda (nombre de perfil o rol) · BTN-02 Cancelar · BTN-13 Buscar · BTN-49 Eliminar · BTN-50 Confirmar Eliminación · TBL-26 Perfiles · MOD-13 Modal de confirmación · LBL-18 Advertencia · MSG-101 error (usuarios activos) · MSG-102 confirmación. (BTN-15 Cerrar se usa en el flujo alternativo pero no figura en el Comentario.)

## ILA-0066 — Inicio de Sesión y Restricción de Acceso por Perfil

- **Versión / fecha:** 01.00 · 23/06/2026 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0017 · **Especificación:** ESP-DDDD (sin asignar) · **Artefactos:** INT-066, CCI-01

**Precondición:** Existe una cuenta en Tab_USR (db_siger) con usuario y contraseña encriptada válidos y estado «Activo» (no se admiten cuentas «Inactivo»). La cuenta tiene un perfil válido (Administrador u Operario) registrado en Tab_PRF. El catálogo de restricciones por módulo en Tab_PRF asocia el módulo financiero exclusivamente al perfil «Administrador» (gerente). Conexión activa con db_siger.

**Flujo principal:**
1. El actor accede a la pantalla de inicio de sesión.
2. El sistema carga la interfaz INT-0011 (así en el texto; los artefactos dicen INT-066) con encabezado, código de ilación, banner, campos de autenticación y logotipo.
3. El actor ingresa su usuario en INP-82 (Usuario) y su contraseña en INP-83 (Contraseña).
4. El actor presiona BTN-83 (Iniciar Sesión).
5. El sistema valida que ambos campos estén completos; si alguno está vacío muestra MSG-162 y no continúa.
6. Verifica en Tab_USR la existencia del usuario, el estado «Activo» y la coincidencia de la contraseña encriptada; si falla, muestra MSG-163 y no permite el acceso.
7. Si es correcto, obtiene el perfil desde Tab_PRF y genera una sesión activa.
8. Construye el menú solo con los módulos habilitados para el perfil; si es «Operario», el módulo financiero (ingresos, egresos, reportes y estadísticas) no se renderiza ni es accesible por navegación directa.
9. Redirige al panel principal del perfil mostrando MSG-164.

**Flujos alternativos:** BTN-84 (Olvidé mi Contraseña): redirige al módulo de recuperación de contraseña sin completar el inicio de sesión.

**Reglas y mensajes:**
- MSG-162 (error): «Debe completar el usuario y la contraseña para iniciar sesión.»
- MSG-163 (error): «Usuario o contraseña incorrectos, o la cuenta se encuentra inactiva. Verifique sus datos o contacte al administrador.»
- MSG-164 (confirmación): «Bienvenido/a, [nombre de usuario]. Sesión iniciada correctamente.»
- El módulo financiero es exclusivo del perfil «Administrador».

**Postcondición:** Sesión activa vinculada al usuario y su perfil; se registra fecha y hora del último acceso en Tab_USR. Menú y permisos configurados según el perfil, con el módulo financiero inaccesible para perfiles distintos de «Administrador». La conexión vuelve al pool; la sesión sigue activa hasta cerrar sesión o expirar.

**Datos y controles:** Tab_USR (UPDATE del campo de último acceso); Tab_PRF (solo lectura). INT-066 Pantalla de Inicio de Sesión · INP-82 Usuario · INP-83 Contraseña · BTN-83 Iniciar Sesión · BTN-84 Olvidé mi Contraseña · MSG-162 · MSG-163 · MSG-164.

## ILA-0067 — Registro y Consulta de Cuentas de Usuario

- **Versión / fecha:** 01.00 · 23/06/2026 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0017 · **Especificación:** ESP-DDDD (sin asignar) · **Artefactos:** INT-067, CCI-01

**Precondición:** El actor inició sesión con perfil «Administrador», el único con permisos de lectura y escritura sobre la gestión de usuarios. El catálogo de perfiles (Administrador, Operario) está configurado en Tab_PRF (db_siger). El nombre de usuario a registrar no existe en Tab_USR (unicidad). Conexión activa con db_siger para la consulta, la validación de unicidad y la inserción atómica.

**Flujo principal:**
1. El actor accede al módulo «Gestión de Usuarios» desde el panel de administración.
2. El sistema carga la interfaz INT-0012 (así en el texto; los artefactos dicen INT-067) con encabezado, código de ilación, banner, buscador, formulario de registro y tabla de usuarios.
3. El sistema hace un SELECT sobre Tab_USR y muestra TBL-44 (nombre completo, usuario, perfil, estado).
4. El actor puede filtrar TBL-44 con SEL-41 (Buscar Usuario por Nombre o Usuario).
5. Para registrar, ingresa nombres y apellidos en INP-84 (Nombre Completo), el usuario en INP-85 (Usuario), la contraseña en INP-86 y su confirmación en INP-87.
6. El sistema presenta SEL-37 (Seleccionar Perfil): «Administrador», «Operario»; el actor elige uno.
7. El actor presiona BTN-85 (Registrar Usuario).
8. El sistema valida campos obligatorios, coincidencia de contraseñas, unicidad del usuario en Tab_USR y perfil válido (MSG-152, MSG-153, MSG-154 según el caso; no continúa).
9. Si todo es correcto, encripta la contraseña y ejecuta INSERT en Tab_USR vinculando el perfil de Tab_PRF, con estado inicial «Activo».
10. Actualiza TBL-44 con la nueva cuenta, muestra MSG-155, limpia el formulario y mantiene la vista con el listado actualizado.

**Flujos alternativos:** BTN-86 (Cancelar): cancela el registro, limpia el formulario sin INSERT y retorna a la vista principal con TBL-44 intacto.

**Reglas y mensajes:**
- MSG-152 (error): «Todos los campos son obligatorios. Por favor, complete la información solicitada.»
- MSG-153 (error): «La contraseña y su confirmación no coinciden. Verifique e intente nuevamente.»
- MSG-154 (error): «El nombre de usuario ingresado ya se encuentra registrado. Por favor, elija un nombre de usuario distinto.»
- MSG-155 (confirmación): «La cuenta de usuario ha sido registrada exitosamente en el sistema.»
- La contraseña se almacena encriptada; el nombre de usuario es único; solo el perfil «Administrador» gestiona usuarios.

**Postcondición:** La cuenta queda registrada de forma permanente en Tab_USR con contraseña encriptada, perfil asociado y estado «Activo», disponible para iniciar sesión. TBL-44 refleja la nueva cuenta sin recargar. Formulario limpio y estado consistente. Transacción atómica cerrada; conexión de vuelta al pool; sesión intacta.

**Datos y controles:** Tab_USR (SELECT, INSERT); Tab_PRF (solo lectura). INT-067 Pantalla de Gestión de Usuarios (Registro y Consulta) · SEL-41 Buscador por Nombre o Usuario · SEL-37 Selector de Perfil · BTN-13 Buscar · INP-84 Nombre Completo · INP-85 Usuario · INP-86 Contraseña · INP-87 Confirmar Contraseña · BTN-85 Registrar Usuario · BTN-86 Cancelar · TBL-44 Usuarios Registrados · MSG-152..MSG-155.

## ILA-0068 — Consulta de Cuenta de Usuario

- **Versión / fecha:** 01.00 · 23/06/2026 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0017 · **Especificación:** ESP-DDDD (sin asignar) · **Artefactos:** INT-068, CCI-01

**Precondición:** El actor inició sesión con perfil «Administrador», el único con permisos de lectura sobre la gestión de usuarios. Existe al menos una cuenta en Tab_USR (db_siger). Conexión activa con db_siger.

**Flujo principal:**
1. El actor accede al módulo «Gestión de Usuarios» desde el panel de administración.
2. El sistema carga la interfaz INT-0013 (así en el texto; los artefactos dicen INT-068) con encabezado, código de ilación, banner, buscador y tabla de cuentas.
3. El sistema hace un SELECT sobre Tab_USR y muestra TBL-45 (nombre completo, usuario, perfil, estado).
4. El actor usa SEL-38 (Buscar Usuario por Nombre o Usuario) para localizar la cuenta.
5. El sistema filtra TBL-45 con los registros coincidentes; sin resultados, muestra MSG-156 dentro de TBL-45.
6. El actor selecciona una cuenta de TBL-45.
7. El sistema muestra LBL-40 (Detalle de la Cuenta): nombre completo, usuario, perfil, estado y fecha de último acceso.

**Flujos alternativos:** BTN-87 (Cerrar Detalle): cierra LBL-40 y retorna a TBL-45 con el listado completo, sin escritura en BD.

**Reglas y mensajes:**
- MSG-156 (informativo): «No se encontraron cuentas de usuario que coincidan con el criterio de búsqueda ingresado.»

**Postcondición:** Sin modificaciones en Tab_USR (solo SELECT). TBL-45 y LBL-40 quedan actualizados en pantalla hasta cambiar criterios o salir. Conexión de vuelta al pool; sesión intacta.

**Datos y controles:** Tab_USR (SELECT). INT-068 Pantalla de Gestión de Usuarios (vista de consulta) · SEL-38 Buscador por Nombre o Usuario · BTN-13 Buscar · TBL-45 Usuarios Registrados · LBL-40 Detalle de la Cuenta · BTN-87 Cerrar Detalle · MSG-156.

## ILA-0069 — Actualización de Perfil y Contraseña de Cuenta de Usuario

- **Versión / fecha:** 01.00 · 23/06/2026 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0017 · **Especificación:** ESP-DDDD (sin asignar) · **Artefactos:** INT-069, CCI-01

**Precondición:** El actor inició sesión con perfil «Administrador», el único con permisos de escritura sobre la gestión de usuarios. Existe al menos una cuenta en Tab_USR (db_siger), identificable por su nombre de usuario y previamente seleccionada desde la consulta de usuarios (ILA-0068). El catálogo de perfiles está configurado en Tab_PRF. Conexión activa con db_siger para la actualización atómica.

**Flujo principal:**
1. Con una cuenta seleccionada en TBL-45 (ILA-0068), el actor presiona BTN-88 (Editar).
2. El sistema habilita SEL-39 (Seleccionar Perfil, con el perfil actual) e INP-88 (Nueva Contraseña) e INP-89 (Confirmar Nueva Contraseña), vacíos y opcionales.
3. El actor modifica el perfil y/o ingresa una nueva contraseña.
4. El actor presiona BTN-89 (Guardar Cambios).
5. El sistema valida que, si hay nueva contraseña, coincida con su confirmación (si no, MSG-157), y que el perfil sea válido (si no, MSG-158); no continúa ante error.
6. Si es correcto, ejecuta UPDATE en Tab_USR: actualiza el perfil y, de corresponder, encripta y guarda la nueva contraseña.
7. Actualiza TBL-45 con el perfil modificado, muestra MSG-159 y retorna a la vista de consulta.

**Flujos alternativos:** BTN-90 (Cancelar Edición): descarta los cambios sin UPDATE y retorna al detalle de la cuenta (LBL-40) sin modificaciones.

**Reglas y mensajes:**
- MSG-157 (error): «La nueva contraseña y su confirmación no coinciden. Verifique e intente nuevamente.»
- MSG-158 (error): «Debe seleccionar un perfil válido para la cuenta.»
- MSG-159 (confirmación): «Los datos de la cuenta han sido actualizados exitosamente.»
- El cambio de contraseña es opcional; la actualización no afecta el historial de accesos ni otros datos de la cuenta.

**Postcondición:** Perfil y/o contraseña actualizados de forma permanente en Tab_USR sin afectar el historial de accesos ni otros datos. TBL-45 (en INT-0013) refleja el perfil vigente. Transacción atómica cerrada; conexión de vuelta al pool; sesión intacta.

**Datos y controles:** Tab_USR (UPDATE); Tab_PRF (solo lectura). Reutiliza INT-0013, TBL-45 y LBL-40 de ILA-0068. INT-069 · SEL-39 Perfil (editable) · INP-88 Nueva Contraseña · INP-89 Confirmar Nueva Contraseña · TBL-45 Usuarios Registrados · BTN-88 Editar · BTN-13 Buscar · BTN-89 Guardar Cambios · BTN-90 Cancelar Edición · LBL-40 Detalle de la Cuenta · MSG-157 · MSG-158 · MSG-159.

## ILA-0070 — Desactivación de Cuenta de Usuario

- **Versión / fecha:** 01.00 · 23/06/2026 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0017 · **Especificación:** ESP-DDDD (sin asignar) · **Artefactos:** INT-070, CCI-01

**Precondición:** El actor inició sesión con perfil «Administrador», el único con permisos de escritura sobre la gestión de usuarios. Existe al menos una cuenta en Tab_USR (db_siger) con estado «Activo». La cuenta a desactivar no es la del propio actor. Conexión activa con db_siger para la actualización atómica de estado.

**Flujo principal:**
1. El actor accede al módulo «Gestión de Usuarios» desde el panel de administración.
2. El sistema carga la interfaz INT-0014 (así en el texto; los artefactos dicen INT-070) con encabezado, código de ilación, banner, buscador y tabla de cuentas.
3. El actor usa SEL-40 (Buscar Usuario por Nombre o Usuario) para localizar la cuenta.
4. El sistema muestra en TBL-46 los registros coincidentes (nombre completo, usuario, perfil, estado).
5. El actor selecciona la cuenta y presiona BTN-91 (Desactivar).
6. El sistema valida que la cuenta no sea la del actor y que su estado sea «Activo»; si falla, muestra MSG-160 y no continúa.
7. Si es válida, muestra un modal LBL-41 (Mensaje de Confirmación) advirtiendo que la cuenta perderá acceso.
8. El actor presiona BTN-92 (Confirmar Desactivación).
9. El sistema ejecuta UPDATE del estado en Tab_USR de «Activo» a «Inactivo», sin eliminar el registro ni el historial.
10. Actualiza TBL-46 con el estado «Inactivo», muestra MSG-161, cierra el modal y retorna a la vista principal.

**Flujos alternativos:** BTN-93 (Cancelar): cierra el modal y retorna a Gestión de Usuarios sin modificar el estado.

**Reglas y mensajes:**
- MSG-160 (error): «No es posible desactivar esta cuenta: corresponde a su propio usuario o ya se encuentra inactiva.»
- MSG-161 (confirmación): «La cuenta de usuario ha sido desactivada exitosamente. El usuario ya no podrá iniciar sesión.»
- Un administrador no puede desactivar su propia cuenta; la desactivación no elimina el registro ni el historial.

**Postcondición:** Estado de la cuenta «Inactivo» permanente en Tab_USR, impidiendo inicios de sesión posteriores y conservando su historial de accesos y operaciones. TBL-46 (INT-0014) refleja el nuevo estado; modal cerrado. Transacción atómica cerrada; conexión de vuelta al pool; sesión intacta.

**Datos y controles:** Tab_USR (UPDATE del campo estado, sin eliminación). INT-070 Pantalla de Gestión de Usuarios (vista de desactivación) · SEL-40 Buscador de Usuarios · BTN-13 Buscar · BTN-91 Desactivar · BTN-92 Confirmar Desactivación · BTN-93 Cancelar · TBL-46 Usuarios Registrados · LBL-41 Mensaje de Confirmación · MSG-160 · MSG-161.
