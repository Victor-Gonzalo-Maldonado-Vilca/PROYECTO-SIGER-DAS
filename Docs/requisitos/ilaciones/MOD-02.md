# Ilaciones — MOD-02 Órdenes de Servicio

> Snapshot del Drive extraído el 2026-11-29. Fuente: carpeta «Elicitación de Requisitos». Se transcribe solo la última versión de cada documento. Ver [README](../README.md).

## ILA-0001 — Registro inicial de orden de servicio

- **Versión / fecha:** 03.01 · 28/06/26 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0001 · **Especificación:** ESP-DDDD · **Artefactos:** INT-001, CCI-01
- **Nombre v01.00:** «Creación de registro de Orden de Servicio y Recepción».

**Precondición:** El actor inició sesión con un perfil autorizado con permisos de escritura para registrar órdenes en el módulo de recepción de motos. No existe una orden de la misma moto en estado «Recepcionado» o «En Proceso» (las «Finalizado» o «Entregado» no restringen). Los datos mínimos del cliente y la moto están disponibles (nombres y apellidos, teléfono, placa, color, modelo). El catálogo de tipos de servicio está configurado. Conexión activa con db_siger.

**Flujo principal:**
1. El actor accede al módulo «Gestión de Órdenes de Servicio»; el sistema muestra INT-0001.
2. Clic en BTN-06 (Nueva Orden); el sistema habilita el formulario.
3. Registra cliente: INP-01 (Nombres y Apellidos), INP-02 (Teléfono).
4. Registra moto: INP-03 (Placa), INP-04 (Color), INP-05 (Modelo).
5. Selecciona SEL-01 (Tipo de Servicio) y registra INP-06 (Descripción del Servicio).
6. El sistema genera automáticamente el número de orden y la fecha de recepción, y muestra LBL-03 (Estado Actual) con «Recepcionado».
7. Clic en BTN-01 (Guardar); el sistema valida. Si hay error, muestra el mensaje del campo inválido (MSG-23 a MSG-29).
8. Si es correcta, registra la orden, muestra LBL-01 (Confirmación de operación exitosa), limpia el formulario y retorna a la vista principal.

**Flujos alternativos:**
- BTN-02 (Cancelar): cancela la operación y retorna a la pantalla principal sin registrar cambios.

**Reglas y mensajes:**
- MSG-23: Campo Nombres y Apellidos vacío
- MSG-24: Campo Teléfono vacío o con formato inválido
- MSG-25: Campo Placa vacío o con formato inválido
- MSG-26: Campo Color de Moto vacío
- MSG-27: Campo Modelo de Moto vacío
- MSG-28: Tipo de Servicio sin Seleccionar
- MSG-29: Campo Descripción del Servicio vacío
- MSG-30: Orden Activa Existente para la Moto (solo en Comentario)

**Postcondición:** Datos del cliente y la moto registrados en Tab_orden_servicio (db_siger), reutilizables en futuras órdenes. La orden queda asociada al cliente y la moto con identificador único y estado inicial «Recepcionado», disponible para autorización, actualización de estado, asignación de repuestos y cierre. INT-0001 limpia los campos y queda lista para una nueva recepción.

**Datos y controles:** Tab_orden_servicio (INSERT). INT-001 Registro Inicial de Orden de Servicio · INP-01 Nombres y Apellidos · INP-02 Teléfono · INP-03 Placa · INP-04 Color · INP-05 Modelo · INP-06 Descripción del Servicio · SEL-01 Tipo de Servicio · LBL-01 Confirmación de operación exitosa · LBL-03 Estado actual de la orden · BTN-01 Guardar · BTN-02 Cancelar · BTN-06 Nueva Orden.

## ILA-0002 — Consulta de órdenes de servicio registradas

- **Versión / fecha:** 02.00 · 20/06/26 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0001 · **Especificación:** ESP-DDDD · **Artefactos:** INT-002, CCI-01
- **Nombre v01.00:** «Mostrar lista de Órdenes de Servicio».

**Precondición:** El actor inició sesión con un perfil autorizado con permisos de lectura sobre el módulo de gestión de órdenes. Existe al menos una orden registrada en db_siger asociada a cliente, moto y tipo de servicio; las órdenes son consultables en cualquier estado («Recepcionado», «En Proceso», «Finalizado» o «Entregado»). Conexión activa con db_siger. El historial de estados y las firmas de autorización están vinculados a la orden.

