# Ilaciones — MOD-08 Comprobantes de Pago

> Snapshot del Drive extraído el 2026-11-29. Fuente: carpeta «Elicitación de Requisitos». Se transcribe solo la última versión de cada documento. Ver [README](../README.md).

## ILA-0018 — Emitir boleta de venta para clientes personas naturales

- **Versión / fecha:** 02.00 · 27/06/26 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0005 · **Especificación:** ESP-DDDD (sin asignar en el documento) · **Artefactos:** INT-018, CCI-01

**Precondición:** El actor inició sesión con un perfil autorizado con permisos sobre «Gestión de Comprobantes de Pago» para emitir boletas (documentos tributarios oficiales). Existe una transacción en Tab_venta_moto, Tab_venta_repuesto o Tab_orden_servicio vinculada a un cliente persona natural en Tab_cliente, con comprobante pendiente. El cliente está clasificado como persona natural (emitir boleta a una persona jurídica sería un error tributario). Conectividad activa con el servicio web de SUNAT, con credenciales de la empresa (RUC, usuario SOL y clave) configuradas y vigentes, y db_siger disponible para la inserción en Tab_comprobante_oficial.

**Flujo principal:**
1. El actor accede al módulo Gestión de Comprobantes de Pago desde el menú principal.
2. El sistema carga INT-018 (Emisión de Boleta de Venta) y consulta Tab_venta_moto, Tab_venta_repuesto y Tab_orden_servicio filtrando transacciones con comprobante pendiente de clientes persona natural.
3. Las presenta en TBL-19 (N.° de transacción, tipo, cliente, monto total, fecha).
4. Si no hay transacciones pendientes, muestra MSG-59 en el área de TBL-19.
5. Opcionalmente el actor filtra con INP-36 (N.° de transacción) o INP-01 (Nombre del cliente).
6. Hace clic en BTN-28 (Buscar).
7. El sistema aplica los filtros sobre las tablas de transacción y Tab_cliente y actualiza TBL-19.
8. Si no hay resultados, muestra MSG-60 en el área de TBL-19.
9. El actor hace clic en BTN-21 (Emitir Boleta) en la fila.
10. El sistema presenta la vista previa en INT-018: N.° de boleta auto-generado, fecha de emisión, datos del cliente (LBL-10: nombre y documento), detalle de la transacción (LBL-11) y monto total (LBL-12).
11. El actor revisa y hace clic en BTN-56 (Confirmar Emisión) [el Comentario y el flujo alternativo lo nombran BTN-31].
12. El sistema se conecta con SUNAT por integración directa y transmite el comprobante para su registro y validación tributaria.
13. Si SUNAT no responde o devuelve error, muestra MSG-61 y mantiene la transacción sin cambios.
14. Confirmada la emisión por SUNAT, inserta en Tab_comprobante_oficial la boleta con tipo «Boleta», vinculada a la transacción y al cliente, con el número de serie oficial y el código de respuesta de SUNAT.
15. Actualiza la tabla de transacción origen a estado «Comprobante emitido».
16. Actualiza TBL-19 excluyendo la transacción.
17. Muestra MSG-62.
18. Habilita BTN-22 (Imprimir / Descargar).

**Flujo alternativo:** BTN-02 (Cancelar) en cualquier momento antes de confirmar con BTN-31: descarta la vista previa sin registrar en Tab_comprobante_oficial ni enviar datos a SUNAT y retorna a TBL-19 en INT-018.

**Reglas y mensajes:**
- MSG-59: "No existen transacciones pendientes de emisión de boleta para clientes personas naturales."
- MSG-60: "No se encontraron transacciones que coincidan con el criterio de búsqueda ingresado."
- MSG-61: "Error de comunicación con la plataforma de la SUNAT: [detalle del error]. El comprobante no fue emitido. Verifique la conectividad e intente nuevamente."
- MSG-62: "La boleta de venta ha sido emitida y registrada exitosamente en la SUNAT."
- La boleta solo se emite para clientes persona natural; tras emitirse, la transacción origen no puede eliminarse ni modificarse.

**Postcondición:** Boleta registrada de forma permanente en Tab_comprobante_oficial (tipo «Boleta»), vinculada a la transacción origen y al cliente persona natural, con número de serie oficial y código de respuesta de SUNAT. La transacción origen queda en «Comprobante emitido», restringiendo definitivamente su eliminación o modificación. TBL-19 actualizada; BTN-22 habilitado. Conexión con db_siger cerrada de forma controlada.

