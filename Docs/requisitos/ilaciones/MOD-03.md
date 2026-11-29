# Ilaciones — MOD-03 Inventario y Repuestos

> Snapshot del Drive extraído el 2026-11-29. Fuente: carpeta «Elicitación de Requisitos». Se transcribe solo la última versión de cada documento. Ver [README](../README.md).

## ILA-0035 — Registrar Categoría de Productos y Servicios

- **Versión / fecha:** 01.00 · 23/06/2026 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0009 · **Especificación:** ESP-DDDD (sin asignar en el documento) · **Artefactos:** INT-035, CCI-01

**Precondición:** El actor inició sesión con un perfil con permisos administrativos de escritura sobre Gestión de Categorías. db_siger activa; Tab_categoria operativa y sin bloqueos para INSERT. El catálogo de tipos está cargado para SEL-18 (Motos, Repuestos, Accesorios, Servicios de Taller), con la distinción de subcategorías Repuesto y Accesorio. No existe una categoría con el mismo nombre. El actor conoce la distinción del negocio: Repuesto (pieza que reemplaza un componente dañado o desgastado: filtros, pastillas de freno, pistones) y Accesorio (elemento adicional no esencial al funcionamiento: cascos, espejos decorativos, fundas de asiento).

**Flujo principal:**
1. El actor accede al módulo Gestión de Categorías desde el menú principal.
2. El sistema carga INT-035 (Pantalla de Gestión de Categorías de Productos y Servicios) y consulta Tab_categoria.
3. Muestra TBL-27 con columnas Código, Nombre de Categoría, Tipo, Subcategoría y Acciones.
4. El actor presiona BTN-51 (Nueva Categoría).
5. El sistema habilita el formulario: INP-59 (Nombre de la Categoría), SEL-18 (Tipo de Categoría), INP-60 (Descripción de la Categoría).
6. El actor ingresa el nombre en INP-59 (p. ej. "Motos de Trabajo", "Repuestos de Motor", "Servicios de Mantenimiento").
7. Selecciona el tipo en SEL-18: Motos, Repuestos, Accesorios o Servicios de Taller.
8. Si el tipo es "Repuestos" o "Accesorios", el sistema habilita SEL-19 (Subcategoría) con las opciones mutuamente excluyentes "Repuesto" y "Accesorio".
9. Si el tipo es "Motos" o "Servicios de Taller", SEL-19 permanece deshabilitado y oculto.
10. Con SEL-19 habilitado, el actor elige "Repuesto" o "Accesorio" según la definición del negocio.
11. Ingresa en INP-60 la descripción (alcance, propósito y criterios de clasificación).
12. Presiona BTN-01 (Guardar).
13. El sistema verifica INP-59; si está vacío, muestra MSG-103 resaltando el campo y suspende.
14. Verifica SEL-18; sin selección, muestra MSG-104 y detiene.
15. Si SEL-19 está habilitado y sin selección, muestra MSG-105 y detiene.
16. Verifica en Tab_categoria que el nombre no esté registrado; si lo está, muestra MSG-106 y detiene.
17. Ejecuta INSERT en Tab_categoria con nombre, tipo, subcategoría (cuando aplique) y descripción.
18. Agrega la fila a TBL-27 sin recarga manual.
19. Muestra MSG-107.
20. Limpia el formulario y deshabilita SEL-19.

**Flujos alternativos:**
- BTN-02 (Cancelar) antes de BTN-01: descarta los datos, deshabilita el panel de captura y regresa a TBL-27 sin escribir en db_siger.

**Reglas y mensajes:**
- Subcategorización: los tipos Repuestos y Accesorios exigen subcategoría (Repuesto o Accesorio); Motos y Servicios de Taller no la usan.
- MSG-103: "El campo Nombre de la Categoría es obligatorio. Por favor, complételo para continuar."
- MSG-104: "Debe seleccionar el tipo de categoría. Por favor, elija una opción para continuar."
- MSG-105: "Debe seleccionar la subcategoría correspondiente. Para el tipo seleccionado es obligatorio distinguir entre Repuesto y Accesorio."
- MSG-106: "Ya existe una categoría registrada con el nombre ingresado. Por favor, utilice un nombre diferente para evitar la duplicidad en el catálogo."
- MSG-107: "La categoría ha sido registrada exitosamente en el sistema."

**Postcondición:** Nueva categoría persistida en Tab_categoria con nombre, tipo, subcategoría (si corresponde) y descripción. Ninguna categoría de tipo Repuestos o Accesorios queda sin subcategoría. TBL-27 refleja la nueva categoría de inmediato. Validaciones previas al INSERT. La conexión con db_siger permanece abierta.

