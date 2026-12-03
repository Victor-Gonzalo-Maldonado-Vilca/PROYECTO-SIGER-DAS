-- =====================================================================
-- SIGER - EDU-0018 Datos fiscales y representación legal (ILA-0071 a ILA-0074)
--  - tab_e gana baja lógica (activo) y versión para el bloqueo optimista.
--  - tab_rl: representante legal del emisor.
--  - Un solo emisor activo; el RUC es único solo entre los activos.
--
-- Si la BD ya existía, aplicar con:
--   Get-Content db/init/041_datos_fiscales.sql | docker exec -i siger-db psql -U siger -d db_siger
-- =====================================================================

BEGIN;

ALTER TABLE tab_e ADD COLUMN IF NOT EXISTS activo  BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE tab_e ADD COLUMN IF NOT EXISTS version INT     NOT NULL DEFAULT 1;

-- Tras una baja lógica se puede registrar de nuevo el mismo RUC.
ALTER TABLE tab_e DROP CONSTRAINT IF EXISTS tab_e_ruc_key;
CREATE UNIQUE INDEX IF NOT EXISTS uq_emisor_ruc_activo ON tab_e (ruc) WHERE activo;
CREATE UNIQUE INDEX IF NOT EXISTS uq_emisor_activo ON tab_e ((TRUE)) WHERE activo;

CREATE TABLE IF NOT EXISTS tab_rl (
    id         SERIAL       PRIMARY KEY,
    emisor_id  INT          NOT NULL REFERENCES tab_e(id),
    nombres    VARCHAR(150) NOT NULL,
    dni        VARCHAR(8)   NOT NULL CHECK (dni ~ '^[0-9]{8}$'),
    cargo      VARCHAR(80)  NOT NULL,
    activo     BOOLEAN      NOT NULL DEFAULT TRUE
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_rl_activo_por_emisor ON tab_rl (emisor_id) WHERE activo;

-- DATOS DE DEMOSTRACIÓN: representante del emisor demo del script 005.
INSERT INTO tab_rl (emisor_id, nombres, dni, cargo)
SELECT e.id, 'Representante Demo', '00000001', 'Gerente General'
  FROM tab_e e
 WHERE e.activo AND NOT EXISTS (SELECT 1 FROM tab_rl r WHERE r.emisor_id = e.id);

COMMIT;
