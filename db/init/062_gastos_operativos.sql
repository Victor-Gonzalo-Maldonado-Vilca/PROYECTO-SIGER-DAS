-- =====================================================================
-- SIGER - MOD-09 Gastos operativos (EDU-0010; ILA-0039 a ILA-0042)
--
-- Si la BD ya existía, aplicar con:
--   docker exec -i siger-db psql -U siger -d db_siger < db/init/062_gastos_operativos.sql
-- =====================================================================

BEGIN;

-- SEL-12 y SEL-13: catálogo de categorías de gasto
CREATE TABLE IF NOT EXISTS tab_categoria_gasto (
  id     SERIAL      PRIMARY KEY,
  nombre VARCHAR(60) NOT NULL,
  CONSTRAINT uq_categoria_gasto_nombre UNIQUE (nombre)
);

INSERT INTO tab_categoria_gasto (nombre)
VALUES ('Alquiler'), ('Insumos'), ('Servicios básicos'), ('Otros')
ON CONFLICT (nombre) DO NOTHING;

CREATE TABLE IF NOT EXISTS tab_gasto_operativo (
  id             SERIAL        PRIMARY KEY,
  concepto       VARCHAR(200)  NOT NULL,
  monto          NUMERIC(12,2) NOT NULL,
  fecha          DATE          NOT NULL,
  categoria_id   INT           NOT NULL,
  usuario_id     INT           NOT NULL,
  fecha_registro TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  version        INT           NOT NULL DEFAULT 1,
  CONSTRAINT ck_gasto_monto CHECK (monto > 0),
  CONSTRAINT fk_gasto_categoria FOREIGN KEY (categoria_id) REFERENCES tab_categoria_gasto (id),
  CONSTRAINT fk_gasto_usuario FOREIGN KEY (usuario_id) REFERENCES tab_usuario (id)
);
CREATE INDEX IF NOT EXISTS ix_gasto_fecha ON tab_gasto_operativo (fecha);

COMMIT;