**Datos y controles:** Tab_categoria (INSERT). INT-035 Pantalla de Gestión de Categorías de Productos y Servicios · INP-59 Nombre · INP-60 Descripción · SEL-18 Tipo (Motos, Repuestos, Accesorios, Servicios de Taller) · SEL-19 Subcategoría (solo con Repuestos o Accesorios; Repuesto / Accesorio) · BTN-01 Guardar · BTN-02 Cancelar · BTN-51 Nueva Categoría · TBL-27 Categorías registradas · MSG-103 a MSG-106 errores · MSG-107 confirmación.

## ILA-0036 — Consultar Categoría de Productos y Servicios

- **Versión / fecha:** 01.00 · 23/06/2026 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0009 · **Especificación:** ESP-DDDD (sin asignar; existe ESP-0036) · **Artefactos:** INT-036, CCI-01

**Precondición:** El actor inició sesión con credenciales válidas y un perfil con al menos permisos de lectura sobre el módulo Gestión de Categorías. db_siger activa y con capacidad de respuesta para SELECT sobre Tab_categoria; Tab_categoria íntegra y sin bloqueos (fuente del listado y del detalle). Puede haber o no categorías registradas; el sistema maneja ambos casos. Tab_producto disponible para indicar cuántos productos o servicios están clasificados bajo la categoría.

**Flujo principal:**
1. El actor accede al módulo Gestión de Categorías desde el menú principal.
2. El sistema carga INT-036 (Pantalla de Gestión de Categorías de Productos y Servicios) y ejecuta un SELECT sobre Tab_categoria para recuperar las categorías vigentes.
3. Presenta el resultado en TBL-27 (Código, Nombre de Categoría, Tipo, Subcategoría, Acciones), ordenado por código ascendente.
4. Si Tab_categoria está vacía, muestra MSG-108 en el área de TBL-27.
5. El actor puede ingresar un término en INP-61 (nombre de categoría o tipo) y presionar BTN-52 (Buscar Categoría).
6. El sistema ejecuta un SELECT filtrado por coincidencia parcial en nombre y tipo y actualiza TBL-27 solo con las coincidencias.
7. Si no hay resultados, muestra MSG-109 en el área de TBL-27.
8. El actor presiona BTN-53 (Ver Detalle de Categoría) en la fila deseada.
9. El sistema consulta Tab_categoria por código exacto y cuenta en Tab_producto los productos o servicios de esa categoría.
10. Abre MOD-14 (Modal de Detalle de Categoría) en solo lectura: Código, Nombre, Tipo, Subcategoría (si aplica), Descripción y Cantidad de Productos o Servicios asociados.
11. El actor revisa la información y presiona BTN-60 (Cerrar) para volver a TBL-27.

**Flujos alternativos:**
- BTN-54 (Limpiar Filtro de Categorías): limpia INP-61 y vuelve a ejecutar el SELECT general, recargando TBL-27 con todas las categorías.

**Reglas y mensajes:**
- MSG-108: «No se encontraron categorías registradas en el sistema. Puede iniciar el registro de un nuevo perfil.»
- MSG-109: «No se encontraron categorías que coincidan con el criterio de búsqueda ingresado. Verifique el dato e intente nuevamente.»

**Postcondición:** El actor visualiza el listado completo o filtrado y el detalle de cada categoría (tipo, subcategoría, descripción, cantidad de productos o servicios), fiel y en tiempo real respecto a Tab_categoria y Tab_producto. Operación estrictamente de lectura, sin modificar datos. La conexión con db_siger permanece abierta para encadenar actualización o eliminación en la misma sesión.

**Datos y controles:** Tab_categoria (SELECT), Tab_producto (SELECT). INT-036 Pantalla de Gestión de Categorías · INP-61 Búsqueda por nombre o tipo · BTN-52 Buscar · BTN-53 Ver Detalle · BTN-54 Limpiar Filtro · BTN-60 Cerrar MOD-14 · TBL-27 Lista de categorías · MOD-14 Detalle (solo lectura) · MSG-108 Sin categorías · MSG-109 Sin resultados.

## ILA-0037 — Actualizar Categoría de Productos y Servicios

- **Versión / fecha:** 01.00 · 23/06/2026 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0009 · **Especificación:** ESP-DDDD (sin asignar; existe ESP-0037) · **Artefactos:** INT-037, CCI-01

**Precondición:** El actor inició sesión con credenciales válidas y un perfil con permisos administrativos de escritura sobre Gestión de Categorías (los cambios impactan la clasificación de los productos y servicios ya asociados). db_siger activa para SELECT previo y UPDATE atómico sobre Tab_categoria, íntegra y sin bloqueos. Existe al menos una categoría y el actor la seleccionó desde TBL-27. El actor conoce el impacto de cambiar tipo o subcategoría sobre los productos clasificados.