**Datos y controles:** Tab_comprobante_oficial (INSERT), Tab_venta_moto / Tab_venta_repuesto / Tab_orden_servicio (UPDATE — estado a 'Comprobante emitido'), Tab_cliente (SELECT). INT-018 Emisión de Boleta de Venta · INP-36 N.° de transacción (opcional) · INP-01 Nombre del cliente (opcional) · BTN-28 Buscar · BTN-21 Emitir Boleta (por fila) · BTN-31 Confirmar Emisión (envía a SUNAT y luego registra) · BTN-22 Imprimir / Descargar (solo tras emisión exitosa ante SUNAT) · BTN-02 Cancelar · TBL-19 Transacciones pendientes (N.° Transacción, Tipo, Cliente, Monto Total, Fecha) · LBL-10 Datos del cliente · LBL-11 Detalle de la transacción · LBL-12 Monto total · MSG-59 · MSG-60 · MSG-61 · MSG-62.

**Nota (v01.00):** usaba tablas VentaMoto/VentaRepuesto/OrdenServicio/Cliente/ComprobanteOficial, TBL-18, INP-55/56, BTN-54..58 y LBL-27..30.

## ILA-0019 — Emitir factura para clientes con personería jurídica

- **Versión / fecha:** 02.00 · 27/06/26 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0005 · **Especificación:** ESP-DDDD (sin asignar en el documento) · **Artefactos:** INT-019, CCI-01

**Precondición:** El actor inició sesión con un perfil autorizado con permisos sobre «Gestión de Comprobantes de Pago» para emitir facturas. Existe una transacción en Tab_venta_moto, Tab_venta_repuesto o Tab_orden_servicio vinculada a un cliente con personería jurídica en Tab_cliente, con comprobante pendiente. El cliente está clasificado como persona jurídica o empresa y tiene RUC registrado (dato obligatorio para la validez tributaria). Conectividad activa con el servicio web de SUNAT, con credenciales de la empresa (RUC, usuario SOL y clave) configuradas y vigentes en db_siger, y db_siger disponible para la inserción atómica en Tab_comprobante_oficial.

**Flujo principal:**
1. El actor accede al módulo Gestión de Comprobantes de Pago desde el menú principal.
2. El sistema carga INT-019 (Emisión de Factura) y consulta Tab_venta_moto, Tab_venta_repuesto y Tab_orden_servicio filtrando transacciones con comprobante pendiente de clientes con personería jurídica.
3. Las presenta en TBL-20 (N.° de transacción, tipo, razón social, RUC, monto total, fecha).
4. Si no hay transacciones pendientes, muestra MSG-63 en el área de TBL-20.
5. Opcionalmente el actor filtra con INP-36 (N.° de transacción), INP-13 (Razón social) o INP-14 (RUC).
6. Hace clic en BTN-28 (Buscar).
7. El sistema aplica los filtros y actualiza TBL-20.
8. Si no hay resultados, muestra MSG-64 en el área de TBL-20.
9. El actor hace clic en BTN-21 (Emitir Factura) en la fila.
10. El sistema presenta la vista previa en INT-019: N.° de factura auto-generado, fecha de emisión, datos del cliente (LBL-10: razón social y RUC), detalle de la transacción (LBL-11) y monto total más IGV (LBL-12).
11. El actor revisa y hace clic en BTN-31 (Confirmar Emisión).
12. El sistema se conecta con SUNAT por integración directa y transmite el comprobante para su registro y validación tributaria.
13. Si SUNAT no responde o devuelve error, muestra MSG-61 y mantiene la transacción sin cambios.
14. Confirmada la emisión, inserta en Tab_comprobante_oficial la factura con tipo «Factura», vinculada a la transacción y al cliente, con el número de serie oficial y el código de respuesta de SUNAT.
15. Actualiza la tabla de transacción origen a estado «Comprobante emitido».
16. Actualiza TBL-20 excluyendo la transacción.
17. Muestra MSG-62.
18. Habilita BTN-22 (Imprimir / Descargar).

**Flujo alternativo:** BTN-02 (Cancelar) en cualquier momento antes de confirmar con BTN-31: descarta la vista previa sin registrar en Tab_comprobante_oficial ni enviar datos a SUNAT y retorna a TBL-20 en INT-019.

