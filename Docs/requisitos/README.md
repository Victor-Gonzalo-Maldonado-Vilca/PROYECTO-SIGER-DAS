# Requisitos de SIGER (snapshot del Drive)

Copia local, en Markdown, de la carpeta de Google Drive [«Elicitación de Requisitos (Educciones, Ilaciones y Especificaciones)»](https://drive.google.com/drive/folders/1tbf-xU_VtFs2t7nqCFtEDodxbUv6ber2). Existe para consultar los requisitos sin abrir el Drive ni usar el MCP.

- **Fecha de extracción:** 2026-11-29.
- **Alcance:** `Trazabilidad.docx`, 21 educciones (EDU-0001 a EDU-0021), 86 ilaciones (ILA-0001 a ILA-0086) y 86 especificaciones (ESP-0001 a ESP-0086).
- **Criterio:** de cada documento se transcribe solo la **última versión**. Se omiten portadas, autores de plantilla, firmas e historial de revisiones. Los mensajes (MSG-\*), reglas y códigos de controles (INT/BTN/INP/TBL/SEL/LBL) se copian literalmente. Las especificaciones se resumen en pasos que conservan cada validación con su mensaje; el pseudocódigo completo sigue en el Drive.
- **Fuente de verdad:** el Drive. Si un documento cambia allí, este snapshot queda desactualizado hasta que se refresque.

## Índice

| Archivo | Contenido |
|---|---|
| [estado.md](estado.md) | Qué está implementado y qué falta, por módulo, con tamaño estimado (S/M/L). Úsalo para repartir el trabajo. |
| [trazabilidad.md](trazabilidad.md) | Matriz EDU → ILA → ESP con CU, módulo, título y enlace a cada documento del Drive. |
| [educciones.md](educciones.md) | Las 21 educciones. |
| [ilaciones/](ilaciones/) | Ilaciones por módulo: [MOD-01](ilaciones/MOD-01.md) · [MOD-02](ilaciones/MOD-02.md) · [MOD-03](ilaciones/MOD-03.md) · [MOD-04](ilaciones/MOD-04.md) · [MOD-05](ilaciones/MOD-05.md) · [MOD-06](ilaciones/MOD-06.md) · [MOD-07](ilaciones/MOD-07.md) · [MOD-08](ilaciones/MOD-08.md) · [MOD-09](ilaciones/MOD-09.md) · [Transversal](ilaciones/TRANSVERSAL.md) |
| [especificaciones/](especificaciones/) | Especificaciones por módulo: [MOD-01](especificaciones/MOD-01.md) · [MOD-02](especificaciones/MOD-02.md) · [MOD-03](especificaciones/MOD-03.md) · [MOD-04](especificaciones/MOD-04.md) · [MOD-05](especificaciones/MOD-05.md) · [MOD-06](especificaciones/MOD-06.md) · [MOD-07](especificaciones/MOD-07.md) · [MOD-08](especificaciones/MOD-08.md) · [MOD-09](especificaciones/MOD-09.md) · [Transversal](especificaciones/TRANSVERSAL.md) |

### Educciones por módulo

El Drive no indica el módulo; se dedujo del nombre de cada educción y del catálogo `tab_modulo` (`db/init/002_datos_iniciales.sql`).

| Módulo | Educciones |
|---|---|
| MOD-01 Seguridad y Permisos | EDU-0008 Permisos, EDU-0017 Control de Acceso |
| MOD-02 Órdenes de Servicio | EDU-0001 Recepción y Entrega de Motos, EDU-0002 Órdenes de Servicio, EDU-0019 Conformidad de Servicio |
| MOD-03 Inventario y Repuestos | EDU-0009 Categorías, EDU-0012 Alertas de Stock Mínimo, EDU-0013 Productos |
| MOD-04 Ventas y Proformas | EDU-0004 Venta de Motos, EDU-0021 Proformas |
| MOD-05 Clientes | EDU-0020 Clientes |
| MOD-06 Proveedores | EDU-0006 Proveedores |
| MOD-07 Personal / RR.HH. | EDU-0007 Personal, EDU-0011 Sueldos |
| MOD-08 Comprobantes de Pago | EDU-0005 Comprobantes de Pago |
| MOD-09 Financiero y Reportes | EDU-0003 Tipos de Transacción, EDU-0010 Gastos Operativos, EDU-0014 Ingresos, EDU-0015 Reportes Financieros, EDU-0016 Estadísticas de Ventas |
| Transversal (sin módulo) | EDU-0018 Datos Fiscales y Representación Legal |

## Cómo refrescar

1. Revisa en el Drive qué documentos cambiaron (fecha de modificación o versión nueva en la tabla del documento).
2. Lee `Trazabilidad.docx` por si hay ilaciones nuevas.
3. Actualiza solo la sección `## <CÓDIGO> — título` afectada en el archivo del módulo, con la última versión, y su fila en `trazabilidad.md`.
4. Si cambia lo implementado, actualiza `estado.md` y la tabla de [avance.md](../avance.md).
5. Cambia la fecha de extracción de este archivo.

## No extraído

Ninguno. Los 193 documentos se leyeron. Excepción de enlace: en `Trazabilidad.docx` el enlace de ESP-0008 apunta al archivo de ESP-0007; ESP-0008 se ubicó por título ([ESP-0008](https://drive.google.com/file/d/1Xk8N0CDt1EdA1FGNVguLnbk39ubUJsGK/view)). No se transcribieron los artefactos de interfaz (INT-\*, imágenes) ni la matriz CCI-01.

## Inconsistencias encontradas en el Drive

Generales:
- Ningún documento cita códigos **CU-\***: la correspondencia ILA ↔ CU de `Docs/avance.md` no se puede confirmar con el Drive.
- Casi todas las educciones dicen «Código ilación: ILA-DDDD» y casi todas las ilaciones «Código especificación: ESP-DDDD». Los vínculos válidos salen solo de `Trazabilidad.docx`.
- Las ILA están en estado «Concluido» y las ESP en «Pendiente», con fechas posteriores (junio frente a julio de 2026).
- Varias educciones se renumeraron en la v02.00 y sus versiones antiguas llevan otro código: EDU-0009 (antes EDU-0008), EDU-0010 (antes EDU-0009), EDU-0012 (antes EDU-0010), EDU-0013 (antes EDU-0011), EDU-0014 (antes EDU-0013), EDU-0015 (contiene versiones de EDU-0014), EDU-0016 (antes EDU-0015), EDU-0017 (antes EDU-0018), EDU-0018 y EDU-0019 (antes EDU-0020 y EDU-0021). Por eso algunas ILA citan una EDU con el código antiguo (p. ej. ILA-0036 a ILA-0038 citan EDU-0009 y ILA-0043 cita EDU-0010).
- Códigos de controles reutilizados con significados distintos entre pantallas (BTN-01, BTN-02, SEL-04, SEL-05, INP-09, TBL-18, MSG-50…). Algunos modales se llaman MOD-01 a MOD-08 y chocan con los códigos de módulo.
- El número de pantalla del flujo no siempre coincide con el del artefacto (p. ej. INT-010 frente a INT-039..042; INT-0009..0014 frente a INT-064..070).

Por documento:
- ILA-0001 e ILA-0003 exigen Color y Modelo (MSG-26/27); ESP-0001 y ESP-0003 los dejan opcionales.
- ESP-0005 usa códigos de controles antiguos en el pseudocódigo. ILA-0005 e ILA-0007 tienen mensajes «MSG-xx» sin número.
- ESP-0007 declara Tab_comprobante como solo SELECT, pero guarda el vínculo en ella.
- ESP-0010 omite la trazabilidad (fecha, hora, usuario) que pide ILA-0010. ESP-0012 no registra el cliente aunque TBL-18 tiene esa columna. MSG-46/47 cambian de texto entre ILA-0012 e ILA-0014.
- ILA-0018 llama BTN-56 al botón de confirmar en el flujo y BTN-31 en el flujo alternativo y el comentario.
- ILA-0022 pertenece a EDU-0005 (comprobantes), no a Proveedores.
- ILA-0025 marca como solo lectura «INP-42 (Nombre) e INP-43 (RUC)», pero en el mismo documento INP-42 es Dirección e INP-43 es Contacto. ESP-0027 tiene un comentario copiado de la eliminación de órdenes.
- ESP-0040 a ESP-0045 ponen su propio código ESP en «Código ilación». ILA-0041 usa MSG-01..04 en el flujo y MSG-35/36/115/116 en el comentario. ILA-0047 escribe «MG-126..128» e ILA-0051 «MSH-137».
- ILA-0062 y ESP-0062 duplican a ILA-0061 y ESP-0061. ESP-0060 a ESP-0063 dejan sin resolver «Pendiente / Concluido» y «Vital / Opcional».
- ILA-0073 e ILA-0074 citan INT-0006 en la postcondición. ILA-0077 permite editar el kilometraje; ESP-0077 solo INP-94.
- ESP-0078 se titula «Actualización de una Conformidad de Servicio», pero describe la eliminación.
- ILA-0082 admite borrado físico o lógico; ESP-0082 fija el borrado lógico (estado «Inactivo»).
- ESP-0084 redirige a «INT-083_EDICION» e «INT-083_ELIMINACION» en vez de INT-085 e INT-086. ESP-0085 pasa la orden a «Por Entregar» al aprobar, algo que ILA-0085 no dice.

## Diferencias con la tabla de avance

En esta sección, «README» es la tabla que hoy vive en [avance.md](../avance.md).

- Las dudas del README sobre CU-TAL-03 (¿EDU-0001 o EDU-0002?) y CU-TAL-06 ↔ ILA-0006 no se resuelven con el Drive porque no tiene CU. CU-TAL-03 se parece a ILA-0003 (actualizar la orden, EDU-0001); en la matriz figura como parcial.
- MOD-05: el README habla de 5 CU (CU-CLI-01 a 05) para 4 ilaciones. El Drive confirma 4 ilaciones (ILA-0079 a ILA-0082: registrar, consultar, actualizar, eliminar). El historial del cliente no tiene ilación propia.
- Proformas: ILA-0083 exige una orden; el README siguió CU-VEN-01, que también permite una proforma con solo el cliente. ESP-0085 confirma que aprobar pasa la orden a «Por Entregar», como está implementado.
- La conformidad de servicio (EDU-0019) aparece en el README como MOD-02; el Drive la llama «post-servicio» y no indica módulo.