**Flujo principal:**
1. El actor accede al módulo Gestión de Categorías desde el menú principal.
2. El sistema carga INT-037 y consulta Tab_categoria, mostrando el resultado en TBL-27.
3. El actor localiza la categoría con INP-61 + BTN-52 (Buscar Categoría) o recorriendo TBL-27.
4. Presiona BTN-55 (Editar Categoría) en la fila.
5. El sistema consulta Tab_categoria por código exacto y abre MOD-15 (Modal de Edición de Categoría) precargado: INP-59 (Nombre), SEL-18 (Tipo), SEL-19 (Subcategoría, si aplica), INP-60 (Descripción).
6. Regla de subcategorización sobre el estado actual: tipo «Repuestos» o «Accesorios» → SEL-19 habilitado y precargado; «Motos» o «Servicios de Taller» → SEL-19 deshabilitado y oculto.
7. El actor modifica INP-59, INP-60 y/o SEL-18. Cambio a «Repuestos»/«Accesorios» habilita SEL-19; cambio a «Motos»/«Servicios de Taller» lo deshabilita, oculta y limpia.
8. Presiona BTN-01 (Guardar).
9. Valida INP-59 no vacío (MSG-103, resalta el campo), SEL-18 seleccionado (MSG-104) y, si SEL-19 está habilitado, que tenga selección (MSG-105).
10. Si el nombre cambió, verifica que no exista en otra categoría (excluyendo el registro actual); si existe, MSG-106.
11. Superadas las validaciones, ejecuta UPDATE sobre Tab_categoria (nombre, tipo, subcategoría, descripción).
12. Cierra MOD-15, actualiza la fila en TBL-27 sin recarga manual y muestra MSG-110.

**Flujos alternativos:**
- BTN-02 (Cancelar) en MOD-15 antes de guardar: descarta las modificaciones, cierra MOD-15 sin UPDATE y vuelve a TBL-27 sin alteraciones.

**Reglas y mensajes:**
- Regla de subcategorización: «Repuestos»/«Accesorios» exigen subcategoría; «Motos»/«Servicios de Taller» no la llevan.
- MSG-103: «El campo Nombre de la Categoría es obligatorio. Por favor, complételo para continuar.»
- MSG-104: «Debe seleccionar el tipo de categoría. Por favor, elija una opción para continuar.»
- MSG-105: «Debe seleccionar la subcategoría correspondiente. Para el tipo seleccionado es obligatorio distinguir entre Repuesto y Accesorio.»
- MSG-106: «Ya existe una categoría registrada con el nombre ingresado. Por favor, utilice un nombre diferente para evitar la duplicidad en el catálogo.»
- MSG-110: «La categoría ha sido actualizada exitosamente. Los cambios se verán reflejados en todos los productos y servicios asociados a esta categoría.»

**Postcondición:** Nuevos valores (nombre, tipo, subcategoría, descripción) persistidos en Tab_categoria. Regla de subcategorización garantizada. TBL-27 de INT-037 refleja el cambio de inmediato. Integridad del catálogo por validaciones de obligatoriedad, tipo/subcategoría y unicidad de nombre previas al UPDATE. Conexión con db_siger abierta.

**Datos y controles:** Tab_categoria (UPDATE). INT-037 Pantalla de Gestión de Categorías · INP-59 Nombre · INP-60 Descripción · INP-61 Búsqueda · SEL-18 Tipo · SEL-19 Subcategoría (condicional, precargada) · BTN-01 Guardar · BTN-02 Cancelar · BTN-52 Buscar · BTN-55 Editar Categoría · TBL-27 Lista de categorías · MOD-15 Edición · MSG-103/104/105/106 errores · MSG-110 confirmación.

## ILA-0038 — Eliminar Categoría de Productos y Servicios

- **Versión / fecha:** 01.00 · 23/06/2026 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0009 · **Especificación:** ESP-DDDD (sin asignar; existe ESP-0038) · **Artefactos:** INT-038, CCI-01

**Precondición:** El actor inició sesión con credenciales válidas y un perfil con permisos administrativos de eliminación sobre Gestión de Categorías. db_siger activa para la verificación de integridad referencial (SELECT) y el DELETE atómico sobre Tab_categoria, íntegra y sin bloqueos. Tab_producto disponible para verificar productos o servicios asociados: una categoría con productos o servicios asociados no puede eliminarse hasta que se reclasifiquen o den de baja. Existe al menos una categoría y el actor la seleccionó desde TBL-27.

**Flujo principal:**
1. El actor accede al módulo Gestión de Categorías desde el menú principal.
2. El sistema carga INT-038 y consulta Tab_categoria, mostrando el resultado en TBL-27.
3. El actor localiza la categoría con INP-61 + BTN-52 (Buscar Categoría) o recorriendo TBL-27.
4. Presiona BTN-56 (Eliminar Categoría) en la fila.
5. El sistema consulta Tab_producto para verificar productos o servicios clasificados bajo la categoría.
6. Si existen, muestra MSG-111 y detiene el proceso sin operar sobre la base de datos.
7. Si no existen, abre MOD-16 (Modal de Confirmación de Eliminación de Categoría) con nombre, tipo y subcategoría (si aplica) y LBL-19 con la advertencia.
8. El actor lee la advertencia y presiona BTN-57 (Confirmar Eliminación de Categoría).
9. El sistema ejecuta DELETE sobre Tab_categoria.
10. Cierra MOD-16, quita la fila de TBL-27 sin recarga manual y muestra MSG-112.

