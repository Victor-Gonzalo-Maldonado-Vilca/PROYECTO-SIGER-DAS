# Especificaciones — MOD-03 Inventario y Repuestos

> Snapshot del Drive extraído el 2026-11-29. Fuente: carpeta «Elicitación de Requisitos». Se transcribe solo la última versión de cada documento. Ver [README](../README.md).

## ESP-0035 — Registrar Categoría de Productos y Servicios

- **Versión / fecha:** 1.0.0 · 15/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0035 · **Artefactos:** INT-035, TBL-27, BTN-51, INP-59, SEL-18, SEL-19, INP-60, BTN-01, BTN-02, MSG-103, MSG-104, MSG-105, MSG-106, MSG-107, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «GestionCategorias»: «El actor no cuenta con los permisos administrativos necesarios para registrar categorías.»
- Conexión: «Sin conexión con la base de datos db_siger.»
- Tabla Tab_categoria: «La tabla Tab_categoria no está inicializada u operativa.»
- Bloqueo de escritura en Tab_categoria: «La tabla Tab_categoria se encuentra bloqueada. Intente nuevamente.»
- Catálogo de tipos (Motos, Repuestos, Accesorios, Servicios de Taller) no cargado: «El catálogo de tipos de categoría no está disponible o desactualizado.»

**Procedimiento:**
1. El actor accede a Gestión de Categorías; se renderiza INT-035 y TBL-27 carga Tab_categoria (código, nombre, tipo, subcategoría, acciones).
2. BTN-51: habilita INP-59, SEL-18 e INP-60; SEL-19 queda deshabilitado y oculto.
3. Subcategorización dinámica: si el tipo es «Repuestos» o «Accesorios», SEL-19 se habilita, se muestra y carga «Repuesto» y «Accesorio»; en otro caso queda deshabilitado y oculto.
4. BTN-01: nombre vacío → MSG-103 «El campo Nombre de la Categoría es obligatorio. Por favor, complételo para continuar.»
5. Tipo no seleccionado → MSG-104 «Debe seleccionar el tipo de categoría. Por favor, elija una opción para continuar.»
6. Tipo Repuestos o Accesorios sin subcategoría → MSG-105 «Debe seleccionar la subcategoría correspondiente. Para el tipo seleccionado es obligatorio distinguir entre Repuesto y Accesorio.»
7. Nombre existente → MSG-106 «Ya existe una categoría registrada con el nombre ingresado. Por favor, utilice un nombre diferente para evitar la duplicidad en el catálogo.»
8. En una transacción inserta nombre, tipo, subcategoría (nula para Motos o Servicios de Taller) y descripción y confirma.
9. Agrega la fila a TBL-27, muestra MSG-107 «La categoría ha sido registrada exitosamente en el sistema.», limpia el formulario y oculta/deshabilita SEL-19.
10. Alternativo BTN-02: descarta los cambios, deshabilita el formulario y retorna a TBL-27.

**Postcondición:** Categoría persistida con nombre, tipo, subcategoría (si aplica) y descripción; ninguna de tipo Repuestos o Accesorios sin subcategoría y ninguna de tipo Motos o Servicios de Taller con subcategoría; sin nombres duplicados; TBL-27 actualizado sin recarga; formulario limpio; conexión disponible.

**Notas:** Exige nombre único, tipo obligatorio y subcategoría obligatoria para Repuestos/Accesorios antes del INSERT, en una transacción atómica. SEL-19 solo se habilita cuando el tipo requiere subcategoría; para Motos y Servicios de Taller se persiste sin subcategoría. Cualquier fallo de validación detiene el flujo sin INSERT. Tabla: Tab_categoria (INSERT).

## ESP-0036 — Consultar Categoría de Productos y Servicios

