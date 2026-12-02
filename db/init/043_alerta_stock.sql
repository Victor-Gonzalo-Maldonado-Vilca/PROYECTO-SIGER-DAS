-- =====================================================================
-- SIGER - MOD-03 Alertas de stock mínimo (ILA-0050 y ILA-0052)
-- Una alerta ACTIVA por producto (índice parcial); las resueltas quedan como historial.
--
-- Si la BD ya existía, aplicar con:
--   Get-Content db/init/043_alerta_stock.sql | docker exec -i siger-db psql -U siger -d db_siger
-- =====================================================================

BEGIN;

CREATE TABLE IF NOT EXISTS tab_alerta_stock (
    id                SERIAL       PRIMARY KEY,
    producto_id       INT          NOT NULL REFERENCES tab_producto(id),
    stock             INT          NOT NULL CHECK (stock >= 0),
    umbral            INT          NOT NULL CHECK (umbral >= 0),
    fecha_generacion  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    fecha_resolucion  TIMESTAMPTZ,
    estado            VARCHAR(12)  NOT NULL DEFAULT 'ACTIVA' CHECK (estado IN ('ACTIVA', 'RESUELTA', 'DESACTIVADA')),
    CONSTRAINT ck_alerta_resolucion CHECK ((estado = 'ACTIVA') = (fecha_resolucion IS NULL))
);
-- Última defensa contra alertas duplicadas bajo concurrencia.
CREATE UNIQUE INDEX IF NOT EXISTS uq_alerta_activa_producto ON tab_alerta_stock (producto_id) WHERE estado = 'ACTIVA';
CREATE INDEX IF NOT EXISTS ix_alerta_fecha ON tab_alerta_stock (fecha_generacion DESC);

COMMIT;
