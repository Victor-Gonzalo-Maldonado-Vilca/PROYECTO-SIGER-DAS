-- =====================================================================
-- SIGER - MOD-09 Reporte financiero (EDU-0015; ILA-0060)
--
-- Si la BD ya existía, aplicar con:
--   docker exec -i siger-db psql -U siger -d db_siger < db/init/064_reportes_financieros.sql
-- =====================================================================

BEGIN;

-- Área opcional del gasto: sin área cuenta como «Gastos generales»
ALTER TABLE tab_gasto_operativo
  ADD COLUMN IF NOT EXISTS area_id INT CONSTRAINT fk_gasto_area REFERENCES tab_area_negocio (id);

-- Tab_REP
CREATE TABLE IF NOT EXISTS tab_reporte_financiero (
  id               SERIAL      PRIMARY KEY,
  codigo           VARCHAR(16) GENERATED ALWAYS AS
                     ('REP-' || LPAD(id::text, GREATEST(4, LENGTH(id::text)), '0')) STORED,
  tipo_periodo     VARCHAR(10) NOT NULL,
  desde            DATE        NOT NULL,
  hasta            DATE        NOT NULL,
  area_id          INT,
  usuario_id       INT         NOT NULL,
  fecha_generacion TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT ck_reporte_tipo CHECK (tipo_periodo IN ('SEMANAL', 'MENSUAL')),
  CONSTRAINT ck_reporte_rango CHECK (desde <= hasta),
  CONSTRAINT fk_reporte_area FOREIGN KEY (area_id) REFERENCES tab_area_negocio (id),
  CONSTRAINT fk_reporte_usuario FOREIGN KEY (usuario_id) REFERENCES tab_usuario (id)
);

-- Tab_DRA: area_id nulo es la fila «Gastos generales»
CREATE TABLE IF NOT EXISTS tab_reporte_detalle (
  id         SERIAL        PRIMARY KEY,
  reporte_id INT           NOT NULL,
  area_id    INT,
  area       VARCHAR(60)   NOT NULL,
  ingresos   NUMERIC(14,2) NOT NULL,
  egresos    NUMERIC(14,2) NOT NULL,
  utilidad   NUMERIC(14,2) NOT NULL,
  CONSTRAINT fk_detalle_reporte FOREIGN KEY (reporte_id) REFERENCES tab_reporte_financiero (id),
  CONSTRAINT fk_detalle_area FOREIGN KEY (area_id) REFERENCES tab_area_negocio (id)
);
CREATE INDEX IF NOT EXISTS ix_reporte_detalle ON tab_reporte_detalle (reporte_id);

COMMIT;