- **Versión / fecha:** 1.0.0 · 15/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0036 · **Artefactos:** INT-036, TBL-27, INP-61, BTN-52, BTN-53, BTN-54, BTN-60, MOD-14, MSG-108, MSG-109, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «ConsultaCategorias»: «El actor no cuenta con permisos de lectura sobre el módulo de Gestión de Categorías.»
- Conexión: «Sin conexión con la base de datos db_siger.» · Tablas Tab_categoria, Tab_producto: «Las tablas requeridas no están inicializadas u operativas.»

**Procedimiento:**
1. El actor accede a «Gestión de Categorías»; se renderiza INT-036 y se consultan todas las categorías de Tab_categoria ordenadas por código ASC.
2. Si no hay categorías: MSG-108 «No se encontraron categorías registradas en el sistema. Puede iniciar el registro de una nueva categoría.»
3. TBL-27 se carga con codigo, nombreCategoria, tipo, subcategoria, acciones.
4. Búsqueda (BTN-52 con INP-61): criterio vacío → «Debe ingresar un criterio de búsqueda válido.»; busca en nombreCategoria y tipo; sin resultados → MSG-109 «No se encontraron categorías que coincidan con el criterio de búsqueda ingresado. Verifique el dato e intente nuevamente.»; actualiza TBL-27.
5. Detalle (BTN-53 en una fila): obtiene la categoría por código y cuenta sus productos en Tab_producto; carga MOD-14 en modo SOLO_LECTURA (código, nombre, tipo, subcategoría, descripción, cantidad de productos) y lo muestra.
6. BTN-60: cierra MOD-14 y retorna a TBL-27.
7. Alternativo BTN-54: limpia INP-61, vuelve a consultar todas las categorías (codigo ASC) y actualiza TBL-27.

**Postcondición:** Operación solo de lectura (SELECT) sobre Tab_categoria y Tab_producto, sin alterar estructura ni contenido. TBL-27 refleja fielmente Tab_categoria; MOD-14 (incluida la cantidad de productos) corresponde a la categoría seleccionada. Conexión con db_siger disponible.

**Notas:** Estrictamente de lectura. Búsqueda por coincidencia parcial en nombre o tipo. La cantidad de productos o servicios en MOD-14 es relevante para la decisión de eliminación (ESP-0038). Nota: el texto de MSG-108 difiere de la ILA («...de una nueva categoría.» frente a «...de un nuevo perfil.»).

## ESP-0037 — Actualizar Categoría de Productos y Servicios

- **Versión / fecha:** 1.0.0 · 15/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0037 · **Artefactos:** INT-037, TBL-27, INP-61, BTN-52, BTN-55, MOD-15, INP-59, SEL-18, SEL-19, INP-60, BTN-01, BTN-02, MSG-103, MSG-104, MSG-105, MSG-106, MSG-110, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «GestionCategorias»: «El actor no cuenta con los permisos administrativos necesarios para modificar categorías.»
- Conexión: «Sin conexión con la base de datos db_siger.» · Tabla Tab_categoria: «La tabla Tab_categoria no está inicializada u operativa.»
- Bloqueo de escritura en Tab_categoria: «La tabla Tab_categoria se encuentra bloqueada. Intente nuevamente.»
- Fila seleccionada en TBL-27: «Debe seleccionar una categoría de la lista antes de editar.»

