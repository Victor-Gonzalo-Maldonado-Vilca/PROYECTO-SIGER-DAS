-- =====================================================================
-- SIGER - MOD-01 Cuentas de usuario (EDU-0017; ILA-0069 e ILA-0070)
-- CU-SEG-05 6.a / RNF-0008: bloqueo optimista al editar o desactivar una cuenta,
-- igual que tab_empleado (ILA-0029).
-- Si la BD ya existía, aplicar con:
--   Get-Content db/init/022_cuenta_version.sql -Raw | docker exec -i siger-db psql -U siger -d db_siger
-- =====================================================================

BEGIN;

ALTER TABLE tab_usuario ADD COLUMN IF NOT EXISTS version INT NOT NULL DEFAULT 1;

COMMIT;
