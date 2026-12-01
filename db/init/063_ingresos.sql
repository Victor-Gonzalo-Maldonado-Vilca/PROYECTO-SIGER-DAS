-- =====================================================================
-- SIGER - MOD-09 Ingresos por área (EDU-0014; ILA-0056, ILA-0057, ILA-0059)
--
-- Si la BD ya existía, aplicar con:
--   docker exec -i siger-db psql -U siger -d db_siger < db/init/063_ingresos.sql
-- =====================================================================

BEGIN;

-- Tab_ARN: «Servicio de Taller» queda deshabilitada hasta tener mecánicos
CREATE TABLE IF NOT EXISTS tab_area_negocio (
  id         SERIAL      PRIMARY KEY,
  nombre     VARCHAR(60) NOT NULL,
  habilitada BOOLEAN     NOT NULL DEFAULT TRUE,
  CONSTRAINT uq_area_negocio_nombre UNIQUE (nombre)
);

INSERT INTO tab_area_negocio (nombre, habilitada)
VALUES ('Servicio de Taller', FALSE), ('Venta de Repuestos/Accesorios', TRUE), ('Venta de Motos', TRUE)
ON CONFLICT (nombre) DO NOTHING;

-- Tab_ING
CREATE TABLE IF NOT EXISTS tab_ingreso (
  id             SERIAL        PRIMARY KEY,
  codigo         VARCHAR(16)   GENERATED ALWAYS AS
                   ('ING-' || LPAD(id::text, GREATEST(4, LENGTH(id::text)), '0')) STORED,
  area_id        INT           NOT NULL,
  monto          NUMERIC(12,2) NOT NULL,
  concepto       VARCHAR(200)  NOT NULL,
  fecha          DATE          NOT NULL,
  usuario_id     INT           NOT NULL,
  fecha_registro TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  CONSTRAINT ck_ingreso_monto CHECK (monto > 0),
  CONSTRAINT fk_ingreso_area FOREIGN KEY (area_id) REFERENCES tab_area_negocio (id),
  CONSTRAINT fk_ingreso_usuario FOREIGN KEY (usuario_id) REFERENCES tab_usuario (id)
);
CREATE INDEX IF NOT EXISTS ix_ingreso_fecha ON tab_ingreso (fecha);

COMMIT;