**Procedimiento:**
1. Acceso a «Gestión de Categorías»: renderiza INT-037 y carga todas las categorías en TBL-27.
2. Búsqueda opcional (BTN-52 con INP-61) por nombreCategoria y tipo.
3. BTN-55 en la fila: obtiene la categoría por código y precarga MOD-15 (INP-59, SEL-18, SEL-19, INP-60).
4. Estado inicial de SEL-19: tipo «Repuestos» o «Accesorios» → habilitado, visible y precargado; otro tipo → deshabilitado y oculto.
5. Cambio de SEL-18: a «Repuestos»/«Accesorios» habilita y muestra SEL-19; a otro tipo lo deshabilita, oculta y limpia.
6. BTN-01 y validaciones: nombre vacío → MSG-103 «El campo Nombre de la Categoría es obligatorio. Por favor, complételo para continuar.»; tipo nulo → MSG-104 «Debe seleccionar el tipo de categoría. Por favor, elija una opción para continuar.»; tipo «Repuestos»/«Accesorios» sin subcategoría → MSG-105 «Debe seleccionar la subcategoría correspondiente. Para el tipo seleccionado es obligatorio distinguir entre Repuesto y Accesorio.»
7. Si el nombre cambió y existe en otra categoría (excluyendo el código actual): MSG-106 «Ya existe una categoría registrada con el nombre ingresado. Por favor, utilice un nombre diferente para evitar la duplicidad en el catálogo.»
8. Transacción: actualiza Tab_categoria (nombreCategoria, tipo, subcategoria —NULO si «Motos» o «Servicios de Taller»—, descripcion) y confirma.
9. Cierra MOD-15, actualiza la fila de TBL-27 y muestra MSG-110 «La categoría ha sido actualizada exitosamente. Los cambios se verán reflejados en todos los productos y servicios asociados a esta categoría.»
10. Alternativo BTN-02: descarta cambios, cierra MOD-15 y retorna a TBL-27.

**Postcondición:** Tab_categoria con los nuevos valores; subcategorización consistente (sin subcategoría para Motos/Servicios de Taller, con subcategoría para Repuestos/Accesorios); sin nombres duplicados; TBL-27 actualizada sin recarga manual; MOD-15 cerrado; conexión disponible.

**Notas:** Editables nombre, tipo, subcategoría (cuando aplica) y descripción; la regla de subcategorización se reaplica dinámicamente. Regla de cierre: solo se persiste si el nombre es obligatorio y único, el tipo está seleccionado y la subcategoría existe cuando el tipo lo exige; cualquier fallo detiene el flujo sin UPDATE. Los cambios de tipo o subcategoría impactan la clasificación de los productos y servicios asociados.

## ESP-0038 — Eliminar Categoría de Productos y Servicios

- **Versión / fecha:** 1.0.0 · 15/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0038 · **Artefactos:** INT-038, TBL-27, INP-61, BTN-52, BTN-56, BTN-57, BTN-58, BTN-59, MOD-16, LBL-19, MSG-111, MSG-112, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «EliminacionCategorias»: «El actor no cuenta con los permisos administrativos de eliminación necesarios.»
- Conexión: «Sin conexión con la base de datos db_siger.» · Tablas Tab_categoria, Tab_producto: «Las tablas requeridas no están inicializadas u operativas.»
- Bloqueo de escritura en Tab_categoria: «La tabla Tab_categoria se encuentra bloqueada. Intente nuevamente.»
- Fila seleccionada en TBL-27: «Debe seleccionar una categoría de la lista antes de eliminar.»

**Procedimiento:**
1. Acceso a «Gestión de Categorías»: renderiza INT-038 y carga todas las categorías en TBL-27.
2. Búsqueda opcional (BTN-52 con INP-61) por nombreCategoria y tipo.
3. BTN-56 en la fila: obtiene la categoría por código y cuenta sus productos en Tab_producto; si > 0 → MSG-111 «No es posible eliminar la categoría seleccionada porque existen productos o servicios asociados a ella. Por favor, reclasifique o elimine dichos productos antes de proceder con la eliminación de la categoría.» y se detiene.
4. Muestra MOD-16 (nombre, tipo, subcategoría) y LBL-19 «¿Está seguro de que desea eliminar la categoría <nombre>? Esta acción es permanente e irreversible. La categoría eliminada no podrá recuperarse y deberá ser creada nuevamente si se requiere en el futuro.»
5. BTN-57: re-verifica productos asociados (condición de carrera); si > 0 → MSG-111 «No es posible eliminar la categoría: se detectaron productos o servicios asociados durante la confirmación.», cierra MOD-16 y se detiene.
6. Transacción: elimina la categoría de Tab_categoria y confirma; cierra MOD-16, quita la fila de TBL-27 y muestra MSG-112 «La categoría ha sido eliminada exitosamente del sistema. Esta acción no puede revertirse.»
7. Alternativo BTN-59 o BTN-58: cierra MOD-16 y retorna a TBL-27; el registro permanece intacto.

