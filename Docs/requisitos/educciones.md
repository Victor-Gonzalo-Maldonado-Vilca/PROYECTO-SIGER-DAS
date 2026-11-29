# Educciones (EDU-0001 a EDU-0021)

> Snapshot del Drive extraído el 2026-11-29. Fuente: carpeta «Elicitación de Requisitos». Se transcribe solo la última versión de cada documento. Ver [README](README.md).

## EDU-0001 — Gestión de Recepción y Entrega de Motos

- **Versión / fecha:** 02.00 · 03/06/26 · **Estado:** Pendiente · **Importancia:** Vital
- **Actor:** ACT-0001 · **Fuente:** ENT-0001 · **Experto:** Ninguno
- **Ilaciones:** ILA-DDDD (no asignadas en el documento; por trazabilidad: ILA-0001 a ILA-0004)
- **Historial de nombres:** v01.00 «Proceso de recepción y entrega de moto en taller» (29/04/26) → v01.01 en adelante «Gestión de Recepción y Entrega de Motos».

**Descripción:** El sistema debe permitir:
- Registrar los datos del cliente (nombres y apellidos, teléfono) y de la moto (placa, color, modelo) durante la recepción.
- Registrar el tipo de servicio solicitado (mantenimiento o reparación).
- Generar una orden de servicio asociada al cliente y la moto.
- Registrar las firmas de autorización del jefe de taller, recepcionista y cliente.
- Registrar y actualizar el estado de la orden de servicio (recepcionado, en proceso, finalizado y entregado).
- Consultar las órdenes de servicio registradas.
- Actualizar la información de una orden de servicio.
- Eliminar órdenes de servicio registradas.

**Comentario:** La gestión contempla el proceso de recepción y entrega de motos mediante órdenes de servicio. La generación de proformas/presupuestos deberá manejarse en una educción independiente si el negocio requiere una gestión específica para presupuestos.

**Contexto (v01.00):** El cliente entrega su moto al taller; el recepcionista registra cliente, moto y servicio; se genera una proforma con diagnóstico que firman jefe de taller, recepcionista y cliente; autorizada, la moto pasa a mantenimiento y al concluir se entrega. La firma tripartita es un requisito actual del negocio; el sistema debe registrar cada transición de estado de la orden.

## EDU-0002 — Gestión de Órdenes de Servicio

- **Versión / fecha:** 01.03 · 18/06/26 · **Estado:** Pendiente · **Importancia:** Vital
- **Actor:** ACT-0001 · **Fuente:** ENT-0001 · **Experto:** Ninguno
- **Ilaciones:** ILA-0005, ILA-0006, ILA-0007
- **Historial de nombres:** v01.00 «Registro de repuestos utilizados en reparaciones» (29/04/26) → v01.01 «Gestión de Repuestos en Órdenes de Servicio» (03/05/26) → v01.02/01.03 «Gestión de Órdenes de Servicio».

**Descripción:** El sistema debe permitir:
- Registrar órdenes de servicio para mantenimiento o reparación de motos.
- Asociar la orden de servicio a un cliente y una moto.
- Registrar los repuestos utilizados en cada orden de servicio.
- Descontar automáticamente del inventario los repuestos asignados a una orden.
- Consultar las órdenes de servicio registradas.
- Actualizar la información de las órdenes de servicio.
- Eliminar órdenes de servicio registradas.
- Vincular los repuestos utilizados y servicios realizados con su respectivo comprobante de pago.

**Comentario:** La gestión de órdenes de servicio debe integrarse con la gestión de repuestos para mantener el control del inventario y el seguimiento de los servicios realizados en el taller.

**Contexto (v01.00):** Actualmente el taller utiliza la orden de servicio y la proforma para registrar qué repuestos se usaron en cada reparación. En la práctica no siempre se descarga correctamente el stock al entregar un repuesto al mecánico. El sistema debe obligar el registro de salida de repuesto al momento de asignarlo a una orden de trabajo.

## EDU-0003 — Gestión de Tipos de Transacción

