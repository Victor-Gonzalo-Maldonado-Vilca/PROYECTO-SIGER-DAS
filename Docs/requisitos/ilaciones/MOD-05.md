# Ilaciones — MOD-05 Clientes

> Snapshot del Drive extraído el 2026-11-29. Fuente: carpeta «Elicitación de Requisitos». Se transcribe solo la última versión de cada documento. Ver [README](../README.md).

## ILA-0079 — Registro de Clientes

- **Versión / fecha:** 01.00 · 21/06/26 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0020 · **Especificación:** ESP-DDDD (sin completar) · **Artefactos:** INT-079, CCI-01

**Precondición:** El actor inició sesión con un perfil autorizado con permisos de escritura en el módulo de clientes. El documento de identidad (DNI/RUC) a registrar no existe previamente en tab_C (db_siger), garantizando unicidad. Conexión activa y operativa con db_siger para las validaciones de identidad y la inserción atómica.

**Flujo principal:**
1. El actor accede al módulo «Gestión de Clientes» desde el panel de navegación principal.
2. El sistema carga la interfaz con encabezado del módulo, código de la ilación, banner informativo y campos de entrada limpios.
3. El actor selecciona el tipo de documento e ingresa el valor en INP-21 (Documento de Identidad).
4. Ingresa INP-01 (Nombres y Apellidos / Razón Social), INP-02 (Teléfono) e INP-22 (Dirección).
5. Hace clic en BTN-01 (Guardar).
6. El sistema valida campos obligatorios completos, teléfono con formato numérico válido y longitud normativa del documento (8 dígitos DNI, 11 RUC).
7. Verifica en db_siger que el documento no esté duplicado.
8. Si alguna validación falla, muestra LBL-02 (MSG-09: Error en el registro de cliente) con el motivo específico y no permite continuar.
9. Si son correctas, ejecuta una transacción atómica de inserción en tab_C.
10. Muestra LBL-01 indicando que el cliente fue registrado con éxito.
11. Limpia el formulario y retorna a la vista principal o listado del módulo.

**Flujos alternativos:**
- BTN-02 (Cancelar): cancela la operación, descarta los datos ingresados y retorna al panel general sin registrar cambios.

**Reglas y mensajes:**
- DNI 8 dígitos, RUC 11 dígitos; teléfono numérico; documento único.
- MSG-09: «Error en el registro de cliente» (vía LBL-02).

**Postcondición:** El cliente queda registrado de forma permanente en tab_C con identificador único correlativo, disponible para asociarlo a órdenes de servicio, ventas de motos o proformas. Base de datos consistente; el listado de clientes se actualiza con el nuevo registro. Transacción cerrada con integridad referencial; conexión devuelta al pool y sesión intacta.

**Datos y controles:** tab_C (INSERT). INT-079 Pantalla de Gestión de Clientes · INP-21 Documento de Identidad · INP-01 Nombres y Apellidos · INP-02 Teléfono · INP-22 Dirección · BTN-01 Guardar · BTN-02 Cancelar · TBL-12 Tabla Clientes Registrados · LBL-01 Confirmación de operación exitosa · LBL-02 Mensaje de Error · MSG-09 Error en el registro de cliente.

## ILA-0080 — Consulta de Información de Clientes

- **Versión / fecha:** 01.00 · 21/06/26 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0020 · **Especificación:** ESP-DDDD (sin completar) · **Artefactos:** INT-080, CCI-01

**Precondición:** El actor inició sesión con un perfil autorizado con permisos de lectura en el módulo de clientes. Conexión activa y operativa con db_siger para ejecutar las búsquedas indexadas.

**Flujo principal:**
1. El actor accede al módulo «Gestión de Clientes» desde el panel de navegación principal.
2. El sistema carga la vista de consulta con barra de búsqueda, filtros de selección y tabla de resultados.
3. El actor ingresa el criterio en INP-23 (Buscar Cliente por Documento o Nombre).
4. Hace clic en BTN-13 (Buscar).
5. El sistema ejecuta un SELECT en tab_C (db_siger) filtrando por coincidencias del texto.
6. Si no hay registros, muestra LBL-02 (MSG-10: No se encontraron clientes registrados) y vacía la tabla de resultados.
7. Si hay coincidencias, las muestra en TBL-12 (Listado de Clientes) con columnas Documento de Identidad, Nombres/Razón Social, Teléfono y Dirección.
8. Habilita por cada registro las acciones BTN-03 (Editar) y BTN-04 (Eliminar).
9. El sistema queda consistente y a la espera de una nueva acción.

**Flujos alternativos:**
- El actor limpia el cuadro de búsqueda o pulsa BTN-02 (Cancelar): el sistema restablece los filtros y lista por defecto los clientes registrados más recientemente.

**Reglas y mensajes:**
- MSG-10: «No se encontraron clientes registrados» (vía LBL-02).

**Postcondición:** La información de clientes de db_siger se recupera y despliega en TBL-12 sin alterar datos del servidor. La consulta se cierra; la conexión vuelve al pool y la sesión sigue intacta.

**Datos y controles:** tab_C (SELECT). INT-080 Pantalla de Gestión de Clientes · INP-23 Buscar Cliente por Documento o Nombre · BTN-13 Buscar · BTN-02 Cancelar · BTN-03 Editar · BTN-04 Eliminar · TBL-12 Listado de Clientes · LBL-02 Mensaje de Error · MSG-10 No se encontraron clientes registrados.

