-- =====================================================================
-- SIGER - MOD-09 Rendimiento por mecánico guardado con el reporte (ILA-0060)
--
-- Requiere 064. Se puede reejecutar. Si la BD ya existía, aplicar con:
--   docker exec -i siger-db psql -U siger -d db_siger < db/init/070_reporte_rendimiento.sql
-- =====================================================================

BEGIN;

-- FALSE en los reportes anteriores: no tienen copia y se calculan al consultar.
ALTER TABLE tab_reporte_financiero ADD COLUMN IF NOT EXISTS rendimiento_guardado BOOLEAN NOT NULL DEFAULT FALSE;

-- Copia histórica: sin FK al empleado para no impedir su baja.
CREATE TABLE IF NOT EXISTS tab_reporte_rendimiento (
  id          SERIAL        PRIMARY KEY,
  reporte_id  INT           NOT NULL,
  empleado_id INT           NOT NULL,
  mecanico    VARCHAR(120)  NOT NULL,
  servicios   INT           NOT NULL,
  total       NUMERIC(14,2) NOT NULL,
  CONSTRAINT fk_rendimiento_reporte FOREIGN KEY (reporte_id) REFERENCES tab_reporte_financiero (id)
);
CREATE INDEX IF NOT EXISTS ix_reporte_rendimiento ON tab_reporte_rendimiento (reporte_id);

COMMIT;
