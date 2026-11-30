-- =====================================================================
-- SIGER - MOD-01 Cuentas de usuario (EDU-0017; ILA-0070 / CU-SEG-06)
-- CU-SEG-06: la desactivación asienta la fecha y hora de la baja; el registro no se borra.
-- Si la BD ya existía, aplicar con:
--   Get-Content db/init/023_cuenta_desactivacion.sql -Raw | docker exec -i siger-db psql -U siger -d db_siger
-- =====================================================================

BEGIN;

ALTER TABLE tab_usuario ADD COLUMN IF NOT EXISTS fecha_desactivacion TIMESTAMPTZ;

COMMIT;