- **Versión / fecha:** 01.02 · 06/05/26 · **Estado:** Pendiente · **Importancia:** Vital
- **Actor:** ACT-0001 · **Fuente:** ENT-0001 · **Experto:** Ninguno
- **Ilaciones:** ILA-DDDD (sin vincular en el documento)
- **Historial de nombres:** v01.00 «Diferenciación entre venta de repuestos y servicio de taller» (29/04/26) → v01.01/01.02 «Gestión de Tipos de Transacción».

**Descripción:** El sistema debe permitir:
- Registrar tipos de transacción del negocio.
- Consultar los tipos de transacción registrados.
- Actualizar la información de los tipos de transacción.
- Eliminar tipos de transacción.
- Clasificar las operaciones realizadas según el tipo de transacción.
- Generar reportes de ingresos por tipo de transacción en un período determinado.

**Comentario:** La gestión permitirá administrar dinámicamente nuevos tipos de transacción en caso el negocio incorpore nuevas líneas de servicio o venta en el futuro.

**Contexto (v01.00):** El negocio distingue la venta directa de repuestos o accesorios (sin servicio de taller) del servicio de reparación o mantenimiento, y las registra por separado para conocer cuánto genera cada área semanal o mensualmente. El propietario gestiona tres áreas diferenciadas: servicio de taller, venta de repuestos/accesorios y venta de motos; el sistema debe reflejar esta separación de manera nativa para permitir reportes por área.

## EDU-0004 — Gestión de Venta de Motos

- **Versión / fecha:** 01.02 · 06/05/26 · **Estado:** Pendiente · **Importancia:** Vital
- **Actor:** ACT-0001 · **Fuente:** ENT-0001 · **Experto:** Ninguno
- **Ilaciones:** ILA-DDDD (sin vincular en el documento)
- **Historial de nombres:** v01.00 «Registro de datos al vender una moto» (29/04/26) → v01.01/01.02 «Gestión de Venta de Motos».

**Descripción:** El sistema debe permitir:
- Registrar los datos de la moto: marca, modelo, año, color, número de motor y número de chasis.
- Validar la unicidad del número de motor y número de chasis para evitar registros duplicados.
- Registrar las ventas de motos realizadas.
- Consultar las ventas de motos registradas.
- Actualizar la información de las ventas de motos.
- Eliminar registros de ventas de motos.
- Generar el comprobante de venta asociado a la transacción.
- Asociar la venta realizada con el cliente correspondiente.

**Comentario:** Los números de motor y chasis son datos críticos para la identificación legal del vehículo y el trámite de placa. La gestión debe integrarse con la emisión de comprobantes de venta para mantener la trazabilidad de las transacciones.

**Contexto (v01.00):** Al vender una moto se registran número de serie (chasis), número de motor y color; permiten tramitar la placa sin duplicidades. El cliente recibe una boleta con los datos del vehículo (motor, serie, marca, modelo, año). En v01.00 no se registraban datos del comprador (en v01.02 se pide asociar la venta al cliente).

## EDU-0005 — Gestión de Comprobantes de Pago

- **Versión / fecha:** 01.02 · 03/05/26 · **Estado:** Pendiente · **Importancia:** Vital
- **Actor:** ACT-0001 · **Fuente:** ENT-0001 · **Experto:** Ninguno
- **Ilaciones:** ILA-DDDD (sin asignar en el documento)
- **Historial de nombres:** v01.00 «Emisión de comprobantes de pago (boleta y factura)» (29/04/26) → v01.01/01.02 «Gestión de Comprobantes de Pago».

**Descripción:** El sistema debe permitir:
- Emitir boleta de venta para clientes personas naturales.
- Emitir factura para clientes con personería jurídica o empresas.
- Generar el comprobante una vez que el cliente acepta el presupuesto o realiza la compra.
- Eliminar un comprobante antes de su emisión definitiva.
- Emitir comprobantes directamente a través de la plataforma de la SUNAT (integración directa).

**Comentario:** La emisión se realiza directamente a través de la página de SUNAT, sin registro previo en un sistema intermedio. Se elimina la nota de evaluación de fases posteriores, ya que la integración directa con SUNAT está confirmada.

**Contexto (v01.00):** El negocio emite boleta y factura tanto en formato impreso (papel) como a través del sistema informático actual; el comprobante se genera cuando el cliente acepta el presupuesto o realiza la compra.

