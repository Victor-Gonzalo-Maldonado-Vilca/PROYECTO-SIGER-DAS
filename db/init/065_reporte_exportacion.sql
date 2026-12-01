-- =====================================================================
-- SIGER - MOD-09 Historial de reportes (EDU-0015; ILA-0061, ILA-0062)
--
-- Si la BD ya existía, aplicar con:
--   docker exec -i siger-db psql -U siger -d db_siger < db/init/065_reporte_exportacion.sql
-- =====================================================================

BEGIN;

ALTER TABLE tab_reporte_financiero ADD COLUMN IF NOT EXISTS fecha_exportacion TIMESTAMPTZ;

COMMIT;