**Flujos alternativos:**
- BTN-59 (Cerrar) o BTN-58 (Cancelar) en MOD-16 antes de BTN-57: cierra el modal sin DELETE y vuelve a TBL-27 con el listado intacto.

**Reglas y mensajes:**
- Solo se eliminan categorías sin productos ni servicios asociados.
- MSG-111: «No es posible eliminar la categoría seleccionada porque existen productos o servicios asociados a ella. Por favor, reclasifique o elimine dichos productos antes de proceder con la eliminación de la categoría.»
- LBL-19: «¿Está seguro de que desea eliminar la categoría [Nombre de la Categoría]? Esta acción es permanente e irreversible. La categoría eliminada no podrá recuperarse y deberá ser creada nuevamente si se requiere en el futuro.»
- MSG-112: «La categoría ha sido eliminada exitosamente del sistema. Esta acción no puede revertirse.»

**Postcondición:** El registro ya no existe en Tab_categoria (baja permanente e irreversible, no recuperable desde la interfaz). Ningún producto queda sin categoría gracias a la verificación previa. TBL-27 de INT-038 refleja el listado actualizado. La conexión con db_siger se cierra de forma controlada tras la operación terminal.

**Datos y controles:** Tab_categoria (DELETE), Tab_producto (SELECT). INT-038 Pantalla de Gestión de Categorías · INP-61 Búsqueda · BTN-52 Buscar · BTN-56 Eliminar Categoría · BTN-57 Confirmar Eliminación · BTN-58 Cancelar · BTN-59 Cerrar · TBL-27 Lista de categorías · MOD-16 Confirmación · LBL-19 Advertencia · MSG-111 bloqueo · MSG-112 confirmación.

## ILA-0049 — Configurar umbral mínimo de stock por producto

- **Versión / fecha:** 01.00 · 1/07/26 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0012 · **Especificación:** ESP-DDDD (sin asignar) · **Artefactos:** INT-049, CCI-01

**Precondición:** El actor inició sesión con un perfil con permisos de configuración sobre el módulo de inventario. db_siger activa; Tab_umbral_stock disponible (referencia de las comparaciones automáticas al generar o resolver alertas). El producto debe existir en Tab_producto (sin configuraciones huérfanas). El umbral es configurable de forma independiente por producto (un umbral único generaría alertas inexactas).

**Flujo principal:**
1. El actor accede a INT-049 (Gestión de Alertas de Stock Mínimo), sección Configuración de Umbrales.
2. El sistema muestra TBL-35 con productos, stock actual y umbral mínimo configurado (si existe).
3. El actor selecciona el producto en SEL-27, o presiona BTN-03 (Editar) sobre un producto ya configurado en TBL-35.
4. Nueva configuración: SEL-27 e INP-74 vacíos; edición: SEL-27 precargado (bloqueado) e INP-74 con el valor vigente.
5. El actor ingresa el umbral en INP-74 y presiona BTN-01 (Guardar).
6. Valida que producto y umbral no estén vacíos; si no, MSG-133 y detiene.
7. Valida umbral numérico mayor a cero; si no, MSG-134 y detiene.
8. Si ya existe umbral para el producto en Tab_umbral_stock ejecuta UPDATE; si no, INSERT.
9. Actualiza TBL-35 y recalcula el color semáforo del producto según el stock actual.
10. Muestra MSG-135.

**Flujos alternativos:**
- BTN-02 (Cancelar): descarta los datos y retorna a la vista principal de INT-049 sin INSERT ni UPDATE.

**Reglas y mensajes:**
- MSG-133: «El campo [nombre del campo] es obligatorio. Por favor, complételo para continuar.»
- MSG-134: «El umbral ingresado no es válido. Debe ser un valor numérico mayor a cero.»
- MSG-135: «El umbral mínimo de stock ha sido configurado exitosamente.»

**Postcondición:** El umbral queda persistido en Tab_umbral_stock (nuevo o actualizado) como referencia para generar o resolver alertas automáticamente. TBL-35 refleja el umbral y el semáforo recalculado de inmediato. Umbral válido y vinculado a un producto existente, para las comparaciones de ILA-0049 e ILA-0051. La conexión con db_siger permanece abierta.

**Datos y controles:** Tab_umbral_stock (INSERT o UPDATE), Tab_producto (SELECT, validación de existencia). INT-049 Pantalla de Gestión de Alertas de Stock Mínimo (configuración de umbrales, semáforo y listado de alertas) · SEL-27 Selector de producto · INP-74 Umbral mínimo · BTN-01 Guardar · BTN-02 Cancelar (cierra sin persistir) · BTN-03 Editar umbral desde TBL-35 · TBL-35 Productos con stock actual, umbral, color semáforo y acción de edición · MSG-133 Campo obligatorio · MSG-134 Umbral inválido · MSG-135 Configuración exitosa.
- Nota: la postcondición cita ILA-0049 e ILA-0051 para comparaciones; la ESP cita ILA-0050 (generación) e ILA-0052 (resolución).

