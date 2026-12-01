-- =====================================================================
-- SIGER - MOD-09 Ingresos de taller con mecánico responsable (ILA-0056)
--
-- Requiere 020 (tab_empleado) y 063 (tab_ingreso). Se puede reejecutar.
-- Si la BD ya existía, aplicar con:
--   docker exec -i siger-db psql -U siger -d db_siger < db/init/067_ingreso_mecanico.sql
-- =====================================================================

BEGIN;

-- Nulo: solo los ingresos de «Servicio de Taller» llevan mecánico.
ALTER TABLE tab_ingreso ADD COLUMN IF NOT EXISTS empleado_id INT;

ALTER TABLE tab_ingreso DROP CONSTRAINT IF EXISTS fk_ingreso_empleado;
ALTER TABLE tab_ingreso
  ADD CONSTRAINT fk_ingreso_empleado FOREIGN KEY (empleado_id) REFERENCES tab_empleado (id);

CREATE INDEX IF NOT EXISTS ix_ingreso_empleado ON tab_ingreso (empleado_id);

UPDATE tab_area_negocio SET habilitada = TRUE WHERE nombre = 'Servicio de Taller';

COMMIT;
