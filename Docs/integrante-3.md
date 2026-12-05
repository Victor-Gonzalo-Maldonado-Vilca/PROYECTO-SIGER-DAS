# Integrante 3 — Plan de implementación

MOD-08 Comprobantes (con EDU-0018) · MOD-02 Órdenes · MOD-04 Ventas · MOD-03 Inventario. Rama `integrante-3`. Actualizado: 2026-12-01. Entrega: **2026-12-10**. El estado por ILA manda en [requisitos/estado.md](requisitos/estado.md).

## Avance (2026-12-01)

- **Fase 0 hecha en código:** scripts `040` y `041`, venta de repuestos (`POST /inventario/ventas-repuesto`, sin pantalla), `VENTA_REPUESTO` en `bloquear()` y `marcarComprobanteEmitido()`, ILA-0071 a ILA-0074 y pantalla «Datos fiscales».
- **Fase 1 hecha en código:** script `042`, ILA-0016 (backend), ILA-0019, ILA-0020, ILA-0021, ILA-0022 y la pantalla «Comprobantes» con pestañas. MSG-59 a MSG-73 y MSG-55 salen literales de la ilación.
- **Verificado:** `040` a `042` aplicados y pruebas de integración en verde (`mod08.integracion.test.ts` y las 18 anteriores).
- **Fase 2 hecha en código (2026-12-01):** ILA-0013 (`GET /ventas-moto/consulta`, filtros, LBL-06, MSG-49/50, modal de detalle), ILA-0015 (`EliminarVentaMoto`, solo Gerente, MSG-51/53, LBL-04) y el botón de ILA-0016 como pestaña «Generar comprobante» en «Venta de motos». Probado con unitarias y con la BD (`ventasEliminar.integracion.test.ts`).
- **Fase 3 hecha en código (2026-12-01):** script `043` (`tab_alerta_stock`, una activa por producto), regla única `decidirAlerta` en `dominio/inventario/AlertasStock.ts` y `evaluarAlertaStock`, que llaman la salida, la entrada, los repuestos de orden y la venta de repuestos. ILA-0049 a ILA-0052 con la pestaña «Alertas de stock». Probado con unitarias y con la BD (alerta única bajo concurrencia y resolución).
- **Decisión de la fase 3:** al guardar un umbral se evalúa la alerta de inmediato (la ilación solo recalcula el semáforo), para que TBL-36 no contradiga al semáforo.
- **Fase 4 hecha en código (2026-12-01):** script `044` (`tab_cs.observaciones` y `version`); ILA-0002 (detalle de solo lectura con firma y MSG-39), ILA-0003 (placa editable, bloqueada con firma), ILA-0004 (`EliminarOrdenServicio`, MSG-31 a MSG-34 y motivo en la auditoría), ILA-0076 (filtros, LBL-06, MSG-06 y detalle), ILA-0077 y ILA-0078 (`GestionarConformidad`, MSG-07 y MSG-08). Probado con unitarias; las pruebas con BD de la fase 4 quedan para el cierre.
- **Decisiones de la fase 4:** MSG-07 y MSG-08 llevan el motivo, como MSG-05; la conformidad no se elimina si la orden tiene comprobante vinculado o está `ENTREGADO`; «movimientos» de ILA-0004 son repuestos, proforma (en cualquier estado) y comprobante; el listado de conformidades devuelve `{ total, filas }`.
- **Pantalla de venta de repuestos (2026-12-05):** la entregó el Integrante 1 como pestaña de «Inventario».
- Decisión tomada: si SUNAT no responde al enviar un comprobante «Listo», queda numerado y el job lo reintenta (la ilación dice que sigue «Listo»; no se puede devolver el número sin crear huecos).

## Punto de partida