**Flujo principal:**
1. El actor accede al módulo «Gestión de Órdenes de Servicio»; el sistema carga INT-0002.
2. El sistema presenta TBL-01 (Listado de Órdenes de Servicio): número de orden, cliente, placa, tipo de servicio, estado y acciones.
3. El actor ingresa un criterio en INP-07 (Buscar Orden de Servicio); el sistema filtra los registros coincidentes.
4. Selecciona una orden en TBL-01 y hace clic en BTN-05 (Ver Detalle).
5. El sistema muestra la información completa: INP-01 (Nombres y Apellidos), INP-02 (Teléfono), INP-03 (Placa), INP-04 (Color), INP-05 (Modelo), SEL-01 (Tipo de Servicio), INP-06 (Descripción del Servicio), LBL-03 (Estado Actual), fecha de recepción y firmas registradas.
6. El sistema presenta TBL-03 (Historial de Estados de la Orden).
7. El actor consulta y hace clic en BTN-02 (Cancelar); el sistema retorna a la vista inicial de consulta.

**Flujos alternativos:**
- Criterio sin resultados: el sistema muestra MSG-39 y mantiene disponible la búsqueda.

**Reglas y mensajes:**
- MSG-39: «No se encontraron órdenes de servicio con el criterio ingresado.»

**Postcondición:** La orden se visualiza sin modificar db_siger; cliente, moto, tipo de servicio, estado, historial y firmas permanecen íntegros. Solo operaciones de lectura (SELECT). INT-002 queda disponible para nuevas búsquedas.

**Datos y controles:** Tab_orden_servicio (SELECT). INT-002 Consulta de Órdenes de Servicio · INP-07 Buscar Orden de Servicio · TBL-01 Listado de Órdenes de Servicio · TBL-03 Historial de Estados de la Orden · LBL-03 Estado Actual de la Orden · BTN-06 Nueva Orden · BTN-02 Cancelar · BTN-05 Ver Detalle · MSG-39.

## ILA-0003 — Actualización de información de la orden de servicio

- **Versión / fecha:** 02.02 · 20/06/26 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0001 · **Especificación:** ESP-DDDD · **Artefactos:** INT-003, CCI-01
- **Nombre v01.00:** «Modificación y Actualización de Orden de Servicio».

**Precondición:** El actor inició sesión con un perfil autorizado con permisos de escritura para modificar órdenes. La orden existe en db_siger y no está en estado «Entregado» (órdenes entregadas cerradas, no admiten modificaciones). Si la orden tiene firmas de autorización registradas, las reglas del negocio impiden modificar datos críticos (placa de la moto o información previamente autorizada). Conexión activa con db_siger. Estados válidos configurados, permitiendo solo las transiciones autorizadas.

**Flujo principal:**
1. El actor accede al módulo «Gestión de Órdenes de Servicio»; el sistema carga INT-003.
2. Localiza la orden con INP-07 (Buscar Orden de Servicio) por número de orden, placa o nombre del cliente; el sistema muestra coincidencias en TBL-01.
3. Selecciona la orden y hace clic en BTN-03 (Editar); el sistema muestra la orden y habilita los campos permitidos.
4. Modifica: INP-01 (Nombres y Apellidos), INP-02 (Teléfono), INP-04 (Color), INP-05 (Modelo), SEL-01 (Tipo de Servicio), INP-06 (Descripción del Servicio), SEL-02 (Estado de la Orden). El sistema valida que la transición de estado sea válida.
5. Clic en BTN-01 (Guardar). El sistema valida: existencia de la orden, campos obligatorios, formato, transición válida de estado y restricciones por firmas registradas.
6. Si falla, muestra LBL-02 (Mensaje de Error) con el motivo (MSG-23 a MSG-29).
7. Si es correcta, actualiza la orden, registra fecha, hora y usuario responsable, muestra LBL-01 (Confirmación de operación exitosa), actualiza la vista y retorna a la vista principal.

**Flujos alternativos:**
- BTN-02 (Cancelar): descarta los cambios y retorna al listado sin modificar la base de datos.