**Postcondición:** El registro ya no existe en Tab_categoria; ningún producto o servicio quedó sin categoría; TBL-27 actualizada sin recarga manual; MOD-16 cerrado; la conexión de la operación terminal se cierra de forma controlada.

**Notas:** La eliminación se bloquea con MSG-111 antes de abrir el modal si hay productos o servicios asociados; se re-verifica al confirmar (BTN-57) por si un producto se clasificó en la categoría entre la apertura del modal y la confirmación. Regla de cierre: solo se eliminan categorías sin productos ni servicios vinculados; BTN-58/BTN-59 preservan el registro.

## ESP-0049 — Configurar umbral mínimo de stock por producto

- **Versión / fecha:** 1.0.0 · 15/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0049 · **Artefactos:** INT-049, SEL-27, INP-74, BTN-01, BTN-02, BTN-03, TBL-35, LBL-33, MSG-133, MSG-134, MSG-135, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso CONFIGURACION en «ModuloInventario»: «El actor no cuenta con los permisos necesarios para configurar umbrales de stock.»
- Conexión: «Sin conexión con la base de datos db_siger.» · Tablas Tab_umbral_stock, Tab_producto: «Las tablas requeridas no están inicializadas u operativas.»
- Al menos un producto: «No existen productos registrados en el inventario. Registre productos antes de configurar umbrales.»
- Umbral independiente por producto (no hay umbral global); INSERT o UPDATE según exista umbral previo.

**Procedimiento:**
1. El actor accede a «Gestión de Alertas de Stock Mínimo», sección «Configuración de Umbrales»; se renderiza INT-049.
2. Carga TBL-35 (Producto, Stock actual, Umbral mínimo configurado, Semáforo, Acciones).
3. Caso A (nueva): selección en SEL-27 y INP-74 limpio. Caso B (edición): BTN-03 sobre la fila precarga SEL-27 (bloqueado) e INP-74.
4. BTN-01 (Guardar). Campos obligatorios (MSG-133, resaltando el campo): «El campo Producto es obligatorio. Por favor, complételo para continuar.» / «El campo Umbral mínimo es obligatorio. Por favor, complételo para continuar.»
5. Umbral ≤ 0 o no numérico → MSG-134 «El umbral ingresado no es válido. Debe ser un valor numérico mayor a cero.»
6. Si existe umbral para el producto → UPDATE; si no → INSERT en Tab_umbral_stock.
7. Recalcula el semáforo (verde / ámbar / rojo según stock actual vs umbral) y actualiza TBL-35.
8. MSG-135 «El umbral mínimo de stock ha sido configurado exitosamente.»
9. Alternativo BTN-02: descarta cambios y retorna a la vista principal de alertas.

**Postcondición:** Umbral persistido (INSERT o UPDATE) en Tab_umbral_stock, vinculado a un producto existente; TBL-35 con umbral y semáforo actualizados; conexión activa.

**Notas:** Patrón UPSERT. El recálculo del semáforo (LBL-33) se ejecuta tras la persistencia. Los umbrales son la referencia de ILA-0050 (generación de alertas) e ILA-0052 (resolución automática). Tab_producto: SELECT para validación y carga de SEL-27.

## ESP-0050 — Generar notificación automática de stock mínimo