## EDU-0006 — Gestión de Proveedores

- **Versión / fecha:** 01.02 · 06/05/26 · **Estado:** Pendiente · **Importancia:** Vital
- **Actor:** ACT-0001 · **Fuente:** ENT-0001 · **Experto:** Ninguno
- **Ilaciones:** ILA-DDDD (sin asignar en el documento)
- **Historial de nombres:** v01.00 «Registro de proveedores y precios de compra» (29/04/26) → v01.01 «Gestión de Proveedores y Precios de Compra» (03/05/26) → v01.02 «Gestión de Proveedores».

**Descripción:** El sistema debe permitir:
- Crear el registro de un nuevo proveedor con sus datos (nombre, RUC, dirección, rubro, contacto).
- Visualizar la lista de proveedores registrados y el detalle de cada uno.
- Actualizar los datos de un proveedor existente (dirección, rubro, contacto, precios).
- Eliminar un proveedor cuando ya no opere o cambie de rubro.
- Registrar el precio de costo de cada producto por proveedor.
- Calcular y registrar el precio de venta en base al precio de costo.

**Comentario:** El control de precio de costo vs. precio de venta es fundamental para gestionar los márgenes de utilidad del negocio.

**Contexto (v01.00):** El negocio registra el proveedor del que se adquieren tanto las motos como los repuestos; junto al proveedor se almacena el precio de costo de cada producto, lo que permite calcular el precio de venta y la ganancia. El sistema debería permitir actualizar precios de costo cuando cambien las condiciones del proveedor y reflejar automáticamente el impacto en el margen.

## EDU-0007 — Gestión de Personal

- **Versión / fecha:** 01.02 · 06/05/26 · **Estado:** Pendiente · **Importancia:** Vital
- **Actor:** ACT-0001 · **Fuente:** ENT-0001 · **Experto:** Ninguno
- **Ilaciones:** ILA-DDDD (sin asignar en el documento)
- **Historial de nombres:** v01.00 «Roles y funciones del personal del taller» (29/04/26) → v01.01 «Gestión de Personal y Roles» (03/05/26) → v01.02 «Gestión de Personal».

**Descripción:** El sistema debe permitir:
- Crear el registro de un nuevo empleado con sus datos (nombre, DNI, dirección, teléfono, cargo, sueldo).
- Visualizar la lista del personal registrado y el detalle de cada empleado.
- Actualizar los datos de un empleado existente (dirección, teléfono, cargo, sueldo).
- Eliminar el registro de un empleado cuando ya no forme parte del negocio.
- Registrar las órdenes de servicio atendidas por cada mecánico.

**Comentario:** Cada empleado tiene asignado un rol (gerente, vendedor, mecánico) como atributo de su perfil. El rol determina a qué módulos del sistema puede acceder, lo cual se gestiona en la EDU-0008 – Gestión de Permisos.

**Contexto (v01.00):** El negocio cuenta con el propietario (gerente general), una encargada de ventas y caja (conoce precios, genera comprobantes y entrega físicamente los repuestos al mecánico) y mecánicos (diagnóstico, mantenimiento, reparaciones, soldadura, recomiendan repuestos; también atienden al cliente y venden servicios adicionales). Los mecánicos deben poder ver órdenes de trabajo y repuestos asignados, pero no la información financiera (costos, ganancias, planilla).

## EDU-0008 — Gestión de Permisos

- **Versión / fecha:** 01.00 · 09/05/26 · **Estado:** Pendiente · **Importancia:** Vital
- **Actor:** ACT-0001 · **Fuente:** ENT-0001 · **Experto:** Ninguno
- **Ilaciones:** ILA-DDDD (sin asignar en el documento)

**Descripción:** El sistema debe permitir:
- Crear perfiles de permiso asociados a cada rol (gerente, vendedor, mecánico).
- Visualizar los permisos asignados a cada perfil de usuario.
- Actualizar los permisos de un perfil cuando cambien las responsabilidades del rol.
- Eliminar un perfil de permisos cuando el rol ya no exista en el negocio.
- Restringir el acceso a módulos financieros (costos, ganancias, planillas) exclusivamente al perfil gerente.

