-- =====================================================================
-- SIGER - Datos de demostración de ILA-0007 (solo desarrollo).
-- La orden de la moto 1234-AB de 004_datos_demo_taller.sql (proforma aprobada
-- con servicio de mano de obra) recibe repuestos en tab_DOR, con su
-- descuento de stock y su salida en el kardex, como si se hubieran imputado
-- con ILA-0005. Así cumple RN-TAL-16 (al menos un servicio y un repuesto).
--
-- Para probar: (si la orden sigue En Proceso, registrar su conformidad para que
-- pase a Finalizado) -> Comprobantes: emitir la boleta de esa orden -> Vincular
-- comprobante -> la orden pasa a Entregado.
--
-- Si la BD ya existía, aplicar con:
--   Get-Content db/init/013_datos_demo_vinculacion.sql | docker exec -i siger-db psql -U siger -d db_siger
-- =====================================================================

BEGIN;

WITH orden AS (
    SELECT os.id, os.nro_orden FROM tab_os os
      JOIN tab_moto m ON m.id = os.moto_id
     WHERE m.placa = '1234-AB' AND os.estado IN ('EN_PROCESO', 'FINALIZADO')
       AND NOT EXISTS (SELECT 1 FROM tab_dor d WHERE d.orden_id = os.id)
     LIMIT 1
),
gerente AS (SELECT id FROM tab_usuario WHERE usuario = 'gerente'),
pedido(codigo_barras, cantidad) AS (
    VALUES ('7750001000035', 1),   -- Bujía NGK CR8E
           ('7750001000042', 1)    -- Aceite Motul 5100 15W-50 1 L
),
productos AS (
    UPDATE tab_producto p
       SET stock_actual = p.stock_actual - pe.cantidad
      FROM pedido pe, orden
     WHERE p.codigo_barras = pe.codigo_barras
       AND p.stock_actual >= pe.cantidad
    RETURNING p.id, p.precio_venta, p.stock_actual, pe.cantidad
),
detalle AS (
    INSERT INTO tab_dor (orden_id, producto_id, cantidad, precio_unitario, usuario_id)
    SELECT orden.id, pr.id, pr.cantidad, pr.precio_venta, gerente.id
      FROM productos pr, orden, gerente
)
INSERT INTO tab_movimiento_producto (producto_id, tipo, cantidad, stock_resultante, orden_id, observacion, usuario_id)
SELECT pr.id, 'SALIDA', pr.cantidad, pr.stock_actual, orden.id,
       'Repuesto imputado a la orden ' || orden.nro_orden || ' (datos de demostración)', gerente.id
  FROM productos pr, orden, gerente;

COMMIT;