**Reglas y mensajes:**
- MSG-63: "No existen transacciones pendientes de emisión de factura para clientes con personería jurídica."
- MSG-64: "No se encontraron transacciones que coincidan con el criterio de búsqueda ingresado."
- MSG-61: "Error de comunicación con la plataforma de la SUNAT: [detalle del error]. La factura no fue emitida. Verifique la conectividad e intente nuevamente."
- MSG-62: "La factura ha sido emitida y registrada exitosamente en la SUNAT."
- La factura solo se emite para clientes con personería jurídica y RUC registrado; tras emitirse, la transacción origen no puede eliminarse ni modificarse.

**Postcondición:** Factura registrada de forma permanente en Tab_comprobante_oficial (tipo «Factura»), vinculada a la transacción origen y al cliente, con RUC, razón social, número de serie oficial y código de respuesta de SUNAT. Transacción origen en «Comprobante emitido», restringiendo definitivamente su eliminación o modificación. TBL-20 actualizada; BTN-22 habilitado. Conexión con db_siger cerrada de forma controlada.

**Datos y controles:** Tab_comprobante_oficial (INSERT), Tab_venta_moto / Tab_venta_repuesto / Tab_orden_servicio (UPDATE — estado a 'Comprobante emitido'), Tab_cliente (SELECT). INT-019 Emisión de Factura · INP-36 N.° de transacción (opcional) · INP-13 Razón social (opcional) · INP-14 RUC (opcional) · BTN-28 Buscar · BTN-21 Emitir Factura (por fila) · BTN-31 Confirmar Emisión · BTN-22 Imprimir / Descargar (solo tras emisión exitosa ante SUNAT) · BTN-02 Cancelar · TBL-20 Transacciones pendientes (N.° Transacción, Tipo, Razón Social, RUC, Monto Total, Fecha) · LBL-10 Datos del cliente · LBL-11 Detalle · LBL-12 Monto total más IGV · MSG-63 · MSG-64 · MSG-61 · MSG-62.

**Nota (v01.00):** usaba tablas VentaMoto/VentaRepuesto/OrdenServicio/Cliente/ComprobanteOficial, TBL-01, INP-01..03, BTN-01..05 y LBL-01..04.

## ILA-0020 — Generar el comprobante al aceptar el presupuesto o realizar la compra

- **Versión / fecha:** 02.00 · 27/06/26 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0005 · **Especificación:** ESP-DDDD (sin asignar en el documento) · **Artefactos:** INT-020, CCI-01

**Precondición:** El actor inició sesión con un perfil autorizado con permisos sobre «Gestión de Comprobantes de Pago» para generar comprobantes derivados de presupuestos aceptados o compras directas. Existe una transacción en Tab_orden_servicio, Tab_venta_moto o Tab_venta_repuesto con estado «Aceptado» o «Compra confirmada» sin comprobante emitido en Tab_comprobante_oficial. El cliente vinculado está registrado en Tab_cliente con su clasificación (persona natural o jurídica) disponible, pues el sistema determina automáticamente el tipo (boleta o factura). Conectividad activa con SUNAT, credenciales de la empresa configuradas y vigentes en db_siger, y db_siger disponible para la inserción y la actualización atómicas.

**Flujo principal:**
1. El actor accede al módulo Gestión de Comprobantes de Pago desde el menú principal.
2. El sistema carga INT-020 (Generación de Comprobante por Aceptación de Presupuesto o Compra) y consulta Tab_orden_servicio, Tab_venta_moto y Tab_venta_repuesto filtrando transacciones «Aceptado» o «Compra confirmada» sin comprobante en Tab_comprobante_oficial.
3. Las presenta en TBL-21 (N.° de transacción, tipo, cliente, personería, monto total, fecha).
4. Si no hay transacciones en el estado requerido, muestra MSG-65 en el área de TBL-21.
5. Opcionalmente el actor filtra con INP-36 (N.° de transacción) o INP-13 (Nombre / razón social del cliente).
6. Hace clic en BTN-28 (Buscar).
7. El sistema aplica los filtros y actualiza TBL-21.
8. Si no hay resultados, muestra MSG-66 en el área de TBL-21.
9. El actor hace clic en BTN-21 (Generar Comprobante) en la fila.
10. El sistema consulta Tab_cliente para determinar la personería: persona natural → boleta; persona jurídica → factura.
11. Presenta la vista previa en INT-020: tipo determinado (LBL-13), datos del cliente (LBL-10: nombre o razón social, documento o RUC), detalle (LBL-11) y monto total (LBL-12, con IGV si es factura).
12. El actor verifica y hace clic en BTN-31 (Confirmar Emisión).
13. El sistema se conecta con SUNAT por integración directa y transmite el comprobante.
14. Si SUNAT no responde o devuelve error, muestra MSG-61 y mantiene la transacción sin cambios.
15. Confirmada la emisión, inserta en Tab_comprobante_oficial el comprobante con el tipo correspondiente (Boleta o Factura), vinculado a la transacción y al cliente, con número de serie oficial y código de respuesta de SUNAT.
16. Actualiza la tabla de transacción origen a «Comprobante emitido».
17. Actualiza TBL-21 excluyendo la transacción.
18. Muestra MSG-62.
19. Habilita BTN-22 (Imprimir / Descargar).

