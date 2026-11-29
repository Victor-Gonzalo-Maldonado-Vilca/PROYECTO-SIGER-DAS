# Ilaciones — MOD-04 Ventas y Proformas

> Snapshot del Drive extraído el 2026-11-29. Fuente: carpeta «Elicitación de Requisitos». Se transcribe solo la última versión de cada documento. Ver [README](../README.md).

## ILA-0012 — Registrar los datos de la venta de motos

- **Versión / fecha:** 02.00 · 27/06/26 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0004 · **Especificación:** ESP-DDDD (sin vincular; existe ESP-0012) · **Artefactos:** INT-012, CCI-01

**Precondición:** El actor inició sesión con un perfil autorizado con permisos de escritura sobre Gestión de Venta de Motos. El número de motor y el de chasis no existen en Tab_moto (identificadores legales únicos; su duplicación es un error de integridad crítico). El actor cuenta con marca, modelo, año, color, número de motor y número de chasis. db_siger activa para insertar en Tab_moto y Tab_venta_moto de forma atómica, sin registros huérfanos.

**Flujo principal:**
1. El actor accede al módulo Gestión de Venta de Motos desde el menú principal.
2. El sistema carga INT-012 (Registro de Venta de Moto) con el formulario de datos de la moto y de la venta.
3. El actor ingresa INP-30 (Marca), INP-31 (Modelo), INP-32 (Año), INP-33 (Color), INP-34 (N.° de motor) e INP-35 (N.° de chasis).
4. Clic en BTN-01 (Guardar).
5. Valida que INP-30..INP-35 no estén vacíos; si alguno lo está, muestra MSG-45 resaltando el campo y suspende.
6. SELECT en Tab_moto: si el N.° de motor ya existe, muestra MSG-46 y suspende.
7. SELECT en Tab_moto: si el N.° de chasis ya existe, muestra MSG-47 y suspende.
8. Ejecuta de forma atómica INSERT en Tab_moto y luego INSERT en Tab_venta_moto con la venta asociada.
9. Actualiza TBL-18 automáticamente.
10. Muestra MSG-48.

**Flujos alternativos:**
- BTN-02 (Cancelar) en cualquier momento: descarta INP-30..INP-35, cierra el formulario sin INSERT y retorna a la vista principal de INT-012.

**Reglas y mensajes:**
- MSG-45: «El campo [nombre del campo] es obligatorio. Por favor, complételo para continuar.»
- MSG-46: «El número de motor ingresado ya se encuentra registrado en el sistema. Verifique el dato e ingrese un número de motor único.»
- MSG-47: «El número de chasis ingresado ya se encuentra registrado en el sistema. Verifique el dato e ingrese un número de chasis único.»
- MSG-48: «La moto y la venta han sido registradas exitosamente en el sistema.»

**Postcondición:** Moto registrada en Tab_moto y venta en Tab_venta_moto, disponibles para consulta, actualización o generación de comprobante. Motor y chasis vinculados exclusivamente a la moto creada (unicidad legal). TBL-18 actualizado. La conexión permanece abierta para acciones posteriores (asociación de cliente, generación del comprobante).

**Datos y controles:** Tab_moto (INSERT), Tab_venta_moto (INSERT). INT-012 Registro de Venta de Moto (formulario y listado) · INP-30 Marca · INP-31 Modelo · INP-32 Año (4 dígitos numéricos) · INP-33 Color · INP-34 N.° de motor (único en Tab_moto) · INP-35 N.° de chasis (único en Tab_moto), todos obligatorios · BTN-01 Guardar · BTN-02 Cancelar · TBL-18 columnas N.° Venta, Marca, Modelo, Año, N.° Motor, N.° Chasis, Cliente, Fecha de Venta · MSG-45..MSG-48.

## ILA-0013 — Consultar las ventas de motos registradas

- **Versión / fecha:** 02.00 · 27/06/26 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0004 · **Especificación:** ESP-DDDD (sin vincular; existe ESP-0013) · **Artefactos:** INT-013, CCI-01

**Precondición:** El actor inició sesión con un perfil autorizado con permisos de lectura sobre Gestión de Venta de Motos. db_siger activa; Tab_venta_moto y Tab_moto operativas, sin bloqueos para SELECT. Pueden existir o no registros; el sistema presenta el listado o notifica la ausencia con el mensaje correspondiente.

