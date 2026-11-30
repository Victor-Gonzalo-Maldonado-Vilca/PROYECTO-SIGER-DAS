-- =====================================================================
-- SIGER - MOD-09 Tipos de transacción (EDU-0003; ILA-0008 a ILA-0011)
--
-- Si la BD ya existía, aplicar con:
--   docker exec -i siger-db psql -U siger -d db_siger < db/init/061_tipos_transaccion.sql
-- =====================================================================

BEGIN;

CREATE TABLE IF NOT EXISTS tab_tipo_transaccion (
  id             SERIAL       PRIMARY KEY,
  codigo         VARCHAR(16)  GENERATED ALWAYS AS
                   ('TTR-' || LPAD(id::text, GREATEST(4, LENGTH(id::text)), '0')) STORED,
  nombre         VARCHAR(80)  NOT NULL,
  descripcion    VARCHAR(300),
  estado         VARCHAR(8)   NOT NULL,
  fecha_creacion TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  version        INT          NOT NULL DEFAULT 1,
  CONSTRAINT ck_tipo_transaccion_estado CHECK (estado IN ('ACTIVO', 'INACTIVO'))
);

-- ILA-0008 paso 9: sin homónimos, sin distinguir mayúsculas
CREATE UNIQUE INDEX IF NOT EXISTS uq_tipo_transaccion_nombre ON tab_tipo_transaccion (LOWER(nombre));

INSERT INTO tab_tipo_transaccion (nombre, estado)
VALUES ('Servicio de taller', 'ACTIVO'), ('Venta de repuestos/accesorios', 'ACTIVO'), ('Venta de motos', 'ACTIVO')
ON CONFLICT DO NOTHING;

COMMIT;