## ILA-0050 — Generar notificación automática de stock mínimo

- **Versión / fecha:** 01.00 · 1/07/26 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0012 · **Especificación:** ESP-DDDD (corresponde a ESP-0050) · **Artefactos:** INT-050, CCI-01

**Precondición:** El actor tiene sesión iniciada y permisos de visualización sobre el módulo de inventario (la alerta la genera el sistema automáticamente, pero el actor debe estar habilitado para recibirla). db_siger activa al ejecutarse un movimiento de inventario. Tab_alerta_stock disponible (persiste cada alerta, incluidas las resueltas o desactivadas, para auditoría). Existe un umbral mínimo configurado en Tab_umbral_stock para el producto cuyo stock disminuyó. No existe ya una alerta «Activa» para el mismo producto en Tab_alerta_stock.

**Flujo principal:**
1. El sistema detecta una actualización del stock de un producto por un movimiento de inventario (venta, salida o ajuste) registrado en otro módulo.
2. Recupera de Tab_umbral_stock el umbral mínimo del producto.
3. Compara el stock actual con el umbral.
4. Si el stock es mayor al umbral, no genera alerta y finaliza.
5. Si es menor o igual, valida si ya existe una alerta «Activa» para el producto en Tab_alerta_stock.
6. Si ya existe, no genera una nueva y finaliza.
7. Si no existe, inserta en Tab_alerta_stock: producto, stock al momento de la alerta, umbral, fecha de generación y estado «Activa».
8. Actualiza TBL-36 con la nueva alerta.
9. Cambia el semáforo LBL-33 del producto en TBL-35 a rojo.
10. Muestra MOD-22 con MSG-136.

**Flujos alternativos:**
- Si el actor cierra MOD-22 sin otra acción, la alerta se conserva «Activa» en TBL-36 hasta que se resuelva automáticamente.

**Reglas y mensajes:**
- MSG-136: «El producto [nombre del producto] ha alcanzado su stock mínimo configurado.»

**Postcondición:** Alerta persistida en Tab_alerta_stock con estado «Activa», producto, stock, umbral y fecha de generación; queda trazable incluso tras resolverse. TBL-36 y TBL-35 de INT-050 reflejan de inmediato la alerta y el semáforo rojo. La validación de umbral y anti-duplicado garantiza alertas reales y únicas. La conexión con db_siger permanece abierta.

**Datos y controles:** Tab_alerta_stock (INSERT), Tab_umbral_stock (SELECT, validación de umbral). INT-050 Pantalla de Gestión de Alertas de Stock · MOD-22 Ventana emergente de notificación de stock mínimo · TBL-36 Alertas de stock mínimo (producto, stock al momento de la alerta, umbral, fecha de generación, fecha de resolución, estado: Activa, Resuelta automáticamente o Desactivada manualmente) · TBL-35 Productos con stock actual, umbral mínimo y semáforo · LBL-33 Indicador semáforo de nivel de stock · MSG-136 Notificación de stock mínimo.

## ILA-0051 — Visualizar estado de stock mediante semáforo

- **Versión / fecha:** 01.00 · 1/07/26 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0012 · **Especificación:** ESP-DDDD (corresponde a ESP-0051) · **Artefactos:** INT-051, CCI-01

**Precondición:** El actor inició sesión con credenciales válidas y permisos de lectura sobre el módulo de inventario. db_siger activa. Tab_producto (stock actual) y Tab_umbral_stock (umbral mínimo) disponibles. Un producto puede no tener umbral configurado: en ese caso se indica explícitamente «Sin configurar» en lugar de asignarle un color arbitrario.

**Flujo principal:**
1. El actor accede a INT-051, sección Estado de Stock.
2. El sistema recupera de Tab_producto los productos con su stock actual.
3. Recupera de Tab_umbral_stock el umbral mínimo de cada producto.
4. Calcula la relación stock/umbral por producto:
   - Sin umbral: LBL-33 en estado «Sin configurar» (sin clasificación).
   - Stock supera el umbral en un margen de holgura definido por el negocio: verde.
   - Stock entre el umbral mínimo y el margen de holgura: ámbar.
   - Stock menor o igual al umbral: rojo.
5. Actualiza TBL-35 con Producto, Stock actual, Umbral mínimo y color semáforo.
6. Muestra SEL-28 para filtrar por color.
7. El actor selecciona opcionalmente un color en SEL-28 y presiona BTN-13 (Buscar).
8. El sistema filtra TBL-35 por el color seleccionado.
9. Si no hay coincidencias, muestra MSG-137 y TBL-35 vacía.