**Flujo principal:**
1. El actor accede al módulo Gestión de Venta de Motos desde el menú principal.
2. El sistema carga INT-013 (Consulta de Ventas de Motos) y ejecuta un SELECT sobre Tab_venta_moto y Tab_moto.
3. Presenta los registros en TBL-18 (N.° de venta, marca, modelo, año, N.° de motor, N.° de chasis, nombre del cliente, fecha de venta).
4. Si no hay registros, muestra MSG-49 en el área de TBL-18.
5. Actualiza LBL-06 con el total de registros.
6. Opcionalmente, el actor ingresa filtros: INP-36 (N.° de venta), INP-37 (N.° de motor), INP-38 (N.° de chasis) o INP-01 (Nombre del cliente).
7. Clic en BTN-28 (Buscar); el sistema aplica los filtros, actualiza TBL-18 y LBL-06.
8. Si la búsqueda no retorna resultados, muestra MSG-50.
9. El actor hace clic en BTN-27 (Ver Detalle) en una fila; el sistema recupera el registro completo por el identificador de la venta.
10. Despliega MOD-02 (Detalle de Venta de Moto) en solo lectura: N.° de venta, marca, modelo, año, color, N.° de motor, N.° de chasis, cliente, fecha de venta y estado.
11. El actor revisa y hace clic en BTN-02 (Cerrar); el sistema cierra MOD-02 y retorna a TBL-18 sin modificar datos.

**Flujos alternativos:**
- BTN-16 (Limpiar Filtro): limpia INP-36, INP-37, INP-38 e INP-01, ejecuta de nuevo el SELECT general y actualiza TBL-18 y LBL-06.

**Reglas y mensajes:**
- MSG-49: «No se encontraron ventas de motos registradas en el sistema.»
- MSG-50: «No se encontraron ventas que coincidan con el criterio de búsqueda ingresado. Verifique el dato e intente nuevamente.»

**Postcondición:** El actor visualiza el listado completo o filtrado y el detalle en MOD-02, incluidos los identificadores legales (motor y chasis). Proceso estrictamente no destructivo. La conexión permanece abierta para encadenar acciones en la misma sesión.

**Datos y controles:** Tab_venta_moto (SELECT), Tab_moto (SELECT). INT-013 Consulta de Ventas de Motos · INP-36 N.° de venta · INP-37 N.° de motor · INP-38 N.° de chasis · INP-01 Nombre del cliente (todos opcionales, filtros) · BTN-28 Buscar · BTN-27 Ver Detalle (por fila) · BTN-02 Cerrar (en MOD-02) · BTN-16 Limpiar Filtro · TBL-18 columnas N.° Venta, Marca, Modelo, Año, N.° Motor, N.° Chasis, Cliente, Fecha de Venta, Acciones · LBL-06 total de registros · MOD-02 modal de detalle (solo lectura; código de control, no el módulo MOD-02) · MSG-49, MSG-50.

## ILA-0014 — Actualizar la información de las ventas de motos

- **Versión / fecha:** 02.00 · 17/06/26 (misma fecha que v01.00) · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0004 · **Especificación:** ESP-DDDD (sin vincular; existe ESP-0014) · **Artefactos:** INT-014, CCI-01

**Precondición:** El actor inició sesión con un perfil autorizado con permisos de escritura sobre Gestión de Venta de Motos. Existe al menos un registro en Tab_venta_moto y Tab_moto susceptible de actualización, y el registro seleccionado no tiene comprobante de venta definitivo emitido en Tab_comprobante (que establece la finalidad legal de la transacción). Si se cambia el N.° de motor o chasis, el nuevo valor no existe en Tab_moto en otro registro. db_siger activa para SELECT y UPDATE atómicos sobre Tab_moto y Tab_venta_moto.

**Flujo principal:**
1. El actor accede al módulo Gestión de Venta de Motos desde el menú principal.
2. El sistema carga INT-014 (Actualización de Ventas de Motos), ejecuta un SELECT sobre Tab_venta_moto y presenta los registros en TBL-18.
3. El actor busca con INP-36 (N.° de venta), INP-37 (N.° de motor) o INP-38 (N.° de chasis) y pulsa BTN-28 (Buscar).
4. Si no hay resultados, muestra MSG-50 en el área de TBL-18.
5. El actor selecciona el registro y hace clic en BTN-25 (Editar).
6. El sistema verifica en Tab_comprobante si la venta tiene comprobante definitivo; si existe, muestra MSG-51 y cancela la apertura del formulario.
7. Si no, habilita el formulario precargando INP-30 (Marca), INP-31 (Modelo), INP-32 (Año), INP-33 (Color), INP-34 (N.° de motor) e INP-35 (N.° de chasis).
8. El actor modifica los campos y pulsa BTN-40 (Guardar Cambios).
9. Valida que INP-30..INP-35 no estén vacíos; si alguno lo está, muestra MSG-45 y suspende.
10. Si INP-34 cambió y el motor existe en otro registro, muestra MSG-46 y suspende.
11. Si INP-35 cambió y el chasis existe en otro registro, muestra MSG-47 y suspende.
12. Ejecuta UPDATE atómico sobre Tab_moto y Tab_venta_moto.
13. Cierra el formulario y actualiza la fila en TBL-18.
14. Muestra MSG-52.