**Reglas y mensajes:**
- Secuencia de estados: Recepcionado → En Proceso → Finalizado → Entregado.
- MSG-23: Campo Nombres y Apellidos vacío
- MSG-24: Campo Teléfono vacío o con formato inválido
- MSG-25: Campo Placa vacío o con formato inválido
- MSG-26: Campo Color de Moto vacío
- MSG-27: Campo Modelo de Moto vacío
- MSG-28: Tipo de Servicio sin Seleccionar
- MSG-29: Campo Descripción del Servicio vacío
- (v01.00) El cambio a «entregado» requería registrar la fecha y hora exacta de entrega.

**Postcondición:** Cambios persistidos en Tab_orden_servicio (db_siger), asociados al usuario responsable con fecha y hora para auditoría. Estado actualizado según la transición autorizada. Información disponible para consultas y procesos posteriores; INT-003 en estado consistente.

**Datos y controles:** Tab_orden_servicio (UPDATE). INT-003 Actualización de Información de la Orden de Servicio · INP-01 Nombres y Apellidos · INP-02 Teléfono · INP-03 Placa · INP-04 Color · INP-05 Modelo · INP-06 Descripción del Servicio · INP-07 Buscar Orden de Servicio · SEL-01 Tipo de Servicio · SEL-02 Estado de la Orden · LBL-01 Confirmación · LBL-02 Mensaje de Error · LBL-03 Estado Actual · BTN-01 Guardar · BTN-02 Cancelar · BTN-03 Editar (en el flujo; no listado en el Comentario).

## ILA-0004 — Eliminación de órdenes de servicio registradas

- **Versión / fecha:** 02.02 · 20/06/26 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0001 · **Especificación:** ESP-DDDD · **Artefactos:** INT-004, CCI-01
- **Nombre v01.00:** «Eliminación de Registro de Orden de Servicio» (entonces borrado lógico; desde v02.00 eliminación física con log de auditoría).

**Precondición:** El actor inició sesión con un perfil autorizado con permisos de eliminación sobre el módulo de gestión de órdenes. La orden existe en tab_OrdenServicio (db_siger) y está obligatoriamente en estado «Recepcionado» (no se permite «En Proceso», «Finalizado» o «Entregado»). La orden no tiene firmas de autorización ni movimientos asociados que comprometan la integridad y trazabilidad. Conexión activa con db_siger.

**Flujo principal:**
1. El actor accede al módulo «Gestión de Órdenes de Servicio»; el sistema carga INT-0004.
2. Localiza la orden con INP-07 (Buscar Orden de Servicio) por número de orden, placa o nombre del cliente; resultados en TBL-01.
3. Selecciona la orden; el sistema muestra LBL-03 con su resumen.
4. Selecciona SEL-03 (Motivo de Eliminación) y, opcionalmente, INP-08 (Observaciones).
5. Clic en BTN-04 (Eliminar); el sistema muestra LBL-04 (Confirmación de Eliminación) y el actor confirma.
6. El sistema valida existencia de la orden y motivo: si ya no existe, MSG-31 y cancela; si no hay motivo, MSG-32 y mantiene el formulario abierto.
7. Si es correcto, elimina la orden, registra fecha, hora, motivo y usuario en el log de auditoría, muestra LBL-01 (Confirmación de operación exitosa), actualiza el listado y retorna a la vista principal.

**Flujos alternativos:**
- BTN-02 (Cancelar): cancela la eliminación y retorna al listado sin modificar la base de datos.
- Estado no permite eliminación («En Proceso», «Finalizado» o «Entregado»): MSG-33 y bloquea la operación.
- Orden con firmas de autorización o movimientos asociados: MSG-34 y bloquea la operación.

**Reglas y mensajes:**
- MSG-31: Orden de Servicio no encontrada
- MSG-32: Motivo de Eliminación no seleccionado
- MSG-33: Estado de Orden no permite eliminación
- MSG-34: Orden con Firmas o Movimientos Asociados
- Se permite la eliminación física de órdenes no firmadas (no hay regulación que obligue a conservarlas); toda eliminación se registra en log.

**Postcondición:** Orden eliminada permanentemente de Tab_orden_servicio (db_siger). Log de auditoría con fecha, hora, usuario y motivo. Registros restantes íntegros. INT-004 en estado consistente.

**Datos y controles:** Tab_orden_servicio (DELETE), Tab_auditoria_orden_servicio (INSERT). INT-004 Eliminación de Órdenes de Servicio · INP-07 Buscar Orden de Servicio · SEL-03 Motivo de Eliminación · INP-08 Observaciones de Eliminación Adicionales · TBL-01 Listado de Órdenes de Servicio · LBL-01 Confirmación · LBL-03 Resumen de la Orden Seleccionada · LBL-04 Confirmación de Eliminación · BTN-04 Eliminar · BTN-02 Cancelar · MSG-31..MSG-34.