- **Versión / fecha:** 1.0.0 · 15/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0050 · **Artefactos:** INT-050, MOD-22, TBL-35, TBL-36, LBL-33, MSG-136, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso de lectura en «ModuloInventario»: «El actor no cuenta con los permisos necesarios para visualizar alertas de stock.»
- Conexión: «Sin conexión con la base de datos db_siger.» · Tablas Tab_alerta_stock, Tab_umbral_stock: «Las tablas requeridas no están inicializadas u operativas.»
- Umbral configurado y ausencia de alerta duplicada: se evalúan dinámicamente durante el procedimiento (sin mensaje; el proceso termina sin alerta).

**Procedimiento:**
1. Evento automático: otro módulo (venta, salida o ajuste) actualiza el stock de un producto en db_siger; el sistema obtiene el producto afectado y renderiza INT-050.
2. Recupera el umbral de Tab_umbral_stock; si no existe, termina el proceso sin alerta.
3. Obtiene el stock actual de Tab_producto; si es mayor al umbral, termina sin alerta.
4. Si ya existe una alerta «Activa» para el producto en Tab_alerta_stock, termina sin generar duplicado.
5. Inserta en Tab_alerta_stock: id_producto, stock_alerta, umbral, fecha_generacion (fecha actual), estado «Activa».
6. Actualiza TBL-36, pone LBL-33 del producto en rojo y actualiza TBL-35.
7. Abre MOD-22 con MSG-136: «El producto <nombre> ha alcanzado su stock mínimo configurado.»
8. Alternativo: si el actor cierra MOD-22, la alerta permanece «Activa» en TBL-36 hasta su resolución automática (ILA-0052).

**Postcondición:** Alerta «Activa» persistida en Tab_alerta_stock con producto, stock, umbral y fecha; no existe más de una alerta activa por producto; TBL-36 actualizada y LBL-33 en rojo en TBL-35; conexión con db_siger abierta.

**Notas:** Proceso automático disparado por eventos de inventario de otros módulos; el actor no inicia la alerta. Tres condiciones consecutivas: umbral configurado, stock ≤ umbral, sin alerta activa previa (anti-duplicado). El registro conserva el historial tras la resolución (ILA-0052), cumpliendo la auditoría de EDU-0012. Cerrar MOD-22 no resuelve ni cancela la alerta. Tab_alerta_stock (INSERT), Tab_umbral_stock (SELECT).

## ESP-0051 — Visualizar estado de stock mediante semáforo

- **Versión / fecha:** 1.0.0 · 15/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0051 · **Artefactos:** INT-051, SEL-27, SEL-28, BTN-13, BTN-16, TBL-35, LBL-33, MSG-137, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso de lectura en «ModuloInventario»: «El actor no cuenta con los permisos necesarios para visualizar el estado de stock.»
- Conexión: «Sin conexión con la base de datos db_siger.» · Tablas Tab_producto, Tab_umbral_stock: «Las tablas requeridas no están inicializadas u operativas.»
- Puede existir o no umbral por producto; sin umbral se muestra «Sin configurar».

**Procedimiento:**
1. El actor accede a «Gestión de Alertas de Stock Mínimo», sección «Estado de Stock»; se renderiza INT-051.
2. Recupera todos los productos con stock (Tab_producto) y todos los umbrales (Tab_umbral_stock).
3. Por producto: sin umbral → «Sin configurar»; stock > umbral × MARGEN_HOLGURA → «verde»; stock > umbral → «ámbar»; si no → «rojo».
4. Carga TBL-35 (Producto, Stock actual, Umbral mínimo, Semáforo LBL-33).
5. Muestra SEL-28 (Todos, Verde, Ámbar, Rojo); si se elige un color distinto de «Todos» y se pulsa BTN-13, filtra; sin resultados → MSG-137 «No se encontraron productos con el nivel de stock seleccionado.» y TBL-35 vacía; si hay, carga el filtrado.
6. Alternativo BTN-16: limpia SEL-28 y restaura TBL-35 completa.