**Comentario:** Los mecánicos y vendedores solo deben acceder a las funciones necesarias para su trabajo. Cualquier cambio de cargo de un empleado debe reflejarse automáticamente en sus permisos de acceso.

## EDU-0009 — Gestión de Categorías de Productos y Servicios

- **Versión / fecha:** 02.00 · 09/05/26 · **Estado:** Pendiente · **Importancia:** Vital
- **Actor:** ACT-0001 · **Fuente:** ENT-0001 · **Experto:** Ninguno
- **Ilaciones:** ILA-DDDD (sin asignar en el documento)
- **Historial de nombres:** v01.00 «Gestión de la categorización clara en el sistema» (29/04/26, fuente FUE-0001) → v01.01/01.02 «Gestión de Categorías de Productos y Servicios». Las versiones 01.00–01.02 llevan el código EDU-0008; la 02.00 se renumeró a EDU-0009.

**Descripción:** El sistema debe permitir:
- Crear, editar, listar y eliminar categorías (motos, repuestos, accesorios, servicios de taller).
- Clasificar cada producto o servicio dentro de su categoría correspondiente.
- Buscar productos filtrando por categoría.

**Comentario:** La eliminación de una categoría solo debería permitirse si no tiene productos asociados. Para efectos del sistema, se distingue entre repuesto (pieza que reemplaza a un componente dañado o desgastado del vehículo, como filtros, pastillas de freno, pistones) y accesorio (elemento adicional que no forma parte esencial del funcionamiento del vehículo, como cascos, espejos decorativos, fundas de asiento). Esta distinción debe reflejarse como subcategorías dentro del sistema.

**Contexto (v01.00):** El propietario desea que los productos y servicios se organicen en categorías claramente diferenciadas para facilitar la búsqueda y la gestión; la falta de categorización dificulta identificar qué productos o servicios tienen mayor rotación o rentabilidad. La categorización impacta en reportes y estadísticas; se pide una jerarquía flexible que permita agregar subcategorías sin modificar la estructura principal.

## EDU-0010 — Gestión de Gastos Operativos

- **Versión / fecha:** 02.00 · 09/05/26 · **Estado:** Pendiente · **Importancia:** Vital
- **Actor:** ACT-0001 · **Fuente:** ENT-0001 · **Experto:** Ninguno
- **Ilaciones:** ILA-DDDD (sin asignar en el documento)
- **Historial de nombres:** el archivo contiene las versiones 01.00–01.02 con código EDU-0009: v01.00 «Registro y control de gastos operativos» (29/04/26) → v01.01/01.02 «Gestión de Gastos Operativos»; en v02.00 (09/05/26) el código pasa a EDU-0010 con el mismo contenido que v01.02.

**Descripción:** El sistema debe permitir:
- Crear el registro de un gasto operativo indicando: concepto, monto, fecha y categoría (alquiler, insumos, servicios básicos).
- Visualizar el historial de gastos registrados filtrando por categoría y por período.
- Actualizar un gasto registrado en caso de error en el monto o concepto.
- Eliminar un gasto registrado si fue ingresado por error.
- Registrar gastos sin requerir obligatoriamente un comprobante de pago.
- Restar automáticamente los gastos de los ingresos para calcular la utilidad del período.

**Comentario:** Los gastos menores como insumos de trabajo (waipes, brochas, lubricantes) frecuentemente no cuentan con factura. El sistema debe permitir registrarlos indicando solo concepto y monto.

**Contexto (v01.00):** El negocio necesita registrar sueldos del personal, planillas, alquiler del local, insumos del taller y otros gastos menores. Muchos gastos pequeños (como insumos de 3 soles) no tienen comprobante, por lo que el sistema debe permitir egresos sin factura obligatoria; los gastos se restan de los ingresos para obtener la utilidad real. El módulo de planillas también fue mencionado como necesario.

## EDU-0011 — Gestión de Sueldos

- **Versión / fecha:** 01.00 · 09/05/26 · **Estado:** Pendiente · **Importancia:** Vital
- **Actor:** ACT-0001 · **Fuente:** ENT-0001 · **Experto:** Ninguno
- **Ilaciones:** ILA-DDDD (sin asignar en el documento)

