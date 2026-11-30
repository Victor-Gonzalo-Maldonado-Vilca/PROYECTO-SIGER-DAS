-- =====================================================================
-- SIGER - MOD-01 Perfiles de permisos (EDU-0008; ILA-0031 / CU-SEG-07)
-- MSG-96: el nombre del perfil es único sin distinguir mayúsculas, también ante registros simultáneos.
-- Si la BD ya existía, aplicar con:
--   Get-Content db/init/024_perfil_nombre_unico.sql -Raw | docker exec -i siger-db psql -U siger -d db_siger
-- =====================================================================

BEGIN;

CREATE UNIQUE INDEX IF NOT EXISTS uq_perfil_nombre ON tab_perfil_permiso (LOWER(nombre_perfil));

COMMIT;