**Postcondición:** Tab_producto y Tab_umbral_stock sin modificaciones; TBL-35 consistente con stock y umbral vigentes; filtro de SEL-28 visible; conexión con db_siger abierta.

**Notas:** Operación de solo lectura (SELECT con cálculo en memoria). Rojo = stock ≤ umbral; ámbar = stock > umbral dentro del margen de holgura del negocio; verde = supera el umbral con holgura suficiente. SEL-28 figura en el catálogo sin ilaciones asignadas; se asocia aquí a ILA-0051. SEL-27 (Selector de Producto) se lista como referenciado en la carga de TBL-35.

## ESP-0052 — Resolver automáticamente alerta de stock mínimo al reabastecer

- **Versión / fecha:** 1.0.0 · 15/07/2026 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0052 · **Artefactos:** INT-052, TBL-35, TBL-36, LBL-33, MSG-174, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso de lectura en «ModuloInventario»: «El actor no cuenta con los permisos para visualizar el estado de alertas.»
- Conexión: «Sin conexión con la base de datos db_siger.» · Tablas Tab_alerta_stock, Tab_umbral_stock: «Las tablas requeridas no están inicializadas u operativas.»
- Existencia de alerta activa: se valida en el procedimiento (sin mensaje). Restricción: el historial no se elimina físicamente al resolverse.

**Procedimiento:**
1. Evento automático: otro módulo registra una entrada o reabastecimiento; el sistema obtiene el producto y renderiza INT-052.
2. Recupera el umbral de Tab_umbral_stock; si no existe, termina el proceso.
3. Obtiene el nuevo stock de Tab_producto; si es ≤ umbral, termina (la alerta sigue activa).
4. Obtiene la alerta activa del producto en Tab_alerta_stock; si no existe, termina.
5. UPDATE de la alerta: estado «Resuelta automáticamente», fecha_resolucion = fecha actual (sin borrar el registro).
6. Actualiza TBL-36; recalcula el semáforo (verde o ámbar) con stock y umbral, actualiza LBL-33 y TBL-35.
7. Muestra MSG-174: «El stock del producto <nombre> fue reabastecido y la alerta ha sido resuelta automáticamente.»
8. Alternativo (reabastecimiento insuficiente, stock ≤ umbral): alerta «Activa» y semáforo en rojo, sin actualizar Tab_alerta_stock.

**Postcondición:** Alerta en Tab_alerta_stock con estado «Resuelta automáticamente» y fecha de resolución, sin borrado físico; historial completo disponible para auditoría; TBL-36 actualizada y LBL-33 verde o ámbar en TBL-35; conexión con db_siger abierta.

**Notas:** Proceso automático disparado por reabastecimientos de otros módulos. Solo actúa si el nuevo stock supera el umbral y existe alerta activa. Conserva el historial según EDU-0012. A diferencia de las eliminaciones definitivas (ILA-0042, ILA-0047), la conexión no se cierra. Tab_alerta_stock (UPDATE), Tab_umbral_stock (SELECT).

## ESP-0053 — Registrar entrada de producto

- **Versión / fecha:** 01.00 · 14/07/26 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0053 · **Artefactos:** INT-0053, INT-0055, SEL-27, CHK-02, INP-90, INP-91, SEL-41, INP-74, INP-92, INP-93, INP-94, BTN-94, BTN-02, TBL-47, LBL-01, LBL-02, MSG-162, MSG-163, MSG-164, MSG-165, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «GestionInventario»: «El actor no cuenta con los permisos necesarios.»
- Tablas Tab_producto, Tab_categoria, Tab_movimiento_producto: «Sin conexión con la base de datos db_siger.» · Tablas Tab_producto, Tab_categoria: «Las tablas requeridas no están inicializadas u operativas.»
- Al menos una categoría en Tab_categoria: «No existen categorías registradas para asociar productos nuevos.»