**Flujos alternativos:**
- BTN-02 (Cancelar) antes de confirmar con BTN-40: descarta los cambios, cierra el panel sin UPDATE y retorna a TBL-18 en INT-014.

**Reglas y mensajes:**
- MSG-50: «No se encontraron ventas que coincidan con el criterio de búsqueda ingresado.»
- MSG-51: «No es posible editar esta venta porque cuenta con un comprobante definitivo emitido. Para modificarla, anule primero el comprobante correspondiente.»
- MSG-45: «El campo [nombre del campo] es obligatorio. Por favor, complételo para continuar.»
- MSG-46: «El número de motor ingresado ya se encuentra registrado en otro vehículo del sistema. Ingrese un valor único.»
- MSG-47: «El número de chasis ingresado ya se encuentra registrado en otro vehículo del sistema. Ingrese un valor único.»
- MSG-52: «Los datos de la venta han sido actualizados exitosamente.»

**Postcondición:** Registro actualizado en Tab_moto y Tab_venta_moto. Unicidad de motor y chasis garantizada. TBL-18 actualizado automáticamente. La conexión permanece abierta para acciones adicionales en la sesión.

**Datos y controles:** Tab_moto (UPDATE), Tab_venta_moto (UPDATE), Tab_comprobante (SELECT, verificación previa). INT-014 Actualización de Ventas de Motos · INP-36/INP-37/INP-38 filtros opcionales (venta, motor, chasis) · INP-30 Marca · INP-31 Modelo · INP-32 Año (4 dígitos) · INP-33 Color · INP-34 N.° de motor · INP-35 N.° de chasis (obligatorios en edición; motor y chasis únicos excluyendo el registro actual) · BTN-28 Buscar · BTN-25 Editar (por fila, previa verificación en Tab_comprobante) · BTN-40 Guardar Cambios · BTN-02 Cancelar · TBL-18 columnas N.° Venta, Marca, Modelo, Año, N.° Motor, N.° Chasis, Cliente, Fecha de Venta, Acciones · MSG-45, MSG-46, MSG-47, MSG-50, MSG-51, MSG-52.

## ILA-0015 — Eliminar registros de ventas de motos

- **Versión / fecha:** 02.00 · 27/06/26 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0004 · **Especificación:** ESP-DDDD (sin asignar en el documento) · **Artefactos:** INT-015, CCI-01

**Precondición:** El actor inició sesión con un perfil autorizado con permisos de escritura sobre «Gestión de Venta de Motos» y operaciones de eliminación (operación irreversible de alta criticidad). Existe al menos un registro en Tab_venta_moto y Tab_moto (db_siger) eliminable, es decir, sin comprobante emitido y definitivo en Tab_comprobante vinculado a la venta. El actor localizó previamente la venta en TBL-18 de INT-015 (carga inicial o filtros). db_siger activa para ejecutar de forma atómica el SELECT sobre Tab_comprobante y el DELETE sobre Tab_venta_moto y Tab_moto.

**Flujo principal:**
1. El actor accede al módulo Gestión de Venta de Motos desde el menú principal.
2. El sistema carga INT-015 (Eliminación de Ventas de Motos), consulta Tab_venta_moto y presenta los registros en TBL-18.
3. El actor filtra con INP-36 (N.° de venta), INP-37 (N.° de motor) o INP-38 (N.° de chasis) y hace clic en BTN-28 (Buscar) para actualizar TBL-18.
4. Si no hay resultados, muestra MSG-50 en el área de TBL-18.
5. El actor hace clic en BTN-26 (Eliminar) en la fila correspondiente.
6. El sistema consulta Tab_comprobante para verificar que no exista un comprobante definitivo vinculado a la venta.
7. Si existe, muestra MSG-51 y cancela el proceso sin abrir MOD-03.
8. Si no existe, despliega MOD-03 (Confirmación de Eliminación) con N.° de venta, marca y modelo, y LBL-04 con la advertencia.
9. El actor evalúa la advertencia y hace clic en BTN-29 (Confirmar).
10. El sistema ejecuta de forma atómica el DELETE sobre Tab_venta_moto y Tab_moto.
11. Cierra MOD-03 y actualiza TBL-18 quitando la fila.
12. Muestra MSG-53.

