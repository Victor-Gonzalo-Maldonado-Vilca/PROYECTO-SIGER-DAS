-- =====================================================================
-- SIGER - MOD-01 Perfiles de permisos (EDU-0008; ILA-0033 / CU-SEG-09)
-- RNF-0008: bloqueo optimista al editar un perfil, igual que las cuentas (script 022).
-- Si la BD ya existía, aplicar con:
--   Get-Content db/init/025_perfil_version.sql -Raw | docker exec -i siger-db psql -U siger -d db_siger
-- =====================================================================

BEGIN;

ALTER TABLE tab_perfil_permiso ADD COLUMN IF NOT EXISTS version INT NOT NULL DEFAULT 1;

COMMIT;