**Procedimiento:**
1. El actor accede a INT-0053; se carga SEL-27 (origen Tab_producto) y se muestra CHK-02.
2. Sin CHK-02: toma el producto de SEL-27; si no hay selección: «Debe seleccionar un producto existente o marcar 'Es producto nuevo'.» en LBL-02.
3. Con CHK-02: muestra INP-90, INP-91, SEL-41 (origen Tab_categoria), INP-74, INP-92 (texto manual o escaneo) y lee sus valores.
4. Lee cantidad (INP-93) y observación opcional (INP-94); el actor pulsa BTN-94.
5. Obligatorios (nuevo: nombre, categoría, stock mínimo, código; existente: producto): MSG-162 «El campo {nombre} es obligatorio. Por favor, complételo para continuar.» en LBL-02.
6. Cantidad no numérica positiva, o stock mínimo (si es nuevo) no numérico positivo: MSG-163 «El valor ingresado no tiene un formato numérico válido.»
7. Producto nuevo con código existente en Tab_producto: MSG-164 «El código de barras/QR ya se encuentra registrado para otro producto.»
8. Transacción: nuevo → INSERT en Tab_producto (nombre, descripción, categoría, stockMinimo, codigoBarras, stockActual = cantidad); existente → UPDATE stockActual = stock + cantidad. Registra en Tab_movimiento_producto (producto, tipo «Entrada», cantidad, fecha, usuario, observación). Confirma.
9. Actualiza TBL-47 en INT-0055; LBL-01 con MSG-165 «La entrada del producto ha sido registrada exitosamente en el inventario.»; limpia INT-0053 y retorna a INT-0055.
10. Alternativo BTN-02: descarta cambios y retorna a INT-0055.

**Postcondición:** Producto persistido con stock actualizado; movimiento «Entrada» vinculado al producto y usuario; sin códigos de barras/QR duplicados; TBL-47 actualizada; formulario limpio y disponible para otro registro; conexión con db_siger abierta.

**Notas:** Producto (INSERT o UPDATE) y movimiento se ejecutan en una sola transacción atómica; si un paso falla se revierte todo. La duplicidad de código solo se valida para producto nuevo (SEL-27 ya garantiza unicidad al provenir de Tab_producto). Cancelar no afecta la base de datos.

## ESP-0054 — Registrar Salida de Producto

- **Versión / fecha:** 01.00 · 14/07/26 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0054 · **Artefactos:** INT-0054, INT-0055, SEL-27, LBL-42, SEL-43, SEL-44, INP-95, BTN-95, BTN-02, TBL-47, LBL-01, LBL-02, LBL-33, MSG-162, MSG-163, MSG-166, MSG-167, MSG-168, MSG-169, MSG-170, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «GestionInventario»: «El actor no cuenta con los permisos necesarios.»
- Tablas Tab_producto, Tab_movimiento_producto: «Sin conexión con la base de datos db_siger.» · «Las tablas requeridas no están inicializadas u operativas.»
- Al menos un producto con stock > 0: «No existen productos con stock disponible para registrar una salida.»

**Procedimiento:**
1. El actor accede a INT-0054; se carga SEL-27 (origen Tab_producto).
2. Sin producto seleccionado: MSG-166 «Debe seleccionar un producto para continuar.» en LBL-02. Con producto: consulta el stock y lo muestra en LBL-42.
3. SEL-43 (tipo «Mecánico» o «Cliente») filtra SEL-44; sin tipo o destino: MSG-167 «Debe seleccionar un destino: mecánico o cliente.»
4. Lee la cantidad (INP-95); el actor pulsa BTN-95. Vacía: MSG-162; no numérica positiva: MSG-163.
5. Cantidad > stock actual: MSG-168 «No es posible registrar la salida: el stock disponible es insuficiente para la cantidad solicitada.»
6. Nuevo stock = stock − cantidad. Transacción: registra en Tab_movimiento_producto (producto, tipo «Salida», cantidad, destino, tipoDestino, fecha, usuario) y actualiza stockActual en Tab_producto; confirma.
7. Si nuevo stock < stock mínimo: muestra MSG-170 y LBL-33 en INT-0055.
8. Actualiza TBL-47 en INT-0055; LBL-01 con MSG-169 «La salida del producto ha sido registrada exitosamente.»; limpia INT-0054 y retorna a INT-0055.
9. Alternativo BTN-02: descarta cambios y retorna a INT-0055.