## ILA-0005 — Registro de Repuestos Utilizados en Orden de Servicio

- **Versión / fecha:** 02.00 · 20/06/2026 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0002 · **Especificación:** ESP-0005 · **Artefactos:** INT-005, CCI-01

**Precondición:** El actor inició sesión con un perfil autorizado con permisos de escritura sobre el módulo de gestión de órdenes para registrar repuestos utilizados. Existe una orden en tab_OS (Orden Servicio) de db_siger en estado «Recepcionado» o «En Proceso» (no se admiten «Finalizado» o «Cancelado»). Los repuestos están registrados en la tabla Repuesto con stock disponible mayor a cero y suficiente para la cantidad demandada. Conexión activa con db_siger para validar existencias y ejecutar las operaciones atómicas de inserción en el detalle y descuento de stock.

**Flujo principal:**
1. El actor accede al módulo «Registro de Repuestos» desde la gestión de órdenes de servicio.
2. El sistema carga la interfaz: encabezado, código de la ilación, banner informativo, selector de orden, buscador de repuestos y tabla de detalle.
3. El sistema presenta SEL-04 (Orden de Servicio) solo con órdenes «Recepcionado» o «En Proceso»; el actor selecciona una y el sistema muestra LBL-03 (Estado de la Orden).
4. El actor localiza el repuesto con SEL-05 (Buscar Repuesto por Código o Nombre); el sistema muestra código, descripción y stock disponible.
5. Ingresa la cantidad en INP-018 (Cantidad) y hace clic en BTN-07 (Agregar).
6. El sistema valida orden seleccionada, repuesto seleccionado, cantidad válida y stock suficiente. Si falla, muestra LBL-02 (MSG-xx: Error en el registro de repuestos) y no permite continuar.
7. Si es correcto, agrega el repuesto a TBL-02 (Detalle de Repuestos): código, descripción, cantidad y acción. El actor puede quitar filas con BTN-04 (Eliminar) y repite para cada repuesto.
8. Clic en BTN-01 (Guardar Repuestos): el sistema registra los repuestos en la orden, actualiza el detalle y descuenta automáticamente las cantidades del inventario.
9. Muestra LBL-01 (registro correcto), limpia el formulario y retorna a la vista principal del módulo.

**Flujos alternativos:**
- BTN-02 (Cancelar): cancela la operación y retorna al panel Gestión de Órdenes de Servicio sin registrar cambios.

**Reglas y mensajes:**
- MSG-01 (en el flujo «MSG-xx»): Error en el registro de repuestos.

**Postcondición:** Repuestos registrados en tab_DOR (DetalleOrdenRepuesto) vinculados a la orden, con trazabilidad de materiales. Stock en Repuesto descontado exactamente. TBL-02 en INT-0005 muestra el listado consolidado; formulario limpio y disponible. Transacción atómica sobre tab_DOR y tab_R cerrada con integridad referencial; la conexión retorna al pool y la sesión sigue intacta.

**Datos y controles:** tab_DOR (INSERT), tab_R (UPDATE; el Comentario lo llama «DetalleRepuesto»). INT-005 Pantalla de Registro de Repuestos · SEL-04 Selector de Orden de Servicio · SEL-05 Selector de Repuestos · INP-09 Campo Cantidad (en el flujo «INP-018») · BTN-01 Guardar Repuestos · BTN-02 Cancelar · BTN-04 Eliminar · BTN-07 Agregar · TBL-02 Detalle de Repuestos · LBL-01 Confirmación de registro exitoso · LBL-02 Mensaje de motivo de error · LBL-03 Estado de la Orden · MSG-01.

## ILA-0006 — Actualización de Repuestos en Orden de Servicio

- **Versión / fecha:** 01.10 · 07/06/26 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0002 · **Especificación:** ESP-0006 · **Artefactos:** INT-006, CCI-01

**Precondición:** El actor inició sesión con un perfil con permisos de escritura sobre «Gestión de Órdenes de Servicio». La orden existe en OrdenServicio (db_siger) y su estado no es «Entregado» ni «Cancelado». La orden tiene al menos un repuesto vinculado en DetalleOrdenRepuesto, que se carga en TBL-02. Conexión activa con db_siger para consultar el stock real en Repuesto y procesar la transacción en lote.

