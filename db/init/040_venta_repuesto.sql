-- =====================================================================
-- SIGER - Venta de repuestos (soporte de MOD-08 y de ILA-0064 del Integrante 1)
-- Se registra desde Inventario como salida a un cliente con precio (D4).
--
-- Si la BD ya existía, aplicar con:
--   Get-Content db/init/040_venta_repuesto.sql | docker exec -i siger-db psql -U siger -d db_siger
-- =====================================================================

BEGIN;

CREATE SEQUENCE IF NOT EXISTS seq_venta_repuesto;

CREATE TABLE IF NOT EXISTS tab_venta_repuesto (
    id          SERIAL        PRIMARY KEY,
    nro_venta   VARCHAR(20)   NOT NULL UNIQUE
                DEFAULT ('VR-' || TO_CHAR(NOW(), 'YYYY') || '-' || LPAD(NEXTVAL('seq_venta_repuesto')::TEXT, 4, '0')),
    fecha       TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    total       NUMERIC(12,2) NOT NULL CHECK (total > 0),
    estado      VARCHAR(20)   NOT NULL DEFAULT 'CONFIRMADA' CHECK (estado IN ('CONFIRMADA', 'COMPROBANTE_EMITIDO')),
    cliente_id  INT           NOT NULL REFERENCES tab_cliente(id),
    usuario_id  INT           NOT NULL REFERENCES tab_usuario(id),
    version     INT           NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS ix_venta_repuesto_fecha ON tab_venta_repuesto (fecha);

-- Detalle: una fila por producto vendido; la descripción y el precio quedan como fotografía.
CREATE TABLE IF NOT EXISTS tab_detalle_venta_repuesto (
    id           SERIAL        PRIMARY KEY,
    venta_id     INT           NOT NULL REFERENCES tab_venta_repuesto(id) ON DELETE CASCADE,
    producto_id  INT           NOT NULL REFERENCES tab_producto(id),
    descripcion  VARCHAR(120)  NOT NULL,
    cantidad     INT           NOT NULL CHECK (cantidad > 0),
    precio_unit  NUMERIC(12,2) NOT NULL CHECK (precio_unit >= 0),
    subtotal     NUMERIC(12,2) NOT NULL CHECK (subtotal >= 0)
);
CREATE INDEX IF NOT EXISTS ix_detalle_venta_repuesto_venta ON tab_detalle_venta_repuesto (venta_id);
CREATE INDEX IF NOT EXISTS ix_detalle_venta_repuesto_producto ON tab_detalle_venta_repuesto (producto_id);

COMMIT;