**Flujo alternativo:** BTN-02 (Cancelar) en cualquier momento antes de confirmar con BTN-31: descarta la vista previa sin registrar en Tab_comprobante_oficial ni enviar datos a SUNAT y retorna a TBL-21 en INT-020.

**Reglas y mensajes:**
- MSG-65: "No existen transacciones con presupuesto aceptado o compra confirmada pendientes de emisión de comprobante."
- MSG-66: "No se encontraron transacciones que coincidan con el criterio de búsqueda ingresado."
- MSG-61: "Error de comunicación con la plataforma de la SUNAT: [detalle del error]. El comprobante no fue emitido. Verifique la conectividad e intente nuevamente."
- MSG-62: "El comprobante ha sido emitido y registrado exitosamente en la SUNAT."
- Tipo de comprobante automático según personería: persona natural → Boleta; persona jurídica → Factura (IGV en factura).

**Postcondición:** Comprobante registrado de forma permanente en Tab_comprobante_oficial con el tipo correcto (Boleta o Factura) según la personería, vinculado a la transacción origen, con número de serie oficial y código de respuesta de SUNAT. Transacción origen en «Comprobante emitido», restringiendo su eliminación o modificación y habilitando su cierre formal. TBL-21 actualizada; BTN-22 habilitado. Conexión con db_siger cerrada de forma controlada.

**Datos y controles:** Tab_comprobante_oficial (INSERT), Tab_orden_servicio / Tab_venta_moto / Tab_venta_repuesto (UPDATE — estado a 'Comprobante emitido'), Tab_cliente (SELECT). INT-020 · INP-36 N.° de transacción (opcional) · INP-13 Nombre / razón social (opcional) · BTN-28 Buscar · BTN-21 Generar Comprobante (por fila; determina el tipo) · BTN-31 Confirmar Emisión · BTN-22 Imprimir / Descargar (solo tras emisión exitosa ante SUNAT) · BTN-02 Cancelar · TBL-21 (N.° Transacción, Tipo, Cliente, Personería, Monto Total, Fecha) · LBL-13 Tipo de comprobante · LBL-10 Datos del cliente · LBL-11 Detalle · LBL-12 Monto total · MSG-65 · MSG-66 · MSG-61 · MSG-62.

**Nota (v01.00):** usaba tablas OrdenServicio/VentaMoto/VentaRepuesto/Cliente/ComprobanteOficial, TBL-01, INP-01/02, BTN-01..05 y LBL-01..05.

## ILA-0021 — Eliminar un comprobante antes de su emisión definitiva

- **Versión / fecha:** 02.00 · 27/06/26 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0005 · **Especificación:** ESP-DDDD (sin asignar en el documento) · **Artefactos:** INT-021, CCI-01

**Precondición:** El actor inició sesión con un perfil autorizado con permisos sobre «Gestión de Comprobantes de Pago» para eliminar comprobantes pendientes. Existe en Tab_comprobante_oficial al menos un registro en estado «Pendiente» o «Borrador» (no emitido definitivamente ni enviado a SUNAT). El comprobante no fue enviado a SUNAT ni tiene número de serie oficial asignado; si lo tiene, debe gestionarse una anulación formal ante SUNAT (fuera de esta funcionalidad). db_siger activa para ejecutar de forma atómica el DELETE sobre Tab_comprobante_oficial y el UPDATE de restauración de la transacción origen.

