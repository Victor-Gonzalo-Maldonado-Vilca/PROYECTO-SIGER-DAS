# Ilaciones — TRANSVERSAL Configuración global (sin módulo en el catálogo)

> Snapshot del Drive extraído el 2026-11-29. Fuente: carpeta «Elicitación de Requisitos». Se transcribe solo la última versión de cada documento. Ver [README](../README.md).

## ILA-0071 — Registro de Datos Fiscales y Representación Legal

- **Versión / fecha:** 01.00 · 20/06/26 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0018 · **Especificación:** ESP-DDDD (sin asignar; según manifiesto ESP-0071) · **Artefactos:** INT-071, CCI-01

**Precondición:** El actor inició sesión con un perfil autorizado con permisos de escritura sobre el módulo de configuración global. No existen datos fiscales registrados previamente en tab_E (db_siger); la sección está en estado de configuración inicial limpio. Conexión activa con db_siger para las validaciones de unicidad (RUC inexistente) y la inserción atómica.

**Flujo principal:**
1. El actor accede al módulo «Gestión de Datos Fiscales» desde el panel de configuración global.
2. El sistema carga INT-0071 con encabezado, código de la ilación, banner informativo y campos limpios.
3. El actor ingresa los datos de la organización: INP-13 (Razón Social), INP-14 (RUC), INP-15 (Dirección Fiscal).
4. El actor ingresa los datos del representante: INP-01 (Nombres y Apellidos), INP-16 (DNI), INP-17 (Cargo).
5. Clic en BTN-01 (Guardar).
6. El sistema valida campos obligatorios, RUC de 11 dígitos, DNI de 8 dígitos y que no existan registros previos idénticos.
7. Si alguna validación falla, muestra LBL-02 (MSG-01: Error en el registro de datos fiscales) con el motivo específico (v.g., "RUC inválido" o "Campos incompletos") y no permite continuar.
8. Si es correcto, estructura la información y registra los datos fiscales y de representación en sus tablas en una transacción.
9. Muestra LBL-01 (registro realizado correctamente), bloquea los campos, limpia estados temporales y retorna/refresca a la vista de lectura del módulo.

**Flujos alternativos:**
- BTN-02 (Cancelar): descarta los textos ingresados y retorna al panel de Configuración General sin cambios en la base de datos.

**Reglas y mensajes:** MSG-01: Error en el registro de datos fiscales · "RUC inválido" · "Campos incompletos".

**Postcondición:** Datos fiscales y del representante legal registrados de forma permanente y vinculados en tab_E y tab_RL (db_siger), disponibles para facturación, contratos y documentos formales. INT-0071 en modo lectura; transacción atómica cerrada con integridad referencial; la conexión vuelve al pool y la sesión sigue activa.

**Datos y controles:** tab_E (INSERT), tab_RL (INSERT). INT-071 Pantalla de Gestión de Datos Fiscales y Representación Legal · INP-13 Razón Social · INP-14 RUC · INP-15 Dirección Fiscal · INP-01 Nombres y Apellidos (reutilizado) · INP-16 DNI · INP-17 Cargo · BTN-01 Guardar · BTN-02 Cancelar · LBL-01 Confirmación de operación exitosa · LBL-02 Mensaje de Error · MSG-01 Error en el registro de datos fiscales.

## ILA-0072 — Visualización de Datos Fiscales y Representación Legal

- **Versión / fecha:** 01.00 · 20/06/26 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0018 · **Especificación:** ESP-DDDD (sin asignar; según manifiesto ESP-0072) · **Artefactos:** INT-072, CCI-01

**Precondición:** El actor inició sesión con un perfil autorizado con permisos de lectura sobre el módulo de configuración global. Existen datos fiscales registrados en tab_E y tab_RL (db_siger); si están vacías, el sistema redirige al formulario de registro. Conexión activa con db_siger para las consultas de lectura.

**Flujo principal:**
1. El actor accede al módulo «Gestión de Datos Fiscales» desde el panel de configuración global.
2. El sistema carga INT-0072 con encabezado, código de la ilación y banner informativo.
3. El sistema consulta (SELECT) en db_siger los registros vigentes de la empresa y su representante.
4. Presenta TBL-10 (Datos de la Empresa y Representación) con los campos bloqueados en solo lectura.
5. Muestra Razón Social, RUC, Dirección Fiscal, Nombres y Apellidos, DNI y Cargo.
6. Habilita BTN-03 (Editar) y BTN-04 (Eliminar).
7. Queda a la espera de la interacción del actor en estado consistente.

**Flujos alternativos:**
- Sin registros en tab_E: muestra LBL-02 (MSG-02: No existen datos fiscales registrados) e invoca automáticamente el flujo de registro inicial.

**Reglas y mensajes:** MSG-02: No existen datos fiscales registrados.

**Postcondición:** Datos vigentes renderizados fielmente en INT-0072 mediante TBL-10 sin alterar los registros de origen. No se abren transacciones de escritura; la interfaz queda lista para derivar a actualización (ILA-0073) o eliminación (ILA-0074). La conexión vuelve al pool y la sesión sigue activa.

**Datos y controles:** tab_E (SELECT), tab_RL (SELECT). INT-072 Pantalla de Gestión de Datos Fiscales y Representación Legal · TBL-10 Datos de la Empresa y Representante Legal · BTN-03 Editar · BTN-04 Eliminar · LBL-02 Mensaje de Error · MSG-02 No existen datos fiscales registrados.