**Flujo alternativo:** BTN-02 (Cancelar) en MOD-03 antes de confirmar: cierra el modal sin ejecutar DELETE y retorna a TBL-18 en INT-015 con el registro intacto.

**Reglas y mensajes:**
- MSG-50: "No se encontraron ventas que coincidan con el criterio de búsqueda ingresado."
- MSG-51: "No es posible eliminar esta venta porque cuenta con un comprobante definitivo emitido. Esta operación está restringida para preservar la trazabilidad de la transacción comercial."
- LBL-04: "¿Está seguro de que desea eliminar la venta N.° [número] (Moto: [Marca Modelo])? Esta acción eliminará también el registro de la moto asociada en Tab_moto. Esta operación no puede revertirse."
- MSG-53: "La venta y la moto asociada han sido eliminadas exitosamente del sistema. Esta acción no puede revertirse."
- Solo se eliminan ventas sin comprobante definitivo emitido.

**Postcondición:** La venta queda eliminada de forma permanente e irreversible de Tab_venta_moto y la moto asociada de Tab_moto, liberando los identificadores legales (N.° de motor y N.° de chasis). TBL-18 se actualiza automáticamente. Integridad referencial preservada por la verificación previa de comprobante. La conexión con db_siger se cierra de forma controlada tras la operación.

**Datos y controles:** Tab_venta_moto (DELETE), Tab_moto (DELETE), Tab_comprobante (SELECT — verificación previa). INT-015 Pantalla de Eliminación de Ventas de Motos · INP-36 N.° de venta (opcional) · INP-37 N.° de motor (opcional, sobre Tab_moto) · INP-38 N.° de chasis (opcional, sobre Tab_moto) · BTN-28 Buscar · BTN-26 Eliminar (por fila; verifica Tab_comprobante e invoca MOD-03) · BTN-29 Confirmar (en MOD-03) · BTN-02 Cancelar (en MOD-03) · TBL-18 (N.° Venta, Marca, Modelo, Año, N.° Motor, N.° Chasis, Cliente, Fecha de Venta, Acciones) · MOD-03 Modal de confirmación · LBL-04 Advertencia · MSG-50 · MSG-51 · MSG-53.

**Nota (v01.00):** usaba tablas VentaMoto/Moto/Comprobante, TBL-15, BTN-42..45, LBL-23/LBL-24 y validaba el comprobante después de confirmar.

## ILA-0016 — Generar el comprobante de venta de moto

- **Versión / fecha:** 02.00 · 27/06/26 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0004 · **Especificación:** ESP-DDDD (sin asignar en el documento) · **Artefactos:** INT-016, CCI-01

**Precondición:** El actor inició sesión con un perfil autorizado con permisos sobre «Gestión de Venta de Motos» para generar comprobantes (documentos comerciales con validez legal). Existe una venta completa en Tab_venta_moto con cliente asociado en Tab_cliente. La venta no tiene ya un comprobante definitivo en Tab_comprobante (un segundo comprobante comprometería la integridad contable y legal). db_siger activa para ejecutar de forma atómica el INSERT en Tab_comprobante y la actualización de estado en Tab_venta_moto.

**Flujo principal:**
1. El actor accede al módulo Gestión de Venta de Motos desde el menú principal.
2. El sistema carga INT-016 (Generación de Comprobante de Venta de Moto) y presenta en TBL-18 solo las ventas sin comprobante definitivo.
3. Si no hay ventas pendientes, muestra MSG-54 en el área de TBL-18.
4. El actor hace clic en BTN-30 (Generar Comprobante) en la fila de la venta.
5. El sistema recupera los datos de la venta (Tab_venta_moto) y del cliente (Tab_cliente).
6. Presenta la vista previa en INT-016: N.° de venta, fecha, datos del cliente, datos de la moto (marca, modelo, año, color, N.° de motor, N.° de chasis) y monto total.
7. El actor verifica y hace clic en BTN-21 (Emitir Comprobante).
8. El sistema inserta de forma atómica el comprobante en Tab_comprobante vinculado a la venta y al cliente.
9. Actualiza el estado de la venta en Tab_venta_moto (comprobante emitido).
10. Actualiza TBL-18 excluyendo la venta.
11. Muestra MSG-55.
12. Habilita BTN-22 (Imprimir / Descargar).