## ILA-0081 — Actualización de Datos de Clientes

- **Versión / fecha:** 01.00 · 20/06/26 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0020 · **Especificación:** ESP-DDDD (sin completar) · **Artefactos:** INT-081, CCI-01

**Precondición:** El actor inició sesión con un perfil autorizado con permisos de escritura y modificación en el módulo de clientes. El sistema está en la vista de consulta con un cliente seleccionado en TBL-12. Conexión activa y operativa con db_siger para las validaciones de consistencia y el UPDATE atómico.

**Flujo principal:**
1. Localizando al cliente en TBL-12, el actor hace clic en BTN-03 (Editar).
2. El sistema habilita y precarga INP-21 (Documento de Identidad), INP-01 (Nombres y Apellidos / Razón Social), INP-02 (Teléfono) e INP-22 (Dirección).
3. El actor modifica los datos necesarios.
4. Hace clic en BTN-01 (Guardar).
5. El sistema valida obligatoriedad, formatos numéricos y longitudes permitidas del documento y teléfono.
6. Si falla alguna validación, muestra LBL-02 (MSG-11: Error en la actualización de cliente) con el motivo exacto y mantiene el formulario editable.
7. Si son correctas, procesa la transacción de actualización.
8. Modifica de manera atómica el registro en tab_C.
9. Muestra LBL-01 indicando que la actualización de los datos del cliente se realizó con éxito.
10. Bloquea nuevamente los campos, actualiza la tabla general y regresa a la vista de consulta.

**Flujos alternativos:**
- BTN-02 (Cancelar): cancela la edición, descarta los cambios, restablece los valores originales desde db_siger y vuelve a la vista de consulta.

**Reglas y mensajes:**
- MSG-11: «Error en la actualización de cliente» (vía LBL-02).

**Postcondición:** Los cambios quedan guardados de forma permanente en tab_C; órdenes de servicio, proformas o ventas de motos vinculadas reflejan los datos actualizados de inmediato. TBL-12 se refresca, los campos se bloquean y el sistema queda disponible. Transacción cerrada con integridad referencial; conexión devuelta al pool y sesión intacta.

**Datos y controles:** tab_C (UPDATE). INT-081 Pantalla de Gestión de Clientes · INP-21 Documento de Identidad · INP-01 Nombres y Apellidos · INP-02 Teléfono · INP-22 Dirección · BTN-01 Guardar · BTN-02 Cancelar · BTN-03 Editar · LBL-01 Confirmación de operación exitosa · LBL-02 Mensaje de Error · MSG-11 Error en la actualización de cliente.

## ILA-0082 — Eliminación de Registros de Clientes

- **Versión / fecha:** 01.00 · 20/06/26 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0020 · **Especificación:** ESP-DDDD (sin completar) · **Artefactos:** INT-082, CCI-01

**Precondición:** El actor inició sesión con un perfil autorizado con permisos de eliminación (o baja lógica) en el módulo de clientes. El sistema está en la vista de consulta con un cliente seleccionado en TBL-12. El cliente no debe tener dependencias activas que violen la integridad referencial (órdenes de servicio vigentes en tab_OS, proformas activas o ventas de motos sin cerrar), salvo que la política dicte borrado lógico (cambio de estado). Conexión activa y operativa con db_siger.

**Flujo principal:**
1. Localizando al cliente en TBL-12, el actor hace clic en BTN-04 (Eliminar).
2. El sistema despliega superpuesto el modal LBL-04 (Confirmación de Eliminación) para validar la decisión crítica.
3. El actor confirma con el botón de aceptación del modal.
4. El sistema envía la orden de baja a db_siger.
5. En una transacción atómica remueve físicamente el registro o realiza baja lógica (inactivo) en tab_C.
6. Si hay restricción por llaves foráneas o fallo de conexión, muestra LBL-02 (MSG-12: Error en la eliminación de cliente) indicando que el cliente posee un historial activo y no puede ser borrado.
7. Si es exitoso, remueve el registro de la pantalla y limpia cualquier formulario de edición residual.
8. Muestra LBL-01 indicando que la eliminación del cliente se realizó correctamente.
9. Cierra el modal, refresca TBL-12 y permanece en la vista principal de consulta.

**Flujos alternativos:**
- Cancelar en LBL-04: cancela la baja, cierra el modal y retorna al listado sin alterar registros.

**Reglas y mensajes:**
- No se elimina un cliente con dependencias activas (órdenes vigentes, proformas activas, ventas sin cerrar) salvo baja lógica.
- MSG-12: «Error en la eliminación de cliente» (vía LBL-02).

**Postcondición:** El cliente queda removido o inhabilitado de forma permanente en tab_C, sin poder seleccionarse para nuevas órdenes de servicio, ventas de motos o proformas. TBL-12 se actualiza omitiéndolo; sistema consistente. Transacción cerrada; conexión devuelta al pool y sesión intacta.

**Datos y controles:** tab_C (DELETE o UPDATE de estado). INT-082 Pantalla de Gestión de Clientes · TBL-12 Listado de Clientes · BTN-04 Eliminar · BTN-02 Cancelar · LBL-01 Confirmación de operación exitosa · LBL-02 Mensaje de Error · BTN-18 Confirmación de Eliminación · MSG-12 Error en la eliminación de cliente.
