# Especificaciones — TRANSVERSAL Configuración global (sin módulo en el catálogo)

> Snapshot del Drive extraído el 2026-11-29. Fuente: carpeta «Elicitación de Requisitos». Se transcribe solo la última versión de cada documento. Ver [README](../README.md).

## ESP-0071 — Registro de Datos Fiscales y Representación Legal

- **Versión / fecha:** 1.0.0 · 15/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0071 · **Artefactos:** INT-071, INP-13, INP-14, INP-15, INP-01, INP-16, INP-17, BTN-01, BTN-02, LBL-01, LBL-02, MSG-01, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «ConfiguracionGlobal»: «El actor no cuenta con los permisos necesarios.»
- Conexión: «Sin conexión con la base de datos db_siger.» · Tablas tab_E, tab_RL: «Las tablas requeridas no están inicializadas u operativas.»
- tab_E sin registros: «Ya existen datos fiscales registrados. Debe editar el registro existente.»

**Procedimiento:**
1. El actor accede a «Gestión de Datos Fiscales»; se renderiza INT-0071.
2. Captura INP-13 (Razón Social), INP-14 (RUC), INP-15 (Dirección Fiscal), INP-01 (Nombres del representante), INP-16 (DNI), INP-17 (Cargo).
3. Clic en BTN-01. Algún campo vacío → LBL-02/MSG-01 «Campos incompletos.»
4. RUC distinto de 11 dígitos → «RUC inválido.»; DNI distinto de 8 dígitos → «DNI inválido.»
5. RUC ya existente en tab_E → «Ya existe un registro con el RUC ingresado.»
6. Transacción: registra la empresa en tab_E (razón social, RUC, dirección fiscal) y el representante en tab_RL vinculado a la empresa (nombres, DNI, cargo); confirma.
7. LBL-01: «El registro fue realizado correctamente.»; bloquea campos de INT-0071 y retorna a la vista de consulta.
8. Alternativo BTN-02: descarta cambios, limpia el formulario y retorna al Panel de Configuración General.

**Postcondición:** Empresa y representante registrados y vinculados en tab_E y tab_RL; campos de INT-0071 bloqueados (lectura); conexión disponible en el pool.

**Notas:** Empresa y representante se registran en una única transacción atómica; si un paso falla se revierte todo. La unicidad del RUC se valida antes de abrir la transacción. Cancelar no ejecuta INSERT. Tablas: tab_E (INSERT), tab_RL (INSERT).

## ESP-0072 — Visualización de Datos Fiscales y Representación Legal

- **Versión / fecha:** 1.0.0 · 15/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0072 · **Artefactos:** INT-072, TBL-10, BTN-03, BTN-04, LBL-02, MSG-02, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «ConfiguracionGlobal»: «El actor no cuenta con los permisos necesarios.»
- Conexión: «Sin conexión con la base de datos db_siger.» · Tablas tab_E, tab_RL: «Las tablas requeridas no están inicializadas u operativas.»
- La existencia de registros no se valida aquí; se evalúa en el Procedimiento (deriva a ILA-0071 si no hay datos).

**Procedimiento:**
1. El actor accede a «Gestión de Datos Fiscales»; se renderiza INT-0072.
2. Consulta el registro vigente de la empresa (tab_E) y del representante (tab_RL).
3. Alternativo, sin datos (empresa nula): LBL-02 con MSG-02 y redirección al flujo de registro inicial.
4. Muestra TBL-10 con empresa y representante en modo solo lectura.
5. Habilita BTN-03 (Editar) y BTN-04 (Eliminar).

**Postcondición:** Sin modificaciones en tab_E ni tab_RL (solo SELECT); TBL-10 renderizado fielmente y bloqueado; conexión disponible en el pool.

**Notas:** Proceso de solo lectura, sin transacción de escritura. Si no hay registros vigentes no se bloquea con error crítico: redirige al registro inicial (ILA-0071/ESP-0071). BTN-03 y BTN-04 solo se habilitan si la consulta retorna datos y son la entrada a ILA-0073 e ILA-0074. Tablas: tab_E (SELECT), tab_RL (SELECT).

## ESP-0073 — Actualización de Datos Fiscales y Representación Legal