**Flujo alternativo:** BTN-02 (Cancelar) en cualquier momento antes de BTN-21: descarta la vista previa sin registrar comprobante ni modificar Tab_venta_moto y retorna a TBL-18 en INT-016.

**Reglas y mensajes:**
- MSG-54: "No existen ventas pendientes de emisión de comprobante en el sistema."
- MSG-55: "El comprobante de venta ha sido emitido y registrado exitosamente en el sistema."
- Una venta no puede tener más de un comprobante definitivo; tras la emisión, la venta no puede eliminarse ni modificarse.

**Postcondición:** Comprobante registrado de forma permanente en Tab_comprobante, vinculado a Tab_venta_moto y Tab_cliente (trazabilidad completa). Estado de la venta actualizado a comprobante emitido, lo que impide su eliminación o modificación posterior. TBL-18 actualizada; BTN-22 habilitado. Conexión con db_siger cerrada de forma controlada.

**Datos y controles:** Tab_comprobante (INSERT), Tab_venta_moto (UPDATE), Tab_cliente (SELECT). INT-016 Generación de Comprobante (listado de pendientes y vista previa) · BTN-30 Generar Comprobante (por fila) · BTN-21 Emitir Comprobante · BTN-22 Imprimir / Descargar (solo tras emisión exitosa) · BTN-02 Cancelar · TBL-18 Ventas sin comprobante (N.° Venta, Marca, Modelo, Cliente, Fecha de Venta, Acciones) · MSG-54 · MSG-55.

**Nota (v01.00):** usaba tablas VentaMoto/Cliente/Comprobante, TBL-16, BTN-46..49 y LBL-25.

## ILA-0017 — Asociar la venta de moto con el cliente correspondiente

- **Versión / fecha:** 02.00 · 27/06/26 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0004 · **Especificación:** ESP-DDDD (sin asignar en el documento) · **Artefactos:** INT-017, CCI-01

**Precondición:** El actor inició sesión con un perfil autorizado con permisos de escritura sobre «Gestión de Venta de Motos» para asociar clientes a ventas. Existe al menos una venta en Tab_venta_moto sin cliente asociado o cuya asociación deba modificarse. El cliente existe previamente en Tab_cliente (no se crean clientes durante la asociación). db_siger activa para el SELECT sobre Tab_cliente y el UPDATE de la clave foránea en Tab_venta_moto.

**Flujo principal:**
1. El actor accede al módulo Gestión de Venta de Motos desde el menú principal.
2. El sistema carga INT-017 (Asociación de Cliente a Venta de Moto) y presenta en TBL-18 las ventas sin cliente asociado o con asociación pendiente de revisión.
3. Si no hay ventas sin cliente, muestra MSG-56 en el área de TBL-18.
4. El actor hace clic en BTN-23 (Asociar Cliente) en la fila de la venta.
5. El sistema habilita el panel de búsqueda con INP-01 (Nombre o documento del cliente).
6. El actor ingresa el criterio y hace clic en BTN-28 (Buscar Cliente).
7. El sistema consulta Tab_cliente por coincidencia parcial en nombre completo y documento de identidad.
8. Presenta los resultados en TBL-12 (nombre completo, documento de identidad, teléfono).
9. Si no hay resultados, muestra MSG-57 en el área de TBL-12.
10. El actor selecciona el cliente en TBL-12 y hace clic en BTN-24 (Confirmar Asociación).
11. El sistema actualiza la clave foránea del cliente en Tab_venta_moto.
12. Cierra el panel y actualiza TBL-18 mostrando el cliente asociado.
13. Muestra MSG-58.

**Flujo alternativo:** BTN-02 (Cancelar) durante la búsqueda o selección: cierra el panel sin ejecutar UPDATE y retorna a TBL-18 en INT-017 con el registro original.

**Reglas y mensajes:**
- MSG-56: "No existen ventas pendientes de asociación de cliente en el sistema."
- MSG-57: "No se encontraron clientes que coincidan con el criterio ingresado. Verifique el dato o registre el cliente en el módulo correspondiente."
- MSG-58: "El cliente ha sido asociado exitosamente a la venta. La transacción queda habilitada para la generación del comprobante."
- Solo se asocian clientes ya registrados; la asociación es requisito previo para generar el comprobante (ILA-0016).