## ILA-0073 — Actualización de Datos Fiscales y Representación Legal

- **Versión / fecha:** 01.00 · 20/06/26 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0018 · **Especificación:** ESP-DDDD (sin asignar; según manifiesto ESP-0073) · **Artefactos:** INT-073, CCI-01

**Precondición:** El actor inició sesión con un perfil autorizado con permisos de escritura sobre el módulo de configuración global. El sistema está en la vista de consulta (ILA-0072) mostrando en INT-0072 los datos fiscales guardados en db_siger. Conexión activa con db_siger para validar y ejecutar la actualización atómica (UPDATE).

**Flujo principal:**
1. Desde la vista de datos, el actor hace clic en BTN-03 (Editar).
2. El sistema pasa TBL-10 a modo edición y habilita INP-13 (Razón Social), INP-14 (RUC), INP-15 (Dirección Fiscal), INP-01 (Nombres del Representante), INP-16 (DNI) e INP-17 (Cargo).
3. El actor modifica los datos fiscales o de representación.
4. Clic en BTN-01 (Guardar).
5. El sistema valida obligatoriedad, RUC numérico de 11 dígitos y DNI de 8 dígitos.
6. Si falla, muestra LBL-02 (MSG-03: Error en la actualización de datos) con el motivo exacto y mantiene los campos editables.
7. Si es correcto, actualiza de forma atómica los registros de la empresa y del representante.
8. Muestra LBL-01 (actualización ejecutada correctamente), bloquea los campos, refresca la pantalla y regresa a la vista de solo consulta.

**Flujos alternativos:**
- BTN-02 (Cancelar): revierte los textos a los valores originales de la base de datos y retorna a la visualización sin alterar registros.

**Reglas y mensajes:** MSG-03: Error en la actualización de datos.

**Postcondición:** Cambios guardados permanentemente (UPDATE) en tab_E y tab_RL de db_siger, disponibles de inmediato para facturación, contratos, etc. Los campos de la interfaz vuelven a solo lectura (el documento dice «INT-0006», probable error por INT-0072/073). Transacción cerrada con integridad referencial; conexión al pool y sesión activa.

**Datos y controles:** tab_E (UPDATE), tab_RL (UPDATE). INT-073 Pantalla de Gestión de Datos Fiscales y Representación Legal · INP-13 Razón Social · INP-14 RUC · INP-15 Dirección Fiscal · INP-01 Nombres y Apellidos · INP-16 DNI · INP-17 Cargo · BTN-01 Guardar · BTN-02 Cancelar · LBL-01 Confirmación de operación exitosa · LBL-02 Mensaje de Error · MSG-03 Error en la actualización de datos.

## ILA-0074 — Eliminación de Datos Fiscales o Representación Legal

- **Versión / fecha:** 01.00 · 20/06/26 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0018 · **Especificación:** ESP-DDDD (sin asignar; según manifiesto ESP-0074) · **Artefactos:** INT-074, CCI-01

**Precondición:** El actor inició sesión con un perfil autorizado con permisos de eliminación (o revocación lógica) sobre el módulo de configuración global. El sistema está en la vista de consulta (ILA-0072) mostrando en INT-0072 los datos fiscales y del representante vigentes. Conexión activa con db_siger para procesar las bajas.

**Flujo principal:**
1. Visualizando los datos en TBL-10, el actor hace clic en BTN-04 (Eliminar).
2. El sistema despliega el modal LBL-04 (Confirmación de Eliminación) solicitando validar la decisión de borrar los datos de la entidad o de la representación activa.
3. El actor confirma con el botón de aceptación del modal.
4. El sistema envía la orden de eliminación a db_siger.
5. Ejecuta una transacción atómica que remueve o cambia el estado de los registros en tab_E y tab_RL (según políticas de cese de actividades o remoción de cargo).
6. Si hay bloqueo interno o fallo de conexión, muestra LBL-02 (MSG-04: Error en la eliminación de datos fiscales) y no realiza cambios.
7. Si es exitoso, limpia los datos residuales del formulario.
8. Muestra LBL-01 (eliminación o revocación realizada correctamente).
9. Refresca INT-0072, que al no encontrar registros queda vacía y pasa automáticamente a modo de registro inicial.

**Flujos alternativos:**
- Cancelar en el modal LBL-04: cierra el modal y retorna a la visualización sin alterar registros.

**Reglas y mensajes:** MSG-04: Error en la eliminación de datos fiscales.

**Postcondición:** Registros fiscales o de representación removidos (física o lógicamente) de tab_E y tab_RL, impidiendo de forma inmediata e irreversible su uso en comprobantes, facturación o contratos. TBL-10 se limpia (el documento dice «INT-0006», probable error por INT-0072/074); sistema consistente y listo para un nuevo registro. Transacción cerrada con integridad referencial; conexión al pool y sesión activa.

**Datos y controles:** tab_E (DELETE / UPDATE de estado), tab_RL (DELETE / UPDATE de estado). INT-074 Pantalla de Gestión de Datos Fiscales y Representación Legal · TBL-10 Datos de la Empresa y Representación · BTN-04 Eliminar · LBL-01 Confirmación de operación exitosa · LBL-02 Mensaje de Error · LBL-04 Confirmación de Eliminación · MSG-04 Error en la eliminación de datos fiscales.