- **Versión / fecha:** 1.0.0 · 15/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0073 · **Artefactos:** INT-073 (reutiliza INT-0072), INP-13, INP-14, INP-15, INP-01, INP-16, INP-17, BTN-01, BTN-02, TBL-10, LBL-01, LBL-02, MSG-03, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «ConfiguracionGlobal»: «El actor no cuenta con los permisos necesarios.»
- Conexión: «Sin conexión con la base de datos db_siger.» · Tablas tab_E, tab_RL: «Las tablas requeridas no están inicializadas u operativas.»
- Empresa y representante cargados: «Debe existir un registro fiscal vigente cargado desde la vista de consulta (ILA-0072) para poder editarlo.»

**Procedimiento:**
1. Clic en BTN-03: habilita edición de TBL-10 e INP-13, INP-14, INP-15, INP-01, INP-16, INP-17.
2. El actor modifica los valores y hace clic en BTN-01.
3. Algún campo vacío → LBL-02/MSG-03 «Campos incompletos.»
4. RUC distinto de 11 dígitos → «RUC inválido.»; DNI distinto de 8 dígitos → «DNI inválido.»
5. Transacción: actualiza tab_E (razón social, RUC, dirección fiscal) y tab_RL (nombres, DNI, cargo); confirma.
6. LBL-01: «La actualización de datos se ejecutó correctamente.»; bloquea TBL-10 y retorna a la vista de consulta.
7. Alternativo BTN-02: revierte TBL-10 a los valores originales y retorna a la vista de consulta.

**Postcondición:** Cambios permanentes en tab_E y tab_RL, disponibles de inmediato para facturación y contratos; campos de INT-0072 bloqueados; conexión disponible.

**Notas:** Parte del registro cargado en ILA-0072/ESP-0072. Ambas entidades se actualizan en una única transacción atómica para no desincronizarse. Cancelar no ejecuta UPDATE. A diferencia de ESP-0071, no valida unicidad del RUC. Tablas: tab_E (UPDATE), tab_RL (UPDATE).

## ESP-0074 — Eliminación de Datos Fiscales o Representación Legal

- **Versión / fecha:** 1.0.0 · 15/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0074 · **Artefactos:** INT-074, TBL-10, BTN-04, LBL-01, LBL-02, LBL-04, MSG-04, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «ConfiguracionGlobal» + «Eliminacion»: «El actor no cuenta con los permisos de eliminación necesarios.»
- Conexión: «Sin conexión con la base de datos db_siger.» · Tablas tab_E, tab_RL: «Las tablas requeridas no están inicializadas u operativas.»
- Empresa y representante cargados: «Debe existir un registro fiscal vigente cargado desde la vista de consulta (ILA-0072) para poder eliminarlo.»

**Procedimiento:**
1. Clic en BTN-04: muestra LBL-04 «¿Confirma que desea eliminar los datos fiscales y de representación legal?»
2. El actor confirma en LBL-04.
3. Transacción: elimina la empresa (tab_E) y el representante (tab_RL). Si alguna falla → revierte y muestra LBL-02 con MSG-04.
4. Confirma la transacción, limpia TBL-10, muestra LBL-01 «La eliminación fue realizada de manera correcta.», cierra LBL-04 y redirige al flujo de registro inicial.
5. Alternativo: cancelar en LBL-04 cierra el modal y retorna a la vista de consulta.

**Postcondición:** Registros de empresa y representante removidos o marcados inactivos en tab_E y tab_RL, sin uso posible en facturación ni contratos; INT-0072/TBL-10 vacío en modo de registro inicial (ILA-0071); conexión disponible.

**Notas:** Parte del registro cargado en ILA-0072/ESP-0072. Ambas bajas en una única transacción atómica; ante fallo (bloqueo o pérdida de conexión) se revierte todo con MSG-04. Cancelar no ejecuta ninguna baja. Según la política interna, la baja puede ser eliminación física (DELETE) o cambio de estado a inactivo (UPDATE). Tablas: tab_E y tab_RL (DELETE / UPDATE de estado). Nota: aunque el nombre dice «o», la especificación elimina siempre ambas entidades juntas.