**Descripción:** El sistema debe permitir:
- Registrar el sueldo base asignado a cada empleado.
- Visualizar el historial de pagos realizados a cada empleado por período.
- Actualizar el sueldo de un empleado cuando se produzca un cambio en su remuneración.
- Eliminar el registro de sueldo de un empleado cuando este ya no forme parte del negocio.
- Registrar la fecha y el monto de cada pago efectuado.

**Comentario:** El registro de sueldos debe estar vinculado al personal registrado en EDU-0007. Solo el gerente debe tener acceso a este módulo.

## EDU-0012 — Gestión de Alertas de Stock Mínimo

- **Versión / fecha:** 02.00 · 09/05/26 · **Estado:** Pendiente · **Importancia:** Vital
- **Actor:** ACT-0001 · **Fuente:** ENT-0001 · **Experto:** Ninguno
- **Ilaciones:** ILA-DDDD (sin asignar en el documento)
- **Historial de código y nombre:** v01.00 «Sistema de alertas de stock mínimo» (29/04/26, código EDU-0010, fuente FUE-0001) → v01.01/01.02 «Gestión de Alertas de Stock Mínimo» (código EDU-0010) → v02.00 recodificada como EDU-0012.

**Descripción:** El sistema debe permitir:
- Configurar un umbral mínimo de stock por producto.
- Notificar automáticamente cuando un producto llegue al stock mínimo.
- Visualizar el estado del stock mediante un código de colores tipo semáforo (verde, ámbar, rojo).
- Eliminar automática o manualmente una alerta de stock mínimo una vez que se restablece el inventario por encima del umbral o se desactiva la alerta.

**Comentario:** El umbral debe ser configurable por producto. La eliminación de alertas debe incluir:
- Eliminación automática al reabastecer.
- Opción manual para el usuario (desactivar alerta).
- No eliminar el historial de alertas si se requiere auditoría.

**Contexto (v01.00):** El propietario requiere alertas automáticas cuando un repuesto o accesorio llegue a un nivel de stock mínimo predefinido, con semáforo: verde con stock suficiente, ámbar cerca del mínimo, rojo con stock crítico o agotado, para anticipar las compras a proveedores.

## EDU-0013 — Gestión de Productos

- **Versión / fecha:** 02.00 · 09/05/26 · **Estado:** Pendiente · **Importancia:** Vital
- **Actor:** ACT-0001 · **Fuente:** ENT-0001 · **Experto:** Ninguno
- **Ilaciones:** ILA-DDDD (el documento no las numera; según el manifiesto: ILA-0053, ILA-0054, ILA-0055)
- **Historial de nombres:** las versiones previas figuran con código EDU-0011: v01.00 «Identificación de productos con código de barras o QR» (29/04/26) → v01.01/01.02 «Gestión de Identificación de Productos por Código» (03/05/26) → v01.02 «Gestión de Productos» (06/05/26) → v02.00 renumerada a EDU-0013.

**Descripción:** El sistema debe gestionar productos del inventario permitiendo:
1. Atributos del producto:
   - Nombre, descripción, categoría, stock actual, stock mínimo.
   - Código de barras o QR.
2. Operaciones sobre productos:
   - Registrar entradas de productos al inventario.
   - Registrar salidas obligatorias (hacia mecánico o cliente).
   - Mostrar stock disponible en tiempo real.
   - Consultar historial de movimientos por producto.
   - Buscar productos por nombre, categoría o código de barras/QR.
3. Validaciones:
   - No se puede registrar una salida si el stock es insuficiente.
   - Todo retiro físico debe tener su registro digital correspondiente.

**Comentario:** El proceso actual genera pérdidas directas de inventario y malestar en los clientes debido a la falta de control en los movimientos de repuestos. Implementar un sistema de registro obligatorio que asegure que todo movimiento de repuesto (hacia un mecánico o hacia un cliente) sea registrado antes de la entrega física. Esto requiere adquirir lectores de código de barras y etiquetar el inventario existente. La disciplina en el proceso es tan relevante como el sistema mismo.

**Nota (v01.02, 03/05/26):** La eliminación permanente de productos no se incluye: los repuestos deben conservarse en el historial para la trazabilidad del mantenimiento de motos antiguas (referenciados en órdenes de servicio históricas).

