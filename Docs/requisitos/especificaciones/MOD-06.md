# Especificaciones — MOD-06 Proveedores

> Snapshot del Drive extraído el 2026-11-29. Fuente: carpeta «Elicitación de Requisitos». Se transcribe solo la última versión de cada documento. Ver [README](../README.md).

## ESP-0023 — Registrar Proveedor

- **Versión / fecha:** 1.0.0 · 15/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0023 · **Artefactos:** INT-023, INP-40, INP-41, INP-42, SEL-15, INP-43, INP-44, INP-45, BTN-35, BTN-01, BTN-02, TBL-24, MSG-74, MSG-75, MSG-76, MSG-77, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «GestionProveedoresRegistro»: «El actor no cuenta con los permisos necesarios.»
- Conexión: «La conexión con la base de datos db_siger no está disponible.» · Tabla Tab_proveedor: «La tabla Tab_proveedor no está disponible.»
- Catálogo de rubros: «El catálogo de rubros no se encuentra disponible.»

**Procedimiento:**
1. El actor accede a «Gestión de Proveedores»; se renderiza INT-023 y se carga TBL-24 con Tab_proveedor.
2. BTN-35 habilita el formulario; el actor ingresa INP-40, INP-41, INP-42, SEL-15, INP-43, INP-44, INP-45 y pulsa BTN-01.
3. Obligatorios (INP-40, INP-41, INP-42, SEL-15, INP-43) vacíos: MSG-74 «El campo indicado es obligatorio.»
4. RUC inválido: MSG-75 «El RUC ingresado no es válido.»
5. RUC existente en Tab_proveedor: MSG-76 «El proveedor ya se encuentra registrado.»
6. Transacción: inserta el proveedor en Tab_proveedor y confirma.
7. Recarga TBL-24, limpia el formulario y muestra MSG-77 «El proveedor ha sido registrado exitosamente.»
8. Alternativo BTN-02: limpia el formulario y retorna a INT-023.

**Postcondición:** Proveedor registrado en Tab_proveedor; TBL-24 lo muestra; formulario limpio; INT-023 disponible para nuevas operaciones.

**Notas:** Si alguna validación (obligatorios, formato de RUC, RUC único) falla, no se registra. BTN-02 cancela sin almacenar información. Tabla afectada: Tab_proveedor (INSERT).

## ESP-0024 — Consultar Proveedor

- **Versión / fecha:** 1.0.0 · 15/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0024 · **Artefactos:** INT-024, INP-46, BTN-13, BTN-36, BTN-15, BTN-16, TBL-24, MOD-05 (modal), MSG-78, MSG-79, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «GestionProveedoresConsulta»: «El actor no cuenta con los permisos necesarios.»
- Conexión: «La conexión con la base de datos db_siger no está disponible.» · Tabla Tab_proveedor: «La tabla Tab_proveedor no está disponible.»

**Procedimiento:**
1. El actor accede a «Gestión de Proveedores»; se renderiza INT-024 y se consulta Tab_proveedor. Si está vacía: MSG-78 «No existen proveedores registrados en el sistema.»; si no, se carga TBL-24.
2. Búsqueda (INP-46, BTN-13). Sin resultados: MSG-79 «No se encontraron proveedores con el criterio ingresado.»; si hay, se actualiza TBL-24.
3. BTN-36: se toma el proveedor seleccionado en TBL-24, se consulta su detalle por id y se muestra en MOD-05.
4. BTN-15 cierra MOD-05.
5. Alternativo BTN-16: limpia INP-46, recarga Tab_proveedor y actualiza TBL-24.

**Postcondición:** Tab_proveedor sin modificaciones; TBL-24 muestra el listado completo o filtrado; MOD-05 cerrado al terminar; INT-024 disponible para nuevas operaciones.

**Notas:** Consulta de solo lectura del listado y del detalle; informa con mensajes cuando no hay registros o coincidencias. BTN-16 recarga el listado completo. Tabla afectada: Tab_proveedor (SELECT).

## ESP-0025 — Actualizar Proveedor

- **Versión / fecha:** 1.0.0 · 15/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0025 · **Artefactos:** INT-025, INP-42, INP-43, INP-44, INP-45, INP-46, INP-47, INP-48, SEL-15, BTN-01, BTN-02, BTN-13, BTN-37, TBL-24, MOD-06 (modal), MSG-74, MSG-79, MSG-80, MSG-81, MSG-82, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «GestionProveedoresActualizacion»: «El actor no cuenta con los permisos necesarios.»
- Conexión: «La conexión con la base de datos db_siger no está disponible.» · Tabla Tab_proveedor: «La tabla Tab_proveedor no está disponible.»
- Catálogo de rubros: «El catálogo de rubros no está disponible.»