**Flujo principal:**
1. El actor accede al módulo Gestión de Órdenes de Servicio; el sistema muestra el listado de órdenes.
2. El actor selecciona una orden y hace clic en BTN-08 (Actualizar Repuesto).
3. El sistema carga INT-006 con los datos de la orden (SEL-04) y en TBL-02 los repuestos asociados (código, descripción, cantidad, stock disponible).
4. El actor modifica la vista en memoria:
   - Agregar: SEL-05 localiza el repuesto por código o nombre; el sistema verifica el stock; si no alcanza, muestra error; si alcanza, lo añade a TBL-02 con la cantidad de INP-09.
   - Modificar cantidad: edita INP-09 en la fila; el sistema valida visualmente contra el stock sin afectar el almacén.
   - Eliminar: BTN-09 (Quitar Repuesto) remueve la fila.
5. Repite el paso 4 las veces necesarias.
6. Clic en BTN-01 (Guardar Cambios). El sistema valida la información y la integridad de stock en db_siger.
7. Si es correcta, ejecuta la actualización en lote en una sola transacción: actualiza los registros de la orden y descuenta o devuelve el stock neto final.
8. Muestra LBL-01 (Confirmación de Actualización), cierra el formulario y retorna a la gestión de órdenes.

**Flujo alternativo:** BTN-02 (Cancelar): descarta los cambios en memoria sobre TBL-02 y regresa al panel sin alterar inventario ni base de datos.

**Postcondición:** Cambios registrados en lote en DetalleOrdenRepuesto bajo una única transacción atómica (commit). Stock en Repuesto actualizado por el impacto neto (descuenta lo añadido, devuelve lo disminuido o eliminado). INT-006 se cierra tras LBL-01 y la sesión sigue activa.

**Datos y controles:** tab_DOR (INSERT, UPDATE, DELETE), tab_R (UPDATE). TBL-02 Detalle de Repuestos Registrados · SEL-04 Selector de Orden · SEL-05 Selector de Repuestos · INP-09 Cantidad · BTN-01 Guardar Cambios · BTN-02 Cancelar · BTN-08 Actualizar Repuesto · BTN-09 Quitar Repuesto · LBL-01 Confirmación.

## ILA-0007 — Vinculación de Repuestos y Servicios con Comprobante de Pago

- **Versión / fecha:** 02.00 · 07/06/26 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0002 · **Especificación:** ESP-0007 · **Artefactos:** INT-007, CCI-01

**Precondición:** El actor inició sesión con un perfil autorizado con permisos de escritura y gestión comercial para el módulo de taller y el cierre comercial de órdenes. Existe una orden en tab_OS (Orden Servicio) de db_siger en estado estrictamente «Finalizado», con registros previos en las tablas de detalle de servicios y de repuestos utilizados. Existe un comprobante de pago electrónico válido emitido previamente, registrado en tab_CO (ComprobanteOficial), que coincide unívocamente con la transacción de la orden. Conexión activa con db_siger para verificar la facturación y actualizar el estado sin corromper la integridad referencial.

**Flujo principal:**
1. El actor accede al detalle de una orden finalizada mediante SEL-04 (Selector de Orden de Servicio).
2. El sistema carga INT-007 con TBL-05 (Datos del Cliente), TBL-06 (Datos del Vehículo), TBL-07 (Detalle de Servicios Realizados) y TBL-02 (Detalle de Repuestos Utilizados).
3. Clic en BTN-10 (Vincular Comprobante); el sistema consulta db_siger para recuperar el comprobante emitido desde el módulo EDU-0005.
4. Si no existe comprobante, bloquea la operación, muestra LBL-02 (MSG-xx: Error en la vinculación) indicando «Pendiente de Facturación» y no permite pasar a «Entregado».
5. Si existe, lo despliega en LBL-05: tipo, número, fecha de emisión, desglose de servicios, detalle de repuestos, subtotales y monto total facturado. El actor verifica la consistencia.
6. Clic en BTN-11 (Confirmar Vinculación); el sistema valida la integridad de la asociación. Ante un fallo inesperado, muestra LBL-02 con el motivo.
7. Si es correcta, asocia permanentemente el comprobante a la orden y registra la trazabilidad en una sola transacción; actualiza el estado de «Finalizado» a «Entregado».
8. Muestra LBL-01 (MSG-xx: Actualización realizada con éxito) y retorna al detalle de la orden con la información consolidada.