## EDU-0014 — Gestión de Ingresos

- **Versión / fecha:** 02.00 · 09/05/26 · **Estado:** Pendiente · **Importancia:** Vital
- **Actor:** ACT-0001 · **Fuente:** ENT-0001 · **Experto:** Ninguno
- **Ilaciones:** ILA-DDDD (el documento no las numera; según el manifiesto: ILA-0056)
- **Historial de nombres:** las versiones previas figuran con código EDU-0013: v01.00 «Separación de ingresos por área de negocio» (29/04/26) → v01.01 «Gestión de Ingresos por Área de Negocio» (06/05/26) → v01.02 «Gestión de Ingresos» (06/05/26) → v02.00 renumerada a EDU-0014.

**Descripción:** El sistema debe permitir:
- Registrar los ingresos diferenciados por área: servicio de taller, venta de repuestos/accesorios y venta de motos.
- Consultar el total de ingresos por área en un período determinado (semanal o mensual).
- Desglosar los ingresos del área de servicio por mecánico.
- Eliminar un ingreso registrado por error (con registro de auditoría: usuario, fecha, motivo).

**Comentario:** Actualmente los ingresos se consolidan en una caja única, imposibilitando el análisis de rentabilidad por área. Se añade la capacidad de eliminar ingresos erróneos (duplicados, montos incorrectos, devoluciones) manteniendo la integridad referencial y la trazabilidad en los reportes.

**Contexto (v01.00):** El negocio maneja tres líneas de ingresos: servicio de taller, venta de repuestos y accesorios, y venta de motos y motocargueros. El propietario mencionó desglosar el área de servicio por mecánico para evaluar qué trabajador genera más ingresos.

## EDU-0015 — Gestión de Reportes Financieros

- **Versión / fecha:** 02.00 · 09/05/26 · **Estado:** Pendiente · **Importancia:** Vital
- **Actor:** ACT-0001 · **Fuente:** ENT-0001 · **Experto:** Ninguno
- **Ilaciones:** ILA-DDDD (sin numerar en el documento)
- **Historial:** el archivo arrastra las versiones de EDU-0014 (v01.00 «Generación de reportes de ganancias por período», 29/04/26 → v01.01–01.03 «Gestión de Reportes Financieros») y la v02.00 se recodifica como EDU-0015 con el mismo contenido que EDU-0014 v01.03.

**Descripción:** El sistema debe permitir:
- Generar reportes de ingresos, egresos y utilidades por período (semanal y mensual).
- Desglosar los reportes por área de negocio.
- Exportar o imprimir los reportes generados.
- Actualizar un reporte ya generado cuando se modifiquen los datos financieros originales (ingresos o egresos).
- Eliminar un reporte generado por error (con confirmación previa y registro de auditoría).
- Mostrar un gráfico comparativo de ingresos entre las áreas de negocio.
- Mostrar el rendimiento por mecánico dentro del área de servicio.

**Comentario:** En la actualidad, el propietario debe calcular los reportes financieros de forma manual, lo que representa una pérdida excesiva de tiempo. Por ello, se incorpora la capacidad de actualizar dinámicamente los reportes cuando se modifiquen los ingresos o egresos, así como la opción de eliminar reportes incorrectos o repetidos.

**Contexto (v01.00):** Calcular cuánto ganó el negocio en un período (semana o mes) es manual y lento. El sistema debe generar automáticamente reportes de ingresos, egresos y utilidades por período desglosados por las tres áreas de negocio, para decidir ajustes de precios o evaluar la rentabilidad de cada área. La automatización de reportes financieros es uno de los principales motivadores del nuevo sistema.

## EDU-0016 — Gestión de Estadísticas de Ventas

- **Versión / fecha:** 02.00 · 09/05/26 · **Estado:** Pendiente · **Importancia:** Vital
- **Actor:** ACT-0001 · **Fuente:** ENT-0001 · **Experto:** Ninguno
- **Ilaciones:** ILA-DDDD (sin asignar en el documento; según el manifiesto: ILA-0064, ILA-0065)
- **Historial de nombres:** v01.00 «Gráficos de productos más vendidos por período» (29/04/26, código EDU-0015) → v01.01 «Gestión de Estadísticas de Ventas» (03/05/26, código EDU-0015) → v02.00 renumerada como EDU-0016.

