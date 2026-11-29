-- =====================================================================
-- SIGER - ILA-0005 (EDU-0002, MOD-02): registrar repuestos en la orden de
-- servicio con descuento automático del stock de MOD-03.
--   CU-TAL-05 Imputar repuestos a la orden
--   CU-TAL-09 Validar disponibilidad y descontar stock atómico (RNF-0008)
--
-- Vista Lógica v01.01:
--   Tabla 9:  DetalleOrdenRepuesto registra «la cantidad y el precio de cada
--             repuesto imputado a la orden».
--   Tabla 21: DetalleOrdenRepuesto -> tab_DOR, tabla dependiente (composición):
--             lleva la FK de la orden y se elimina en cascada con ella.
--   Tabla 16: DetalleOrdenRepuesto «descuenta» Producto (0..* - 1).
--   Tabla 10: Producto mantiene «el precio de venta». La ficha FD-DCU-03 no
--             tiene campo de precio: se agrega aquí (ver README).
--
-- Si la BD ya existía, aplicar con:
--   Get-Content db/init/011_repuestos_orden.sql | docker exec -i siger-db psql -U siger -d db_siger
-- =====================================================================

BEGIN;

-- 1. Precio de venta del producto (Vista Lógica, Tabla 10).
ALTER TABLE tab_producto
    ADD COLUMN IF NOT EXISTS precio_venta NUMERIC(12,2) NOT NULL DEFAULT 0
        CONSTRAINT ck_producto_precio_no_negativo CHECK (precio_venta >= 0);

-- 2. DetalleOrdenRepuesto (tab_DOR). Un renglón por repuesto y orden: si se
--    imputa otra vez el mismo repuesto, se suma la cantidad al renglón.
--    precio_unitario es el precio de venta vigente al imputar (no cambia si
--    luego cambia el precio del producto).
CREATE TABLE IF NOT EXISTS tab_dor (
    id               SERIAL        PRIMARY KEY,
    orden_id         INT           NOT NULL REFERENCES tab_os(id) ON DELETE CASCADE,
    producto_id      INT           NOT NULL REFERENCES tab_producto(id),
    cantidad         INT           NOT NULL CHECK (cantidad > 0),
    precio_unitario  NUMERIC(12,2) NOT NULL CHECK (precio_unitario >= 0),
    subtotal         NUMERIC(14,2) GENERATED ALWAYS AS (cantidad * precio_unitario) STORED,
    fecha_registro   TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    usuario_id       INT           NOT NULL REFERENCES tab_usuario(id),
    CONSTRAINT uq_dor_orden_producto UNIQUE (orden_id, producto_id)
);
CREATE INDEX IF NOT EXISTS ix_dor_producto ON tab_dor (producto_id);

-- 3. CU-TAL-09 paso 5: la salida del kardex queda vinculada a la orden.
--    Antes toda SALIDA exigía destino Mecánico/Cliente (CU-INV-05); ahora una
--    salida puede tener ese destino o una orden de servicio.
ALTER TABLE tab_movimiento_producto
    ADD COLUMN IF NOT EXISTS orden_id INT REFERENCES tab_os(id);
CREATE INDEX IF NOT EXISTS ix_movimiento_orden ON tab_movimiento_producto (orden_id)
    WHERE orden_id IS NOT NULL;

ALTER TABLE tab_movimiento_producto DROP CONSTRAINT IF EXISTS ck_movimiento_destino;
ALTER TABLE tab_movimiento_producto ADD CONSTRAINT ck_movimiento_destino CHECK (
    -- toda salida tiene destino (Mecánico/Cliente) u orden de servicio
    (tipo <> 'SALIDA' OR orden_id IS NOT NULL OR (destino_tipo IS NOT NULL AND destino_id IS NOT NULL))
    -- las entradas no llevan destinatario
    AND (tipo = 'SALIDA' OR destino_tipo IS NULL)
);

-- 4. Precios de los productos de demostración (010_datos_demo_inventario.sql).
UPDATE tab_producto SET precio_venta = v.precio
  FROM (VALUES
        ('7750001000011',  45.00),
        ('7750001000028', 180.00),
        ('7750001000035',  18.50),
        ('7750001000042',  52.00),
        ('7750001000059', 320.00)
       ) AS v(codigo_barras, precio)
 WHERE tab_producto.codigo_barras = v.codigo_barras
   AND tab_producto.precio_venta = 0;

COMMIT;