**Flujos alternativos:**
- BTN-02 (Cancelar Vinculación): cancela la asociación, limpia la previsualización del documento y regresa a la orden en estado «Finalizado» sin cambios.

**Reglas y mensajes:**
- Regla de Cierre Comercial: una orden finalizada sin comprobante electrónico emitido previamente en EDU-0005 no podrá cambiar a «Entregado» y se mantiene en «Finalizado» bajo la etiqueta interna «Pendiente de Facturación».
- MSG-xx: Error en la vinculación · MSG-xx: Actualización realizada con éxito.

**Postcondición:** Orden enlazada al comprobante oficial mediante claves foráneas en db_siger, con trazabilidad entre servicios, repuestos y documento tributario. Estado en OrdenServicio actualizado irreversiblemente de «Finalizado» a «Entregado» (cierre financiero y operativo; impide modificar sus detalles). TBL-02, TBL-05, TBL-06, TBL-07 y LBL-05 quedan en solo lectura tras LBL-01. Transacción confirmada (commit); la conexión vuelve al pool; INT-007 y la sesión siguen activas en modo consulta.

**Datos y controles:** tab_OS (OrdenServicio) (UPDATE). INT-007 Pantalla de Vinculación de Comprobante · SEL-04 Selector de Orden de Servicio · TBL-02 Detalle de Repuestos Utilizados · TBL-05 Datos de cliente (Nombre, DNI, Número Celular) · TBL-06 Datos vehículo (Placa, Modelo, Color) · TBL-07 Detalle de Servicios Realizados · BTN-02 Cancelar Vinculación · BTN-10 Vincular Comprobante · BTN-11 Confirmar Vinculación · LBL-01 Confirmación de Actualización / Registro Exitoso · LBL-02 Mensaje de motivo de error · LBL-05 Información del Comprobante (Tipo, Número y Fecha de Emisión).

## ILA-0075 — Registro de Conformidad de Servicio

- **Versión / fecha:** 01.00 · 20/06/26 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0019 · **Especificación:** ESP-DDDD (sin asignar; según manifiesto ESP-0075) · **Artefactos:** INT-075, CCI-01

**Precondición:** El actor inició sesión con un perfil autorizado con permisos de escritura sobre el módulo de post-servicio. Existe en db_siger una orden de servicio en estado «En Proceso» o «Por Entregar», con su proforma vinculada y liquidada. No existe conformidad asociada a esa orden en tab_CS. Conexión activa con db_siger para validar e insertar atómicamente (conformidad y firmas).

**Flujo principal:**
1. El actor accede a «Gestión de Conformidades» desde el panel de control de servicios finalizados.
2. El sistema carga INT-0075 con encabezado, código de la ilación, banner informativo, selector de orden y contenedores de resumen bloqueados.
3. Presenta SEL-04 (Selector de Orden de Servicio) solo con órdenes aptas para conformidad.
4. El actor selecciona una orden.
5. El sistema consulta db_siger y carga en solo lectura: TBL-05 (Datos del Cliente), TBL-06 (Datos del Vehículo, con kilometraje), TBL-07 (Detalle de Servicios Realizados) e insumos con el precio total de la orden.
6. El actor verifica y captura la rúbrica del cliente en PAD-01 (Panel de Captura de Firma Digital).
7. Clic en BTN-01 (Guardar).
8. El sistema valida que haya orden seleccionada, integridad de los datos y que la firma en PAD-01 no esté vacía.
9. Si falla, muestra LBL-02 (MSG-05: Error en el registro de conformidad) con el motivo y detiene el proceso.
10. Si es correcto, inserta atómicamente en tab_CS los metadatos del documento y la firma digitalizada.
11. Muestra LBL-01 (conformidad registrada y documento generado correctamente).
12. Limpia el formulario y retorna a la vista principal de consulta del módulo.

**Flujos alternativos:**
- BTN-02 (Cancelar): descarta la firma en memoria temporal y retorna al panel de Gestión de Órdenes de Servicio sin cambios en la base de datos.

**Reglas y mensajes:** MSG-05: Error en el registro de conformidad.