- La rama `integrante-3` no tenía commits propios; se puso al día con `main` (PR #11 incluido).
- 21 ILA por terminar (peso 46): 8 de MOD-08, 6 de MOD-02, 3 de MOD-04 y 4 de MOD-03.
- Scripts propios: rango `040`–`059` (hoy no hay ninguno usado).
- El Integrante 1 espera de nosotros una tabla de ventas de productos para ILA-0064 ([I1-pendiente-I3.md](I1-pendiente-I3.md)).

### Lo que ya existe y se reutiliza

| Pieza | Dónde | Uso en este plan |
|---|---|---|
| Boleta con outbox, correlativo sin huecos y job de reintentos | `aplicacion/comprobantes/`, `integraciones/sunat/`, script `005` | Base de factura, comprobante general y envío directo |
| `TransaccionFacturable` (venta de moto y orden) | `dominio/comprobantes/TransaccionFacturable.ts`, `acceso_datos/repositorios/comprobantes.ts` | Agregar `VENTA_REPUESTO` y la regla de factura |
| `tab_e` (datos fiscales del emisor, una fila demo) | script `005` | Ampliar para EDU-0018 |
| `tab_umbral_stock` y semáforo (holgura 1.5) | script `009`, `dominio/inventario/Inventario.ts` | ILA-0049 a ILA-0052 |
| `tab_cs` (conformidad) y `tab_trazabilidad` | script `003` | ILA-0076 a ILA-0078 |
| Estados de venta `SIN_CLIENTE → CON_CLIENTE → COMPROBANTE_EMITIDO` | script `001` | ILA-0015, ILA-0016 y ILA-0020 |

### Hallazgos que condicionan el diseño

1. **No existe la venta de repuestos.** `VENTA_REPUESTO` está en el `CHECK` de `tab_comprobante_oficial`, pero `bloquear()` devuelve `null`. La piden ILA-0018 a ILA-0020 y la ILA-0064 del Integrante 1.
2. **No hay estado «Borrador» ni «Listo para emisión».** Hoy el comprobante nace `GENERADO`, ya con número correlativo, y se envía al instante. ILA-0021 solo elimina comprobantes **sin número de serie oficial**; si se borra uno numerado queda un hueco en la serie.
3. **`tab_e` es referenciada por `tab_comprobante_oficial.emisor_id`.** No se puede borrar físicamente (ILA-0074) si hay comprobantes.
4. **Mensajes no literales.** La boleta responde «Boleta emitida y registrada exitosamente ante la SUNAT» y la pantalla abrevia MSG-59/60; AGENTS.md exige copiarlos tal cual.

## Decisiones propuestas (confirmar con el equipo antes de la fase 1)

| # | Decisión | Propuesta | Motivo |
|---|---|---|---|
| D1 | Ciclo del comprobante | `BORRADOR` (sin serie ni número) → `LISTO` → `GENERADO` (numerado, en outbox) → `EMITIDO` / `RECHAZADO` | ILA-0021 elimina solo sin número; ILA-0022 envía los «Listo para emisión». El número se toma al confirmar el envío, así borrar no deja huecos. |
| D2 | Boleta, factura y comprobante general (ILA-0018 a 0020) | Siguen emitiendo de una vez: crean el comprobante, lo numeran y lo envían en el mismo flujo | Es lo que piden sus ilaciones (BTN-31 envía a SUNAT). |
| D3 | Comprobante de venta de moto (ILA-0016) | Crea el comprobante en `LISTO` sin enviar; ILA-0022 lo envía | ILA-0016 no menciona SUNAT y MSG-55 dice «registrado en el sistema». |
| D4 | Venta de repuestos | Tabla mínima `tab_venta_repuesto` + `tab_detalle_venta_repuesto`; se registra desde Inventario como salida a cliente con precio, en la misma transacción que el kardex | No hay ILA propia; es soporte para MOD-08 e ILA-0064. |
| D5 | Borrar datos fiscales (ILA-0074) | Baja lógica (`activo = false`) de `tab_e` y `tab_rl`; sin emisor activo no se emite nada | La ilación admite «remover o cambiar el estado»; la FK lo exige. |
| D6 | Envío a SUNAT (ILA-0022) | Sigue simulado (`ServicioTributarioSimulado`) | Acordado en ACUERDOS.md. |
| D7 | Factura con IGV | El precio incluye IGV, igual que la boleta (`calcularTotales`) | Mantiene un solo criterio; LBL-12 muestra subtotal + IGV. |

## Scripts de base de datos (rango `040`–`059`)

| Script | Contenido | Fase |
|---|---|---|
| `040_venta_repuesto.sql` | `tab_venta_repuesto` (nro, cliente, fecha, total, estado `CONFIRMADA`/`COMPROBANTE_EMITIDO`) y su detalle con `producto_id`, cantidad y precio | 0 |
| `041_datos_fiscales.sql` | `tab_rl` (representante: nombres, DNI 8 dígitos, cargo), `tab_e.activo`, `version` y unicidad del emisor activo | 0 |
| `042_comprobante_borrador.sql` | Estados `BORRADOR` y `LISTO`; `serie` y `numero` opcionales solo en esos estados (`CHECK`) | 1 |
| `043_alerta_stock.sql` | `tab_alerta_stock` (producto, stock, umbral, fechas, estado `ACTIVA`/`RESUELTA`/`DESACTIVADA`) y una sola activa por producto (índice parcial) | 3 |
| `044_conformidad_edicion.sql` | `tab_cs.observaciones`, `version` | 4 |
| `045_datos_demo_integrante3.sql` | Opcional: clientes RUC, ventas de repuestos y borradores para probar | 0–1 |

## Fases

Cada fase termina con PR a `main` (ACUERDOS: un PR por grupo pequeño). Antes de cada PR: `pnpm test` y `pnpm typecheck` en `backend/`, `pnpm build` en `frontend/`.

### Fase 0 — Desbloquear dependencias (2026-12-01 y 02)

Prioridad máxima: el Integrante 1 espera.

1. **Venta de repuestos (D4):** dominio `dominio/ventas/VentaRepuesto.ts`, repositorio, registro en `UnidadDeTrabajoTypeORM`, script `040`. Integrar a `main` **aunque falte la pantalla** y avisar en ACUERDOS.md.
2. `RepositorioTransaccionesFacturables.bloquear()` y `marcarComprobanteEmitido()` soportan `VENTA_REPUESTO`.
3. **EDU-0018, ILA-0071 a ILA-0074** (solo Gerente, módulo `MOD-08` + rol): un caso de uso por operación, pantalla «Datos fiscales» (INT-071/072). MSG-01 a MSG-04, RUC 11 y DNI 8 dígitos, bloqueo optimista en la edición, baja lógica (D5). `emisor()` falla con un error claro si no hay emisor activo.

### Fase 1 — MOD-08 Comprobantes (2026-12-03 a 05)

| ILA | Caso de uso | Puntos clave |
|---|---|---|
| — | Corregir textos de ILA-0018 | MSG-59, MSG-60 y MSG-62 literales; agregar la venta de repuestos a TBL-19 |
| 0019 | `EmitirFactura` | Reutiliza el flujo de la boleta; regla `motivoNoEmitibleComoFactura` (RUC registrado); serie `F001`; TBL-20 con razón social y RUC; MSG-61 a MSG-64 |
| 0020 | `GenerarComprobante` | Tipo automático por personería (DNI → boleta, RUC → factura); solo transacciones «aceptadas» (orden con proforma `APROBADA`, venta de moto `CON_CLIENTE`, venta de repuesto `CONFIRMADA`); MSG-65, MSG-66 |
| 0016 | `GenerarComprobanteVentaMoto` (MOD-04) | Crea el comprobante en `LISTO` (D3); MSG-54, MSG-55; BTN-22 habilitado |
| 0022 | `EnviarComprobanteSunat` | Lista `LISTO`; al confirmar toma número, crea el pendiente y llama al procesador existente; MSG-71 a MSG-73 con la serie asignada |
| 0021 | `EliminarComprobantePendiente` | Solo `BORRADOR`/`LISTO` y sin número (si no, MSG-69); `DELETE` + restauración del estado origen + auditoría en la misma transacción; MSG-67, MSG-68, MSG-70 |

Pantalla: «Comprobantes» pasa a pestañas (Boleta · Factura · Generar · Envío SUNAT · Pendientes), una por INT.

### Fase 2 — MOD-04 Ventas (2026-12-05 y 06)

| ILA | Trabajo |
|---|---|
| 0013 | Filtros INP-36/37/38/01, LBL-06 con el total, BTN-16, modal de detalle MOD-02, MSG-49 y MSG-50 literales |
| 0015 | `EliminarVentaMoto`: verifica comprobante vigente (MSG-51), `DELETE` de venta y moto en una transacción, LBL-04 y MSG-53 |
| 0016 | Pantalla de la fase 1 desde «Venta de motos» (lista de ventas sin comprobante) |

### Fase 3 — MOD-03 Inventario (2026-12-06 y 07)

| ILA | Trabajo |
|---|---|
| 0049 | `ConfigurarUmbral` para productos existentes: SEL-27, INP-74, `INSERT ... ON CONFLICT`; MSG-133 a MSG-135 |
| 0050 | Al descontar stock (salida, repuestos de orden, venta de repuestos) se evalúa el umbral **en la misma transacción** y se inserta una alerta `ACTIVA` si no hay otra; MOD-22 con MSG-136 |
| 0052 | Al registrar una entrada que supera el umbral, la alerta pasa a `RESUELTA` con fecha; MSG-174 |
| 0051 | «Sin configurar» cuando no hay umbral, SEL-28 por color, BTN-16, MSG-137 |

Regla única de evaluación en `dominio/inventario/` para que las salidas de MOD-02 y MOD-04 la apliquen igual. Respetar el aviso de PR #9: el kardex no se ordena por `fecha`.

### Fase 4 — MOD-02 Órdenes (2026-12-07 a 09)

| ILA | Trabajo |
|---|---|
| 0002 | Contrastar con la ficha: búsqueda INP-07, detalle completo, TBL-03 historial, MSG-39 |
| 0003 | Editar datos de la orden (no solo avance): MSG-23 a MSG-29, sin cambiar placa si hay firmas, nada si está `ENTREGADO` |
| 0004 | `EliminarOrdenServicio`: solo `RECEPCIONADO` (MSG-33), sin firmas ni repuestos/proforma (MSG-34), motivo SEL-03 obligatorio (MSG-32), auditoría con motivo |
| 0076 | Filtros INP-18/19/20, validación del rango, LBL-06 total, MSG-06 |
| 0077 | `ActualizarConformidad`: solo observaciones (y kilometraje), firma y montos inmutables, `version`; MSG-07 |
| 0078 | `EliminarConformidad`: bloquear si la orden ya tiene comprobante vinculado; revertir la orden a `POR_ENTREGAR` con `tab_trazabilidad`; MSG-08 |

### Cierre (2026-12-09 y 10)

- Pruebas de integración de los repositorios nuevos (`*.integracion.test.ts`).
- Actualizar [avance.md](avance.md), [requisitos/estado.md](requisitos/estado.md), este documento y «Avisos al equipo» con los scripts `040`–`045`.

## Pruebas por caso de uso

Siguiendo [AGENTS.md](../AGENTS.md): escribir la prueba y verla fallar antes de implementar.

- `*.test.ts` con la unidad de trabajo falsa: camino feliz, cada `MSG-*` y que un error no deje cambios (por ejemplo, SUNAT caída en la factura no cambia la transacción origen).
- `*.integracion.test.ts` para: correlativo de factura sin huecos, eliminación de borrador con restauración del estado, alerta única por producto bajo concurrencia, borrado de venta con su moto.

## Orden por dependencias

```mermaid
graph LR
  VR[040 Venta de repuestos] --> I1[ILA-0064 del Integrante 1]
  VR --> F1[Fase 1 MOD-08]
  DF[041 Datos fiscales ILA-0071..74] --> F1
  CB[042 Borrador y Listo] --> F1
  F1 --> V16[ILA-0016 venta de moto]
  F1 --> V15[ILA-0015 eliminar venta]
  VR --> AL[043 Alertas de stock]
  AL --> F3[Fase 3 MOD-03]
  F1 --> C78[ILA-0078 eliminar conformidad]
```

## Riesgos

| Riesgo | Mitigación |
|---|---|
| Nueve días para 21 ILA | Fases 0 y 1 primero (bloquean a otros y pesan más); MOD-02 al final, con partes ya avanzadas |
| Cambiar el ciclo del comprobante rompe la boleta y la vinculación (ILA-0007) | Correr `comprobantes`, `vinculacion` y `repuestosOrden` de integración antes de cada PR |
| Choques en archivos compartidos (`rutas.ts`, `main.ts`, `App.tsx`, `esquemas.ts`) | Agregar bloques al final, sin reordenar, e integrar a diario |
| La ESP y la ILA difieren en textos de mensajes | Usar el de la ilación y anotar la diferencia en `estado.md`, como hizo el Integrante 1 |