**Flujo principal:**
1. El actor accede al módulo Gestión de Comprobantes de Pago desde el menú principal.
2. El sistema carga INT-021 (Eliminación de Comprobante Pendiente) y consulta Tab_comprobante_oficial filtrando registros «Pendiente» o «Borrador».
3. Los presenta en TBL-22 (N.° de comprobante, tipo Boleta/Factura, cliente, monto total, fecha de creación).
4. Si no hay comprobantes pendientes o borrador, muestra MSG-67 en el área de TBL-22.
5. Opcionalmente el actor filtra con INP-39 (N.° de comprobante) o INP-13 (Nombre / razón social del cliente).
6. Hace clic en BTN-28 (Buscar).
7. El sistema aplica los filtros y actualiza TBL-22.
8. Si no hay resultados, muestra MSG-68 en el área de TBL-22.
9. El actor hace clic en BTN-04 (Eliminar) en la fila.
10. El sistema abre MOD-04 (Confirmación de Eliminación) con LBL-14 (tipo, N.° de comprobante y cliente) y solicita confirmación explícita.
11. El actor hace clic en BTN-32 (Confirmar Eliminación).
12. El sistema consulta Tab_comprobante_oficial para verificar que no fue enviado a SUNAT ni tiene número de serie oficial.
13. Si ya fue enviado o tiene serie oficial, muestra MSG-69 dentro de MOD-04 y cierra el modal sin operar sobre la base de datos.
14. Si no fue enviado, ejecuta de forma atómica el DELETE en Tab_comprobante_oficial.
15. Actualiza la transacción origen (Tab_venta_moto, Tab_venta_repuesto o Tab_orden_servicio) restaurando su estado previo («Aceptado» o «Compra confirmada»).
16. Cierra MOD-04 y actualiza TBL-22.
17. Muestra MSG-70.

**Flujo alternativo:** BTN-15 (Cancelar) en MOD-04 antes de confirmar con BTN-32: cierra el modal sin DELETE ni UPDATE y retorna a TBL-22 en INT-021 con el comprobante intacto.

**Reglas y mensajes:**
- MSG-67: "No existen comprobantes en estado Pendiente o Borrador disponibles para eliminación."
- MSG-68: "No se encontraron comprobantes que coincidan con el criterio de búsqueda ingresado."
- MSG-69: "No es posible eliminar este comprobante porque ya fue enviado a la SUNAT y cuenta con número de serie oficial asignado. Para anularlo, gestione el procedimiento formal de anulación ante la SUNAT."
- MSG-70: "El comprobante ha sido eliminado exitosamente. La transacción origen ha sido restaurada a su estado anterior y queda disponible para una nueva emisión de comprobante."
- Solo se eliminan comprobantes no enviados a SUNAT y sin número de serie oficial; los emitidos requieren anulación formal ante SUNAT.

**Postcondición:** El comprobante deja de existir en Tab_comprobante_oficial sin afectar otros registros ni generar inconsistencias tributarias. La transacción origen queda restaurada a su estado previo y disponible para una nueva emisión. TBL-22 actualizada; no se realiza ninguna operación en SUNAT. Conexión con db_siger cerrada de forma controlada.

**Datos y controles:** Tab_comprobante_oficial (DELETE), Tab_venta_moto / Tab_venta_repuesto / Tab_orden_servicio (UPDATE — restauración de estado previo). INT-021 Eliminación de Comprobante Pendiente · INP-39 N.° de comprobante (opcional) · INP-13 Nombre / razón social (opcional, sobre Tab_cliente) · BTN-28 Buscar · BTN-04 Eliminar (por fila; abre MOD-04) · BTN-32 Confirmar Eliminación (verifica y, si procede, DELETE + UPDATE) · BTN-15 Cancelar (en MOD-04) · TBL-22 (N.° Comprobante, Tipo, Cliente, Monto Total, Fecha Creación) · MOD-04 Modal de confirmación · LBL-14 Datos del comprobante · MSG-67 · MSG-68 · MSG-69 · MSG-70.

**Nota (v01.00):** usaba tabla ComprobanteOficial, TBL-01, INP-01/02, BTN-01..04, MOD-01 y LBL-01..03.

## ILA-0022 — Emitir comprobantes directamente a través de la plataforma de la SUNAT

- **Versión / fecha:** 02.00 · 27/06/26 · **Estado:** Concluido · **Importancia:** Vital
- **Actor:** ACT-0001 · **Educción:** EDU-0005 · **Especificación:** ESP-DDDD (sin asignar en el documento) · **Artefactos:** INT-022, CCI-01

**Precondición:** El actor inició sesión con un perfil autorizado con permisos sobre el módulo de Gestión de Comprobantes de Pago y para ejecutar la integración directa con la SUNAT (solo personal habilitado transmite en nombre del negocio). Existe al menos un comprobante (Boleta o Factura) en Tab_comprobante_oficial (db_siger) con estado «Listo para emisión» (datos completos y validados internamente) aún no enviado a SUNAT. Conectividad activa con el servicio web de la SUNAT (API o portal de integración directa) con las credenciales de la empresa (RUC, usuario SOL y clave) configuradas y vigentes en db_siger; sin ella la operación deberá reintentarse al restablecerse. db_siger activa y disponible para actualizar el estado y registrar la trazabilidad (incluido el número de serie oficial).