**Descripción:** El sistema debe permitir:
- Mostrar los productos más vendidos por período (semanal o mensual).
- Mostrar los modelos de motos con mayor salida.
- Filtrar las estadísticas por categoría y por período de tiempo.

**Comentario:** Esta información permitirá al propietario optimizar su inventario y priorizar la compra de los productos de mayor rotación.

**Contexto (v01.00):** El propietario desea visualizar gráficamente qué productos (repuestos, accesorios) y qué modelos de motos se venden con mayor frecuencia cada mes, para optimizar el inventario y reducir el riesgo de quedarse sin stock. Interés en saber qué repuestos de importación china tienen mayor salida; los gráficos deben ser interactivos y filtrar por período y categoría de producto.

## EDU-0017 — Gestión de Control de Acceso

- **Versión / fecha:** 02.00 · 09/05/26 · **Estado:** Pendiente · **Importancia:** Vital
- **Actor:** ACT-0001 · **Fuente:** ENT-0001 · **Experto:** Ninguno
- **Ilaciones:** ILA-DDDD (sin asignar en el documento; según el manifiesto: ILA-0066 a ILA-0070)
- **Historial de nombres:** v01.00 «Control de acceso y perfiles de usuario» (29/04/26, código EDU-0018) → v01.01/01.02 «Gestión de Control de Acceso» (03/05/26 y 06/05/26, código EDU-0018) → v02.00 renumerada como EDU-0017.

**Descripción:** El sistema debe permitir:
- Ingresar al sistema mediante usuario y contraseña.
- Registrar cuentas de usuario.
- Consultar cuentas registradas.
- Actualizar contraseñas y perfiles de usuario.
- Desactivar cuentas de usuario.
- Restringir el acceso al módulo financiero exclusivamente al perfil gerente.

**Comentario:** Se definen al menos dos perfiles: Administrador (gerente) y Operario (mecánico/vendedor). El sistema debe permitir actualizar permisos y desactivar accesos de usuarios sin eliminar el historial asociado.

**Contexto (v01.00–01.02):** El acceso a información financiera (costos, ganancias, planillas, márgenes) se restringe al nivel gerencial; mecánicos y empleados solo acceden a registro de servicios, órdenes asignadas y consulta de repuestos. El mecánico podría acceder a atención al cliente, pero no a precios de costo ni reportes financieros. La v01.02 (06/05/26) incluía además «Controlar el acceso activo de usuarios (monitorear sesiones o accesos en curso)», retirado en la v02.00.

## EDU-0018 — Gestión de Datos Fiscales y Representación Legal

- **Versión / fecha:** 02.01 · 10/05/26 · **Estado:** Pendiente · **Importancia:** Vital
- **Actor:** ACT-0001 · **Fuente:** FUE-0001, FUE-0003 · **Experto:** Ninguno
- **Ilaciones:** ILA-DDDD (sin asignar en el documento; según manifiesto: ILA-0071 a ILA-0074)
- **Historial de nombres:** v01.00 (como EDU-0020) «Gestión de datos fiscales y representación legal de la empresa» (29/04/26) → v01.01 (EDU-0020) «Gestión de Datos Fiscales y Representación Legal» (03/05/26) → v02.00/02.01 renumerada a EDU-0018 con el mismo nombre.

**Descripción:** El sistema debe permitir:
- Registrar los datos fiscales de la empresa (razón social, RUC, dirección) y los datos del representante legal (nombre completo, DNI, cargo).
- Visualizar los datos fiscales y del representante legal registrados.
- Actualizar los datos fiscales o del representante legal cuando se produzca algún cambio.
- Eliminar los datos fiscales de la empresa cuando cese sus actividades o cambie de razón social.
- Eliminar los datos del representante legal cuando este ya no ejerza el cargo.
- Usar estos datos automáticamente al emitir comprobantes, contratos y documentos formales.

**Comentario:** Actualmente el taller usa una nota manuscrita para tener a mano el RUC y DNI del titular. Integrar estos datos evitará errores al emitir facturas.