**Postcondición:** Conformidad registrada permanentemente en tab_CS, enlazada por llaves foráneas a la orden de servicio y su proforma, con inmutabilidad de montos, servicios e insumos. La firma (vector o mapa de bits) se almacena en el repositorio digital vinculada al documento. El estado de la orden pasa automáticamente a «Finalizado». Transacción cerrada con integridad referencial; conexión al pool y sesión activa.

**Datos y controles:** tab_CS (INSERT), tab_OS (UPDATE de estado). INT-075 Pantalla de Gestión de Conformidad de Servicio · SEL-04 Selector de Orden de Servicio · TBL-05 Datos del cliente · TBL-06 Datos del vehículo · TBL-07 Detalle de Servicios Realizados · PAD-01 Panel de Firma Digital · BTN-01 Guardar · BTN-02 Cancelar · LBL-01 Confirmación de operación exitosa · LBL-02 Mensaje de Error · MSG-05 Error en el registro de conformidad.

## ILA-0076 — Consulta e Historial de Conformidades de Servicio

- **Versión / fecha:** 01.00 · 20/06/26 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0019 · **Especificación:** ESP-DDDD (sin asignar; según manifiesto ESP-0076) · **Artefactos:** INT-076, CCI-01

**Precondición:** El actor inició sesión con un perfil autorizado con permisos de lectura sobre el módulo de post-servicio y el histórico de documentos. Conexión activa con db_siger para consultas de lectura indexadas.

**Flujo principal:**
1. El actor accede al submódulo «Historial de Conformidades» desde la gestión de post-servicio.
2. El sistema carga la vista de búsqueda con encabezado, código de la ilación, filtros de fecha, barra de búsqueda de órdenes y tabla de resultados vacía o precargada con los registros más recientes.
3. El actor usa INP-18 (Buscar por Orden de Servicio) o define un rango con INP-19 (Fecha Inicio) e INP-20 (Fecha Fin).
4. Clic en BTN-13 (Buscar).
5. El sistema valida la coherencia del rango de fechas y consulta (SELECT) tab_CS y tab_OS.
6. Sin coincidencias: muestra LBL-02 (MSG-06: No se encontraron conformidades con los criterios ingresados) y limpia la tabla.
7. Con resultados: muestra TBL-11 (Listado de Conformidades de Servicio) con código de conformidad, número de orden, cliente, placa, fecha de emisión y monto total.
8. Muestra LBL-06 con la cantidad total de registros encontrados.
9. El actor puede seleccionar un registro y pulsar BTN-05 (Ver Detalle) para abrir el documento completo en solo lectura, con visualización inmutable de la firma del cliente.

**Flujos alternativos:**
- BTN-02 (Cancelar) o limpiar filtros: restablece los campos de búsqueda y recarga el listado general por defecto sin cerrar la sesión.

**Reglas y mensajes:** MSG-06: No se encontraron conformidades con los criterios ingresados.

**Postcondición:** Conformidades filtradas y expuestas fielmente en TBL-11 para auditoría visual, sin alterar su persistencia. La consulta concluye y la conexión vuelve al pool.

**Datos y controles:** tab_CS (SELECT), tab_OS (SELECT). INT-076 Pantalla de Gestión de Conformidad de Servicio · INP-18 Buscar por Orden de Servicio · INP-19 Fecha Inicio · INP-20 Fecha Fin · BTN-13 Buscar · BTN-05 Ver Detalle · BTN-02 Cancelar · BTN-16 Limpiar filtro · TBL-11 Listado de Conformidades de Servicio · LBL-06 Total de registros encontrados · LBL-02 Mensaje de Error · MSG-06 No se encontraron conformidades con los criterios ingresados.

## ILA-0077 — Actualización de una Conformidad de Servicio

- **Versión / fecha:** 01.00 · 17/06/26 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0019 · **Especificación:** ESP-DDDD (sin asignar; según manifiesto ESP-0077) · **Artefactos:** INT-077, CCI-01

**Precondición:** El actor inició sesión con un perfil autorizado con permisos de escritura y edición sobre documentos post-servicio. El sistema está en la vista de consulta o detalle de una conformidad guardada en db_siger. Conexión activa con db_siger para validar y ejecutar el UPDATE.

