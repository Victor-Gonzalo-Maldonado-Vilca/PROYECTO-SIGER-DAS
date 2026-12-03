-- =====================================================================
-- SIGER - MOD-08 ciclo del comprobante (D1 de Docs/integrante-3.md)
--   BORRADOR -> LISTO -> GENERADO (numerado, en outbox) -> EMITIDO / RECHAZADO
-- Serie y número se asignan al confirmar el envío (ILA-0022): borrar un
-- BORRADOR o LISTO (ILA-0021) no deja huecos en la numeración.
--
-- Si la BD ya existía, aplicar con:
--   Get-Content db/init/042_comprobante_borrador.sql | docker exec -i siger-db psql -U siger -d db_siger
-- =====================================================================

BEGIN;

ALTER TABLE tab_comprobante_oficial ALTER COLUMN serie  DROP NOT NULL;
ALTER TABLE tab_comprobante_oficial ALTER COLUMN numero DROP NOT NULL;

ALTER TABLE tab_comprobante_oficial DROP CONSTRAINT IF EXISTS tab_comprobante_oficial_estado_check;
ALTER TABLE tab_comprobante_oficial DROP CONSTRAINT IF EXISTS ck_comprobante_estado;
ALTER TABLE tab_comprobante_oficial ADD CONSTRAINT ck_comprobante_estado
    CHECK (estado IN ('BORRADOR', 'LISTO', 'GENERADO', 'EMITIDO', 'RECHAZADO'));

-- Serie y número van juntos y solo faltan mientras el comprobante es BORRADOR o LISTO.
ALTER TABLE tab_comprobante_oficial DROP CONSTRAINT IF EXISTS ck_comprobante_numeracion;
ALTER TABLE tab_comprobante_oficial ADD CONSTRAINT ck_comprobante_numeracion
    CHECK ((serie IS NULL) = (numero IS NULL)
       AND (estado IN ('BORRADOR', 'LISTO')) = (serie IS NULL));

COMMIT;