**Postcondición:** Tab_venta_moto actualizado con la clave foránea del cliente (vinculación formal y trazable), habilitando la generación del comprobante (ILA-0016). TBL-18 actualizada automáticamente. La conexión con db_siger permanece abierta (operación intermedia del flujo de venta).

**Datos y controles:** Tab_venta_moto (UPDATE), Tab_cliente (SELECT). INT-017 Asociación de Cliente a Venta de Moto · INP-01 Nombre o documento del cliente (obligatorio para la búsqueda) · BTN-23 Asociar Cliente (por fila) · BTN-28 Buscar Cliente · BTN-24 Confirmar Asociación · BTN-02 Cancelar · TBL-18 Ventas sin cliente (N.° Venta, Marca, Modelo, Año, N.° Motor, N.° Chasis, Cliente Asociado, Fecha de Venta, Acciones) · TBL-12 Clientes (Nombre Completo, Documento de Identidad, Teléfono) · MSG-56 · MSG-57 · MSG-58.

**Nota (v01.00):** usaba tablas VentaMoto/Cliente, TBL-16/TBL-17, BTN-50..53, LBL-26 y referenciaba ILA-0012 como generación del comprobante.

## ILA-0083 — Registro de Proformas

- **Versión / fecha:** 01.00 · 20/06/26 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0021 · **Especificación:** ESP-DDDD (sin completar; corresponde a ESP-0083) · **Artefactos:** INT-083, CCI-01

**Precondición:** El actor inició sesión con un perfil autorizado con permisos de escritura sobre el módulo de presupuestos. Existe una orden de servicio registrada en tab_OS (db_siger) y un cliente activo en tab_C. No existe una proforma activa o aprobada vinculada de manera redundante a la misma orden. Conexión activa con db_siger para validaciones de costos e inventario y la inserción atómica.

**Flujo principal:**
1. El actor accede al módulo «Gestión de Proformas» desde el panel de control comercial.
2. El sistema carga la interfaz: encabezado, código de la ilación, banner informativo, selector de orden de servicio, buscador de elementos (repuestos/servicios) y tabla de detalle vacía.
3. El sistema presenta SEL-04 (Selector de Orden de Servicio) solo con las órdenes aptas para presupuestar.
4. El actor selecciona una orden; el sistema recupera y amarra automáticamente el cliente asociado en segundo plano.
5. El actor usa SEL-05 (Buscar Repuesto) o SEL-08 (Buscar Servicio) para localizar el ítem.
6. Ingresa la cantidad en INP-09 y, si aplica un precio especial, el valor en INP-24 (Costo Unitario Ajustado).
7. Clic en BTN-07 (Agregar). El sistema valida que exista orden seleccionada, ítem válido y cantidad mayor a cero, y calcula el subtotal.
8. El sistema agrega el elemento temporalmente a TBL-13 (Detalle de Proforma): código, descripción, cantidad, costo unitario, subtotal y acción de remoción.
9. Actualiza en tiempo real LBL-10 (Costo Total Presupuestado).
10. Configura por defecto SEL-09 (Estado de la Proforma) en «Pendiente».
11. Clic en BTN-01 (Guardar). El sistema valida la integridad de la grilla y que el estado sea válido («Pendiente», «Aprobada» o «Rechazada»).
12. Si alguna validación falla, muestra LBL-02 (MSG-13: Error en el registro de proforma) con el motivo y no permite continuar.
13. Si son correctas, ejecuta la inserción atómica en la cabecera tab_P y su desglose tab_DP.
14. Muestra LBL-01 indicando que el presupuesto fue registrado correctamente.
15. Limpia el formulario y retorna a la vista principal del módulo.

**Flujos alternativos:**
- BTN-02 (Cancelar): cancela la operación, descarta los ítems de la grilla temporal y retorna al panel de control general sin cambios en la base de datos.

**Reglas y mensajes:**
- MSG-13: «Error en el registro de proforma» (vía LBL-02).

**Postcondición:** Presupuesto y desglose registrados en tab_P y tab_DP, vinculados a la orden de servicio y al cliente. Queda en el estado configurado en SEL-09; si es «Aprobada», se habilita el disparador interno para la posterior emisión del comprobante electrónico en SUNAT. Transacción atómica cerrada con integridad referencial; la conexión vuelve al pool y la sesión sigue activa.