**Flujo principal:**
1. El actor accede al módulo de Gestión de Comprobantes de Pago desde el menú principal.
2. El sistema carga INT-022 (Emisión Directa vía SUNAT) y consulta (SELECT) Tab_comprobante_oficial filtrando estado «Listo para emisión».
3. Presenta los registros en TBL-23: N.° de comprobante, tipo (Boleta / Factura), cliente, monto total y fecha de generación. Si no hay, muestra MSG-71.
4. Opcionalmente el actor ingresa INP-39 (N.° de comprobante) o INP-13 (Nombre / razón social del cliente) y hace clic en BTN-28 (Buscar).
5. El sistema aplica los filtros y actualiza TBL-23; si no hay resultados, muestra MSG-72.
6. El actor hace clic en BTN-33 (Enviar a SUNAT) en la fila del comprobante.
7. El sistema recupera los datos del comprobante y del cliente y presenta la vista de confirmación en INT-022: tipo (LBL-13), datos del cliente (LBL-10), N.° de comprobante interno (LBL-15) y monto total (LBL-12, con IGV si es factura).
8. El actor verifica y hace clic en BTN-34 (Confirmar Envío a SUNAT).
9. El sistema se conecta con la SUNAT por integración directa y transmite los datos. Si la SUNAT no responde o devuelve error, muestra MSG-61 y mantiene el comprobante en «Listo para emisión» sin modificaciones.
10. La SUNAT responde con la confirmación de registro, el número de serie oficial y el código de respuesta de aceptación.
11. El sistema ejecuta UPDATE en Tab_comprobante_oficial: estado «Emitido», número de serie oficial y código de respuesta.
12. Actualiza TBL-23 excluyendo el comprobante emitido y muestra MSG-73.
13. Habilita BTN-22 (Imprimir / Descargar) para obtener el comprobante con número de serie oficial.

**Flujos alternativos:**
- Cancelar: BTN-02 (Cancelar) en cualquier momento antes de confirmar con BTN-34 descarta la vista de confirmación sin operar en la SUNAT ni modificar Tab_comprobante_oficial y retorna a TBL-23 en INT-022.

**Reglas y mensajes:**
- MSG-71: «No existen comprobantes listos para envío a la plataforma de la SUNAT.»
- MSG-72: «No se encontraron comprobantes que coincidan con el criterio de búsqueda ingresado.»
- MSG-61: «Error de comunicación con la plataforma de la SUNAT: [detalle del error]. El comprobante no fue emitido. Puede reintentar el envío mediante BTN-22 (Reintentar) o volver al listado.»
- MSG-73: «El comprobante ha sido registrado exitosamente ante la SUNAT. Número de serie oficial asignado: [número de serie].»
- El comprobante emitido no puede eliminarse con la funcionalidad ordinaria (ILA-0021); cualquier rectificación se gestiona por anulación o nota de crédito ante la SUNAT.

**Postcondición:** Comprobante registrado oficialmente en la SUNAT con su número de serie tributario; en Tab_comprobante_oficial queda «Emitido» con código de respuesta y número de serie (trazabilidad completa). No eliminable vía ILA-0021. TBL-23 excluye el comprobante y BTN-22 queda habilitado para imprimir/descargar. La conexión con db_siger se cierra de forma controlada.

**Datos y controles:** Tab_comprobante_oficial (UPDATE — estado «Emitido», N.° de serie SUNAT y código de respuesta); filtro sobre Tab_cliente. INT-022 Emisión Directa vía SUNAT · INP-39 N.° de comprobante (opcional) · INP-13 Nombre / razón social del cliente (opcional) · BTN-28 Buscar · BTN-33 Enviar a SUNAT (por fila) · BTN-34 Confirmar Envío a SUNAT · BTN-22 Imprimir / Descargar (solo tras emisión exitosa) · BTN-02 Cancelar / Volver al listado · TBL-23 (N.° Comprobante, Tipo, Cliente, Monto Total, Fecha Generación) · LBL-13 Tipo · LBL-10 Datos del cliente · LBL-15 N.° interno · LBL-12 Monto total · MSG-71, MSG-72, MSG-61, MSG-73.