**Procedimiento:**
1. El actor accede a «Gestión de Proveedores»; se renderiza INT-025 y se carga TBL-24 con Tab_proveedor.
2. Búsqueda (INP-46, BTN-13). Sin resultados: MSG-79 «No se encontraron proveedores con el criterio ingresado.»
3. BTN-37: se toma el proveedor seleccionado, se consultan sus datos por id y se muestran en MOD-06.
4. El actor modifica INP-42, SEL-15, INP-43, INP-44, INP-45, INP-47, INP-48 y pulsa BTN-01.
5. Obligatorios (INP-42, SEL-15, INP-43) vacíos: MSG-74 «El campo indicado es obligatorio.»
6. Precio de costo ≤ 0: MSG-80 «El precio de costo ingresado no es válido.»
7. Precio de venta ≤ precio de costo: MSG-81 «El precio de venta debe ser mayor al precio de costo.»
8. Transacción: actualiza el proveedor en Tab_proveedor y confirma.
9. Recarga TBL-24, cierra MOD-06 y muestra MSG-82 «Los datos del proveedor han sido actualizados exitosamente.»
10. Alternativo BTN-02: cierra MOD-06 y retorna a INT-025.

**Postcondición:** Datos del proveedor actualizados en Tab_proveedor; TBL-24 los muestra; MOD-06 cerrado; INT-025 disponible para nuevas operaciones.

**Notas:** Si falla alguna validación (obligatorios, precio de costo, precio de venta > costo), no se actualiza. BTN-02 cancela sin modificar lo almacenado. Tabla afectada: Tab_proveedor (UPDATE).

## ESP-0026 — Eliminar Proveedor

- **Versión / fecha:** 1.0.0 · 15/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0026 · **Artefactos:** INT-026, INP-46, BTN-13, BTN-15, BTN-38, BTN-39, BTN-40, TBL-24, MOD-07 (modal), LBL-16, MSG-83, MSG-84, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «GestionProveedoresEliminacion»: «El actor no cuenta con los permisos necesarios para ejecutar la eliminación de proveedores.»
- Conexión: «La conexión con la base de datos db_siger no está disponible.» · Tabla Tab_proveedor: «La tabla Tab_proveedor no se encuentra disponible para ejecutar la operación de eliminación.»
- Hay proveedores: «No existen proveedores registrados disponibles para eliminar.»
- Proveedor seleccionado: «Debe seleccionar un proveedor antes de ejecutar la eliminación.» · Existe en Tab_proveedor: «El proveedor seleccionado no existe en el sistema.»
- Sin dependencias: «El proveedor seleccionado posee operaciones activas o registros relacionados que impiden su eliminación.»

**Procedimiento:**
1. El actor accede a «Gestión de Proveedores»; se renderiza INT-026 y se carga TBL-24 con Tab_proveedor.
2. Búsqueda (INP-46, BTN-13). Si el filtro no devuelve resultados, TBL-24 se recarga con el listado completo; si hay, se muestra el listado filtrado.
3. BTN-38: se toma el proveedor seleccionado en TBL-24.
4. Dependencias activas: MSG-83 «No es posible eliminar el proveedor porque posee operaciones activas asociadas.»
5. Se consultan los datos del proveedor y se muestran en MOD-07; el actor confirma con BTN-39.
6. Transacción: elimina el proveedor de Tab_proveedor y confirma.
7. Recarga TBL-24, cierra MOD-07 y muestra MSG-84 «El proveedor ha sido eliminado exitosamente del sistema.»
8. Alternativo BTN-40 o BTN-15: cierra MOD-07 y retorna a INT-026.

**Postcondición:** El proveedor deja de existir en Tab_proveedor; sin registros huérfanos ni inconsistencias; TBL-24 ya no lo muestra; MOD-07 cerrado; INT-026 disponible para nuevas operaciones.

**Notas:** Eliminación definitiva solo si no hay operaciones activas o dependencias (validadas con SELECT); si las hay se bloquea con MSG-83 sin modificaciones. Requiere confirmación en MOD-07 con BTN-39; BTN-40 o BTN-15 cancelan sin cambios. Tablas: Tab_proveedor (DELETE); tablas relacionadas (SELECT de dependencias).