**Flujo principal:**
1. Visualizando el detalle de una conformidad, el actor hace clic en BTN-03 (Editar).
2. El sistema habilita solo los campos que admiten corrección manual por error de registro (v.g., observaciones, notas aclaratorias o confirmaciones de kilometraje si aplica) y mantiene bloqueados los datos inmutables de la proforma, montos y la firma digital original.
3. El actor corrige los campos habilitados.
4. Clic en BTN-01 (Guardar).
5. El sistema valida las reglas de negocio y que no quede información obligatoria vacía.
6. Si falla, muestra LBL-02 (MSG-07: Error en la actualización de conformidad) con el motivo y mantiene la edición activa.
7. Si es correcto, actualiza de forma atómica el registro en tab_CS.
8. Muestra LBL-01 (actualización de la conformidad realizada con éxito).
9. Bloquea los campos, refresca los datos y regresa a la vista de solo consulta del documento.

**Flujos alternativos:**
- BTN-02 (Cancelar): descarta los cambios, restaura los valores originales de db_siger y vuelve a solo lectura.

**Reglas y mensajes:** MSG-07: Error en la actualización de conformidad.

**Postcondición:** Correcciones registradas permanentemente (UPDATE) en tab_CS, manteniendo la consistencia de los documentos enlazados. La interfaz vuelve a solo lectura; transacción cerrada con integridad referencial; conexión al pool y sesión activa.

**Datos y controles:** tab_CS (UPDATE). INT-077 Pantalla de Gestión de Conformidad de Servicio · BTN-01 Guardar · BTN-02 Cancelar · LBL-01 Confirmación de operación exitosa · LBL-02 Mensaje de Error · INP-94 Observaciones · TBL-01 Tabla orden de servicio · MSG-07 Error en la actualización de conformidad. (BTN-03 Editar se usa en el flujo pero no figura en el Comentario.)

## ILA-0078 — Eliminación de una Conformidad de Servicio

- **Versión / fecha:** 01.00 · 17/06/26 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0019 · **Especificación:** ESP-DDDD (sin completar) · **Artefactos:** INT-078, CCI-01

**Precondición:** El actor inició sesión con un perfil autorizado con permisos de eliminación o revocación en el módulo de post-servicio. El sistema está en la vista de detalle o consulta de una conformidad, mostrando el documento a dar de baja. Conexión activa y operativa con db_siger para ejecutar la eliminación y las actualizaciones de estado.

**Flujo principal:**
1. Visualizando la conformidad, el actor hace clic en BTN-04 (Eliminar).
2. El sistema despliega superpuesto el modal LBL-04 (Confirmación de Eliminación), solicitando validar la decisión de borrar el documento generado por error.
3. El actor confirma presionando el botón de aceptación del modal.
4. El sistema envía la orden de eliminación o revocación lógica a db_siger.
5. En una transacción atómica remueve o cambia el estado del registro en tab_CS y revierte el estado de la orden asociada en tab_OS de "Finalizado" a "Por Entregar" o "En Proceso" según corresponda.
6. Si ocurre error en la transacción o fallo de comunicación, muestra LBL-02 (MSG-08: Error en la eliminación de la conformidad) y mantiene el documento intacto.
7. Si es exitoso, limpia todos los datos residuales del formulario.
8. Muestra LBL-01 indicando que la conformidad de servicio fue eliminada de manera correcta.
9. Cierra el modal, actualiza TBL-11 (historial) y retorna a la vista principal de búsqueda del módulo.

**Flujos alternativos:**
- Cancelar en LBL-04: el sistema cancela la baja, cierra el modal y retorna a la vista de consulta sin alterar registros.

**Reglas y mensajes:**
- MSG-08: «Error en la eliminación de la conformidad» (vía LBL-02).

**Postcondición:** La conformidad es removida o revocada lógicamente de tab_CS (db_siger), desvinculando la firma del cliente y liberando la orden de servicio. El estado de la orden retrocede de forma consistente. TBL-11 en INT-0076 (sic; los artefactos indican INT-078) se actualiza omitiendo el registro. La transacción se cierra garantizando integridad referencial; la conexión vuelve al pool y la sesión sigue activa.

**Datos y controles:** tab_CS (DELETE / UPDATE de estado), tab_OS (UPDATE de estado). INT-078 Pantalla de Gestión de Conformidad de Servicio · TBL-11 Listado de Conformidades de Servicio · BTN-04 Eliminar · LBL-01 Confirmación de operación exitosa · LBL-02 Mensaje de Error · LBL-04 Confirmación de Eliminación · MSG-08 Error en la eliminación de la conformidad.