**Postcondición:** Movimiento «Salida» vinculado a producto, destino y usuario; stock descontado exactamente; TBL-47 actualizada; si stock < mínimo, LBL-33 y MSG-170 visibles; formulario limpio y disponible; conexión con db_siger abierta.

**Notas:** Movimiento y actualización de stock en una sola transacción atómica (evita salidas sin descuento o descuentos sin respaldo). La evaluación de stock bajo mínimo ocurre tras confirmar la transacción y es informativa, no bloquea el registro. Cancelar no afecta la base de datos.

## ESP-0055 — Consultar Información de Inventario

- **Versión / fecha:** 01.00 · 14/07/26 · **Estado:** Pendiente · **Importancia:** Vital
- **Actores:** ACT-0001 · **Ilación:** ILA-0055 · **Artefactos:** INT-0055, TBL-47, INP-96, SEL-42, BTN-13, BTN-16, BTN-97, BTN-96, BTN-15, MOD-23, TBL-48, LBL-02, LBL-33, MSG-171, MSG-172, MSG-173, CCI-01

**Precondición (validaciones):**
- Sesión válida: «Sesión no válida o expirada.»
- Permiso «LecturaInventario»: «El actor no cuenta con los permisos necesarios.»
- Tablas Tab_producto, Tab_movimiento_producto: «Sin conexión con la base de datos db_siger.» · «Las tablas requeridas no están inicializadas u operativas.»
- Tab_producto vacía no bloquea (resultado válido, ver MSG-172).

**Procedimiento:**
1. El actor accede a INT-0055; consulta inicial a Tab_producto (nombre, categoría, stockActual, stockMinimo, codigoBarras).
2. Filtros: con BTN-13 y criterio en INP-96 (nombre o código) y/o categoría en SEL-42, reconsulta filtrando.
3. Marca con LBL-33 los productos con stockActual < stockMinimo.
4. Sin resultados con filtro: TBL-47 vacía y MSG-171 «No se encontraron productos que coincidan con los criterios de búsqueda.»; sin filtro: MSG-172 «No hay productos registrados en el inventario.»; si hay, muestra TBL-47.
5. BTN-97: reejecuta la consulta con los filtros vigentes.
6. BTN-16: limpia INP-96 y SEL-42 y reconsulta todo.
7. BTN-96 sin fila seleccionada en TBL-47: «Debe seleccionar un producto para ver su historial.» en LBL-02. Con fila: abre MOD-23 y consulta Tab_movimiento_producto (tipo, cantidad, destino, fecha, usuario) del producto, orden fecha DESC; vacío → TBL-48 vacía y MSG-173 «No se encontraron movimientos registrados para el producto seleccionado.»; si hay, muestra TBL-48.
8. BTN-15: cierra MOD-23 y retorna a INT-0055.

**Postcondición:** TBL-47 sincronizada con Tab_producto según filtros; TBL-48 con el historial cronológico del producto; sin modificaciones en Tab_producto ni Tab_movimiento_producto; conexión disponible.

**Notas:** Solo lectura (sin transacción); la ausencia de productos o movimientos es un resultado legítimo cubierto por MSG-171/172/173. BTN-97 preserva los filtros vigentes; BTN-16 los reinicia (distinción formalizada aquí, no explícita en la ilación). BTN-13 figura solo en artefactos de la ilación; se mantuvo el disparo explícito y se recomienda validar con el actor si el filtrado debe ser reactivo (on-change) en INP-96/SEL-42.