**Flujos alternativos:**
- BTN-16 (Limpiar filtros): descarta el criterio de SEL-28 y restaura TBL-35 completa sin filtro.

**Reglas y mensajes:**
- MSG-137 (escrito «MSH-137» en el procedimiento): «No se encontraron productos con el nivel de stock seleccionado.»

**Postcondición:** TBL-35 de INT-051 refleja el semáforo exacto de cada producto según stock y umbral vigente. El filtro de SEL-28 permanece visible tras la consulta. No se modifica Tab_producto ni Tab_umbral_stock (solo lectura y cálculo derivado). La conexión con db_siger permanece abierta.

**Datos y controles:** Tab_producto (SELECT), Tab_umbral_stock (SELECT). INT-051 Pantalla de Gestión de Alertas de Stock Mínimo · SEL-28 Filtro por color semáforo (Todos, Verde, Ámbar, Rojo) · BTN-13 Buscar · BTN-16 Limpiar filtros · LBL-33 Semáforo (verde, ámbar, rojo o sin configurar) · TBL-35 Productos con stock actual, umbral mínimo y semáforo · MSG-137 Sin productos para el color seleccionado.

## ILA-0052 — Resolver automáticamente alerta de stock mínimo al reabastecer

- **Versión / fecha:** 01.00 · 01/07/26 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0012 · **Especificación:** ESP-DDDD (corresponde a ESP-0052) · **Artefactos:** INT-052, CCI-01

**Precondición:** El actor tiene sesión iniciada y permisos de visualización sobre el módulo de inventario (la resolución es automática, pero el actor debe poder consultar el nuevo estado). db_siger activa al ejecutarse el reabastecimiento. Tab_alerta_stock disponible. Existe una alerta «Activa» para el producto reabastecido. El historial de la alerta no se elimina físicamente al resolverse (evidencia para auditoría).

**Flujo principal:**
1. El sistema detecta una actualización del stock de un producto por un reabastecimiento registrado en otro módulo.
2. Recupera de Tab_umbral_stock el umbral mínimo del producto.
3. Compara el nuevo stock con el umbral.
4. Si el stock sigue igual o por debajo del umbral, no modifica la alerta y finaliza.
5. Si supera el umbral, valida si existe una alerta «Activa» para el producto en Tab_alerta_stock.
6. Si no existe, finaliza sin otra operación.
7. Si existe, ejecuta UPDATE en Tab_alerta_stock: estado de «Activa» a «Resuelta automáticamente» y fecha de resolución, sin eliminar el registro.
8. Actualiza TBL-36 con el nuevo estado.
9. Actualiza el semáforo LBL-33 del producto en TBL-35 a verde o ámbar según el nuevo nivel.
10. Muestra MSG-174.

**Flujos alternativos:**
- Si el reabastecimiento no supera el umbral, la alerta se mantiene «Activa» y el semáforo en rojo, sin actualizar Tab_alerta_stock.

**Reglas y mensajes:**
- MSG-174: «El stock del producto [nombre del producto] fue reabastecido y la alerta ha sido resuelta automáticamente.»

**Postcondición:** La alerta permanece en Tab_alerta_stock con estado «Resuelta automáticamente» y fecha de resolución (historial para auditoría, sin borrado físico). TBL-36 (la postcondición dice «interfaz INT-012»; los artefactos indican INT-052) y TBL-35 reflejan de inmediato el nuevo estado y semáforo. Solo se resuelven alertas vigentes. La conexión con db_siger permanece abierta.

**Datos y controles:** Tab_alerta_stock (UPDATE), Tab_umbral_stock (SELECT, validación de umbral). INT-052 · TBL-36 Alertas de stock mínimo (producto, stock al momento de la alerta, umbral, fecha de generación, fecha de resolución, estado) · TBL-35 Productos con stock actual, umbral mínimo y semáforo · LBL-33 Semáforo · MSG-174 Alerta resuelta automáticamente por reabastecimiento.

## ILA-0053 — Registrar entrada de producto

- **Versión / fecha:** 01.00 · 01/07/26 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0013 · **Especificación:** ESP-DDDD (corresponde a ESP-0053) · **Artefactos:** INT-0053 (en el comentario, INT-053), CCI-01

**Precondición:** El actor inició sesión con credenciales válidas y un perfil con permisos de escritura sobre el módulo de inventario (p. ej., encargado de almacén); cada registro queda vinculado al usuario. db_siger activa para validar y persistir en Tab_producto y Tab_movimiento_producto. Tab_producto y Tab_categoria disponibles (categorías reutilizan el catálogo existente de productos y servicios). Si el producto ya existe, su código de barras/QR está registrado en Tab_producto para seleccionarlo con SEL-27; si es nuevo, el código ingresado no debe existir previamente.