**Datos y controles:** tab_P (INSERT), tab_DP (INSERT). INT-083 Pantalla de Gestión de Proformas · SEL-04 Selector de Orden de Servicio · SEL-05 Buscar Repuesto · SEL-08 Buscar Servicio · SEL-09 Estado de la Proforma · INP-09 Cantidad · INP-24 Costo Unitario Ajustado · BTN-01 Guardar · BTN-02 Cancelar · BTN-07 Agregar · TBL-13 Detalle de Proforma · LBL-01 Confirmación · LBL-02 Mensaje de Error · LBL-10 Costo Total Presupuestado · MSG-13 Error en el registro de proforma.

## ILA-0084 — Consulta de Proformas Registradas

- **Versión / fecha:** 01.00 · 21/06/26 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0021 · **Especificación:** ESP-DDDD (sin completar; corresponde a ESP-0084) · **Artefactos:** INT-084, CCI-01

**Precondición:** El actor inició sesión con un perfil autorizado con permisos de lectura sobre el historial comercial de presupuestos. Conexión activa con db_siger para ejecutar búsquedas indexadas y filtros de estado.

**Flujo principal:**
1. El actor accede al módulo «Gestión de Proformas» desde el panel de control comercial.
2. El sistema carga la vista de búsqueda: filtros de consulta, selector de estados y grilla de resultados vacía.
3. El actor usa INP-25 (Buscar Proforma por N° u Orden) o filtra con SEL-09 (Estado de la Proforma) por «Pendiente», «Aprobada» o «Rechazada».
4. Clic en BTN-13 (Buscar).
5. El sistema realiza una consulta SELECT combinada a tab_P, tab_OS y tab_C en db_siger.
6. Sin coincidencias: muestra LBL-02 (MSG-14: No se encontraron proformas registradas) y limpia la tabla de resultados.
7. Con registros: los muestra en TBL-14 (Listado de Proformas) con número de proforma, código de orden de servicio, nombre del cliente, fecha de emisión, costo total y estado actual.
8. Habilita por fila BTN-05 (Ver Detalle), BTN-03 (Editar) y BTN-04 (Eliminar).
9. El actor puede seleccionar una proforma y presionar BTN-05 para cargar su desglose completo de repuestos y servicios en modo lectura.

**Flujos alternativos:**
- El actor limpia los cuadros de búsqueda o hace clic en BTN-02 (Cancelar): el sistema restablece los filtros a sus valores iniciales y vuelve a listar las proformas más recientes.

**Reglas y mensajes:**
- MSG-14: «No se encontraron proformas registradas» (vía LBL-02).

**Postcondición:** El listado de proformas y sus metadatos se exponen fielmente en TBL-14 para evaluación o auditoría visual, sin alterar su persistencia. La consulta concluye limpiamente; la conexión vuelve al pool y la sesión sigue activa.

**Datos y controles:** tab_P (SELECT), tab_DP (SELECT) (el flujo menciona además tab_OS y tab_C en el JOIN). INT-084 Pantalla de Gestión de Proformas · SEL-09 Estado de la Proforma · INP-25 Buscar Proforma por N° u Orden · BTN-13 Buscar · BTN-02 Cancelar · BTN-03 Editar · BTN-04 Eliminar · BTN-05 Ver Detalle · TBL-14 Listado de Proformas · LBL-02 Mensaje de Error · MSG-14 No se encontraron proformas registradas.

## ILA-0085 — Actualización de la Información de las Proformas

- **Versión / fecha:** 01.00 · 21/06/26 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0021 · **Especificación:** ESP-DDDD (sin completar; corresponde a ESP-0085) · **Artefactos:** INT-085, CCI-01

**Precondición:** El actor inició sesión con un perfil autorizado con permisos de escritura y modificación en el módulo de presupuesto. El sistema está en la vista de detalle de una proforma seleccionada en TBL-14. La proforma no fue procesada ni emitida previamente como comprobante electrónico finalizado ante SUNAT. Conexión activa con db_siger.

**Flujo principal:**
1. Desde TBL-14, el actor hace clic en BTN-03 (Editar).
2. El sistema habilita la interfaz con los datos guardados: orden de servicio asociada (bloqueada), grilla de repuestos y servicios en TBL-13 (editable) y SEL-09 (Estado de la Proforma).
3. El actor puede modificar cantidades en INP-09, agregar nuevos ítems o remover filas de TBL-13.
4. El actor actualiza el estado con SEL-09 (de «Pendiente» a «Aprobada» o «Rechazada» según la respuesta del cliente).
5. El sistema recalcula dinámicamente LBL-10 (Costo Total Presupuestado).
6. Clic en BTN-01 (Guardar). El sistema valida que haya al menos un ítem con cantidad válida y que el estado de SEL-09 sea consistente.
7. Si alguna validación falla, muestra LBL-02 (MSG-15: Error en la actualización de proforma) con el error y mantiene el modo edición.
8. Si son correctas, ejecuta una transacción atómica que refresca la cabecera en tab_P y reescribe/actualiza el desglose en tab_DP.
9. Muestra LBL-01 indicando que la proforma fue actualizada con éxito.
10. Bloquea los campos, refresca el historial y regresa al modo consulta.