**Contexto (v01.00):** Los datos deben corresponder al certificado de vigencia emitido por SUNARP (cargo de Titular-Gerente) y reflejar los poderes y facultades del representante para acreditar su capacidad legal de firma sin recurrir a documentos externos.

## EDU-0019 — Gestión de Conformidad de Servicio Internos

- **Versión / fecha:** 02.01 · 10/05/26 · **Estado:** Pendiente · **Importancia:** Vital
- **Actor:** ACT-0001 · **Fuente:** FUE-0002 · **Experto:** Ninguno
- **Ilaciones:** ILA-DDDD (sin asignar en el documento; según manifiesto: ILA-0075 a ILA-0077)
- **Historial de nombres:** v01.00 (como EDU-0021) «Emisión del documento de conformidad de servicio» (29/04/26) → v01.01/01.02 (EDU-0021) «Gestión de Conformidad de Servicio» (03/05/26) → v01.02 (06/05/26) «Gestión de Conformidad de Servicio Internos» → v02.00/02.01 renumerada a EDU-0019.

**Descripción:** El sistema debe permitir gestionar las conformidades de servicio mediante operaciones de registro, consulta, actualización y eliminación. Asimismo, debe:
- Generar un documento de "Conformidad de Servicio" al finalizar una reparación o mantenimiento.
- Incluir en el documento los datos del cliente, características del vehículo (placa, modelo, color, kilometraje), trabajos realizados, insumos empleados y precio total.
- Registrar la firma del cliente como constancia de recepción conforme del trabajo.
- Vincular el documento directamente a la orden de servicio y proforma correspondiente.
- Visualizar el historial de conformidades de servicio generadas, filtrando por fecha o por orden de servicio.
- Actualizar una conformidad de servicio en caso de error en los datos registrados.
- Eliminar una conformidad de servicio cuando haya sido generada por error.

**Comentario:** El formato en papel ya incluye firma del cliente y número de orden. La versión digital debe conservar esa estructura sin duplicar la captura de datos.

**Nota (v01.02, 03/05/26):** Es un documento interno del taller y no implica integración con SUNAT; fue incorporada como observación adicional en la evaluación del proyecto.

## EDU-0020 — Gestión de Clientes

- **Versión / fecha:** 01.00 · 10/05/26 · **Estado:** Pendiente · **Importancia:** Vital
- **Actor:** ACT-0001 · **Fuente:** ENT-0001 · **Experto:** Ninguno
- **Ilaciones:** ILA-DDDD (sin completar en el documento)

**Descripción:** El sistema debe permitir:
- Registrar los datos de los clientes (nombre, teléfono, dirección y documento de identidad).
- Consultar la información de los clientes registrados.
- Actualizar los datos de los clientes.
- Eliminar registros de clientes.
- Asociar clientes a órdenes de servicio, ventas de motos y proformas.

**Comentario:** La gestión de clientes permitirá centralizar la información necesaria para el seguimiento de servicios, ventas y generación de documentos relacionados con el negocio.

## EDU-0021 — Gestión de Proformas

- **Versión / fecha:** 01.01 · 10/05/26 · **Estado:** Pendiente · **Importancia:** Vital
- **Actor:** ACT-0001 · **Fuente:** ENT-0001 · **Experto:** Ninguno
- **Ilaciones:** ILA-DDDD (sin completar en el documento; en la práctica ILA-0083 a ILA-0086)

**Descripción:** El sistema debe permitir:
- Generar proformas o presupuestos para servicios de mantenimiento y reparación.
- Registrar los repuestos, servicios y costos incluidos en la proforma.
- Asociar la proforma a un cliente y una orden de servicio.
- Consultar las proformas registradas.
- Actualizar la información de las proformas.
- Eliminar proformas registradas.
- Registrar el estado de la proforma (pendiente, aprobada o rechazada).

**Comentario:** La proforma es el paso previo a la emisión del comprobante de pago (boleta o factura). Una vez aprobada por el cliente, se procede a emitir el comprobante directamente en la plataforma de SUNAT. Esta educción se desprende de EDU-0001 conforme a lo indicado en su versión 01.02.

**Comentario (v01.00):** La gestión de proformas permitirá formalizar los presupuestos entregados a los clientes antes de la ejecución del servicio técnico.