**Flujo principal:**
1. El actor accede a INT-0053 (formulario de registro de entrada de producto).
2. El sistema muestra SEL-27 (producto existente, origen Tab_producto) y CHK-02 («Es producto nuevo»).
3. Sin CHK-02: el actor selecciona el producto en SEL-27.
4. Con CHK-02: el sistema despliega INP-90 (Nombre), INP-91 (Descripción), SEL-41 (Categoría, desde Tab_categoria), INP-74 (Stock mínimo) e INP-92 (Código de barras/QR, con escaneo por lector).
5. El actor ingresa la cantidad en INP-93 y, opcionalmente, una observación o referencia (proveedor, guía de remisión) en INP-94.
6. El actor presiona BTN-94 («Registrar entrada»).
7. Valida producto seleccionado o, si es nuevo, los obligatorios (INP-90, SEL-41, INP-74, INP-92); si falta alguno, MSG-162 en LBL-02, resalta el campo y detiene.
8. Valida que INP-74 e INP-93 sean numéricos positivos; si no, MSG-163 en LBL-02 y detiene.
9. Si es nuevo, valida que el código de barras/QR no exista en Tab_producto; si existe, MSG-164 en LBL-02 y detiene.
10. Producto nuevo: INSERT en Tab_producto con stock inicial igual a la cantidad de entrada.
11. Producto existente: nuevo stock = stock actual + cantidad; UPDATE en Tab_producto.
12. INSERT en Tab_movimiento_producto de tipo «Entrada» (producto, cantidad, fecha, usuario responsable, observación).
13. Actualiza TBL-47 en INT-0055 con el nuevo stock.
14. Muestra MSG-165 en LBL-01.

**Flujos alternativos:**
- BTN-02 («Cancelar»): descarta los datos y retorna al listado principal (INT-0055) sin operar sobre db_siger.

**Reglas y mensajes:**
- MSG-162: «El campo {nombre} es obligatorio. Por favor, complételo para continuar.»
- MSG-163: «El valor ingresado no tiene un formato numérico válido.»
- MSG-164: «El código de barras/QR ya se encuentra registrado para otro producto.»
- MSG-165: «La entrada del producto ha sido registrada exitosamente en el inventario.»

**Postcondición:** El producto (nuevo o existente) queda persistido en Tab_producto con su stock actualizado, utilizable como origen de futuras salidas. El movimiento de entrada queda en Tab_movimiento_producto vinculado al producto y usuario (trazabilidad del ingreso físico). TBL-47 de INT-0055 refleja de inmediato el stock. La conexión con db_siger permanece abierta.

**Datos y controles:** Tab_producto (INSERT / UPDATE), Tab_movimiento_producto (INSERT). INT-053 Formulario de Registro de Entrada de Producto (incluye alta de producto nuevo) · INP-90 Nombre · INP-91 Descripción · SEL-41 Categoría (Tab_categoria) · INP-74 Stock mínimo (reutilizado del catálogo, «Campo Umbral Mínimo») · INP-92 Código de barras/QR (texto/escaneo) · CHK-02 «Es producto nuevo» · INP-93 Cantidad de entrada · INP-94 Observaciones/referencia · BTN-94 Registrar entrada · BTN-02 Cancelar · LBL-01 Confirmación · LBL-02 Error · SEL-27 Selector de producto existente · TBL-47 Stock disponible (INT-0055).

## ILA-0054 — Registrar salida de producto

- **Versión / fecha:** 01.00 · 01/07/26 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0013 · **Especificación:** ESP-DDDD (corresponde a ESP-0054) · **Artefactos:** INT-054, CCI-01

**Precondición:** El actor inició sesión con credenciales válidas y un perfil con permisos de escritura sobre el módulo de inventario; la salida queda vinculada al usuario que la ejecutó (control exigido tras las pérdidas detectadas). db_siger activa para validar stock y persistir el movimiento (un fallo podría dejar una salida física sin respaldo digital). Tab_producto (stock vigente) y Tab_movimiento_producto (registro digital obligatorio del retiro) disponibles. El producto existe en Tab_producto con stock actual mayor a cero.

**Flujo principal:**
1. El actor accede a INT-0054 (formulario de registro de salida de producto).
2. El sistema muestra SEL-27 (producto, origen Tab_producto).
3. El actor selecciona el producto; el sistema muestra su stock actual en LBL-42.
4. El actor selecciona el tipo de destino en SEL-43 («Mecánico» o «Cliente») y el destino específico en SEL-44.
5. El actor ingresa la cantidad en INP-95 y presiona BTN-95 («Registrar salida»).
6. Sin producto seleccionado: MSG-166 en LBL-02 y detiene.
7. Sin destino (tipo y destinatario): MSG-167 en LBL-02 y detiene.
8. INP-95 vacío o no numérico positivo: MSG-162 o MSG-163 según corresponda y detiene.
9. Cantidad mayor al stock disponible: MSG-168 en LBL-02 y detiene, impidiendo la entrega física.
10. Calcula nuevo stock = stock actual − cantidad.
11. INSERT en Tab_movimiento_producto de tipo «Salida» (producto, cantidad, destino mecánico o cliente, fecha, usuario responsable).
12. UPDATE del stock en Tab_producto.
13. Si el nuevo stock es inferior al stock mínimo, muestra MSG-170 junto con LBL-33 (semáforo) en INT-0055.
14. Actualiza TBL-47 en INT-0055.
15. Muestra MSG-169 en LBL-01.