**Flujos alternativos:**
- BTN-02 (Cancelar): cancela la edición, descarta las modificaciones de detalle o estado, restaura los valores almacenados en db_siger y vuelve a la vista de consulta.

**Reglas y mensajes:**
- MSG-15: «Error en la actualización de proforma» (vía LBL-02).
- No se puede editar una proforma ya emitida como comprobante ante SUNAT.

**Postcondición:** Cambios de ítems, costos o condiciones grabados con UPDATE en tab_P y operaciones complementarias en tab_DP. Si el estado pasó a «Aprobada», se activa de forma persistente el flag de facturación, la orden de servicio pasa a la siguiente fase operativa y se habilita la estructura de datos para el envío automático a SUNAT. Transacción cerrada con consistencia referencial; la conexión vuelve al pool.

**Datos y controles:** tab_P (UPDATE), tab_DP (DELETE / INSERT / UPDATE). INT-085 Pantalla de Gestión de Proformas · SEL-09 Estado de la Proforma · INP-09 Cantidad · BTN-01 Guardar · BTN-02 Cancelar · BTN-03 Editar · TBL-13 Detalle de Proforma · TBL-14 Listado de Proformas · LBL-01 Confirmación · LBL-02 Mensaje de Error · LBL-10 Costo Total Presupuestado · MSG-15 Error en la actualización de proforma.

## ILA-0086 — Eliminación de Proformas Registradas

- **Versión / fecha:** 01.00 · 21/06/26 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0021 · **Especificación:** ESP-DDDD (sin completar; corresponde a ESP-0086) · **Artefactos:** INT-086, CCI-01

**Precondición:** El actor inició sesión con un perfil autorizado con permisos de eliminación (o baja lógica) en el módulo comercial de presupuestos. El sistema está en la vista de consulta o detalle mostrando la proforma a remover. La proforma no está en estado «Aprobada» ni tiene un comprobante electrónico (boleta o factura) emitido y cerrado ante SUNAT. Conexión activa con db_siger para las directivas de integridad referencial.

**Flujo principal:**
1. Desde TBL-14, el actor hace clic en BTN-04 (Eliminar).
2. El sistema despliega de forma superpuesta el modal LBL-04 (Confirmación de Eliminación) solicitando validar la decisión.
3. El actor confirma con el botón de aceptación del modal.
4. El sistema envía la orden de eliminación o revocación a db_siger.
5. Ejecuta una transacción atómica que remueve (física o lógicamente) la cabecera en tab_P y sus registros hijos en tab_DP.
6. Si ocurre una restricción imprevista o un fallo de comunicación, muestra LBL-02 (MSG-16: Error en la eliminación de la proforma) con el motivo y detiene el borrado.
7. Si tiene éxito, limpia los datos residuales del formulario.
8. Muestra LBL-01 indicando que el presupuesto fue eliminado de manera correcta.
9. Cierra el modal, refresca TBL-14 y permanece en la vista principal de búsqueda.

**Flujos alternativos:**
- Cancelar en el modal LBL-04: cancela la baja, cierra el modal y retorna a la vista de consulta sin alterar registros.

**Reglas y mensajes:**
- MSG-16: «Error en la eliminación de la proforma» (vía LBL-02).
- No se elimina una proforma «Aprobada» o con comprobante emitido ante SUNAT.

**Postcondición:** La proforma y su desglose quedan removidos o revocados en tab_P y tab_DP, desvinculando la orden de servicio y liberándola para futuros presupuestos. TBL-14 se actualiza omitiendo la proforma eliminada. Transacción cerrada con integridad referencial; la conexión vuelve al pool y la sesión sigue activa.

**Datos y controles:** tab_P (DELETE / UPDATE de estado), tab_DP (DELETE). INT-086 Pantalla de Gestión de Proformas · TBL-14 Listado de Proformas · BTN-04 Eliminar · BTN-18 Confirmación de Eliminación · BTN-02 Cancelar · LBL-01 Confirmación · LBL-02 Mensaje de Error · MSG-16 Error en la eliminación de la proforma. (LBL-04 se menciona en el flujo como modal de confirmación pero no figura en el Comentario.)