**Flujos alternativos:**
- BTN-02 («Cancelar»): descarta los datos y retorna a INT-0055 sin operar sobre db_siger.

**Reglas y mensajes:**
- MSG-162 / MSG-163: campo obligatorio vacío / formato numérico inválido.
- MSG-166: «Debe seleccionar un producto para continuar.»
- MSG-167: «Debe seleccionar un destino: mecánico o cliente.»
- MSG-168: «No es posible registrar la salida: el stock disponible es insuficiente para la cantidad solicitada.»
- MSG-169: «La salida del producto ha sido registrada exitosamente.»
- MSG-170: «El stock del producto se encuentra por debajo del mínimo establecido.»

**Postcondición:** El movimiento de salida queda persistido en Tab_movimiento_producto con destino y responsable identificados (todo retiro físico con su registro digital). Stock actualizado en Tab_producto con la cantidad remanente. TBL-47 de INT-0055 refleja el stock y, si corresponde, LBL-33 de stock bajo mínimo. La conexión con db_siger permanece abierta.

**Datos y controles:** Tab_producto (UPDATE), Tab_movimiento_producto (INSERT). INT-054 Formulario de Registro de Salida de Producto · SEL-27 Producto (Tab_producto) · LBL-42 Stock actual disponible · SEL-43 Tipo de destino (Mecánico / Cliente) · SEL-44 Destino específico · INP-95 Cantidad de salida · BTN-95 Registrar salida · BTN-02 Cancelar · LBL-01 / LBL-02 Confirmación / error · LBL-33 Semáforo de stock · TBL-47 Stock disponible (INT-0055).

## ILA-0055 — Consultar información de inventario

- **Versión / fecha:** 01.00 · 01/07/26 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0013 · **Especificación:** ESP-DDDD (corresponde a ESP-0055) · **Artefactos:** INT-055, CCI-01

**Precondición:** El actor inició sesión con credenciales válidas y permisos de lectura sobre el módulo de inventario. db_siger activa para consultas consistentes y en tiempo real. Tab_producto y Tab_movimiento_producto disponibles (stock actual e historial). Pueden existir o no productos; sin registros, el sistema lo informa. El actor puede ingresar criterios opcionales por nombre, código de barras/QR o categoría.

**Flujo principal:**
1. El actor accede a INT-0055 (Módulo de Inventario — Listado de Productos).
2. El sistema ejecuta SELECT sobre Tab_producto (productos con stock actual y stock mínimo).
3. Si el actor ingresa un criterio en INP-96 y/o una categoría en SEL-42, aplica los filtros.
4. Evalúa por producto si el stock actual es inferior al stock mínimo.
5. Muestra TBL-47 (nombre, categoría, stock actual, stock mínimo, código de barras/QR).
6. Resalta con LBL-33 los productos bajo el stock mínimo.
7. Si no hay registros, muestra el mensaje informativo correspondiente y la tabla vacía.
8. BTN-97 («Actualizar») reejecuta la consulta en tiempo real.
9. BTN-16 («Limpiar Filtro») elimina los criterios y restaura el listado completo.
10. El actor selecciona un producto en TBL-47 y presiona BTN-96 («Ver historial»).
11. El sistema abre MOD-23 y ejecuta SELECT sobre Tab_movimiento_producto filtrado por el producto, ordenado por fecha descendente.
12. Muestra TBL-48 con el historial; si no hay movimientos, muestra la notificación correspondiente.
13. BTN-15 («Cerrar») cierra el historial y retorna al listado.

**Reglas y mensajes:**
- MSG-171: No se encontraron productos que coincidan con los criterios de búsqueda.
- MSG-172: No hay productos registrados en el inventario.
- MSG-173: No se encontraron movimientos registrados para el producto seleccionado.

**Postcondición:** TBL-47 refleja el inventario de Tab_producto según los filtros; TBL-48 el historial cronológico del producto en Tab_movimiento_producto. Ninguna modificación de datos (solo consulta). La conexión permanece disponible.

**Datos y controles:** Tab_producto (SELECT), Tab_movimiento_producto (SELECT). INT-055 Módulo de Inventario — Listado de Productos · TBL-47 Productos (nombre, categoría, stock actual, stock mínimo, código de barras/QR) · INP-96 Búsqueda por nombre o código de barras/QR · SEL-42 Categoría · BTN-13 Buscar · BTN-16 Limpiar Filtro · BTN-97 Actualizar · BTN-96 Ver historial · MOD-23 Modal de historial de movimientos · TBL-48 Historial de movimientos · LBL-33 Indicador de nivel de stock · BTN-15 Cerrar.
