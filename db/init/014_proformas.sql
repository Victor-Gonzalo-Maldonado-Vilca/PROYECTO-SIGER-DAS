-- =====================================================================
-- SIGER - EDU-0021 Gestión de Proformas (MOD-04): ILA-0083 a ILA-0086
-- (CU-VEN-01 a CU-VEN-04). Completa las tablas mínimas tab_P / tab_DP
-- creadas para ILA-0075 (003_ordenes_conformidad.sql).
--
--  1. N.° correlativo único anual PRO-AAAA-XXXX (CU-VEN-01 paso 2), con el
--     mismo contador sin huecos que las órdenes (siguiente_correlativo).
--  2. habilitar_facturacion (CU-VEN-01 paso 8 / CU-VEN-03 paso 7): columna
--     calculada, VERDADERO solo con la proforma Aprobada; y versión para el
--     bloqueo optimista de la edición.
--  3. Una sola proforma activa (Pendiente o Aprobada) por orden de servicio
--     (precondición de ILA-0083).
--  4. tab_DP: los repuestos referencian al producto (los servicios no).
--
-- Si la BD ya existía, aplicar con:
--   Get-Content db/init/014_proformas.sql | docker exec -i siger-db psql -U siger -d db_siger
-- =====================================================================

BEGIN;

CREATE OR REPLACE FUNCTION siguiente_nro_proforma() RETURNS VARCHAR
LANGUAGE plpgsql AS $$
DECLARE
    v_numero INT := siguiente_correlativo('PROFORMA');
BEGIN
    RETURN 'PRO-' || TO_CHAR(NOW(), 'YYYY') || '-' || LPAD(v_numero::TEXT, GREATEST(4, LENGTH(v_numero::TEXT)), '0');
END;
$$;

ALTER TABLE tab_p
    ADD COLUMN IF NOT EXISTS nro_proforma           VARCHAR(20),
    ADD COLUMN IF NOT EXISTS habilitar_facturacion  BOOLEAN      GENERATED ALWAYS AS (estado = 'APROBADA') STORED,
    ADD COLUMN IF NOT EXISTS version                INT          NOT NULL DEFAULT 1,
    ADD COLUMN IF NOT EXISTS usuario_id             INT          REFERENCES tab_usuario(id),
    ADD COLUMN IF NOT EXISTS fecha_actualizacion    TIMESTAMPTZ;

-- Proformas existentes (datos de demostración): número en orden de creación.
DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN SELECT id FROM tab_p WHERE nro_proforma IS NULL ORDER BY fecha, id LOOP
        UPDATE tab_p SET nro_proforma = siguiente_nro_proforma() WHERE id = r.id;
    END LOOP;
END;
$$;

ALTER TABLE tab_p ALTER COLUMN nro_proforma SET DEFAULT siguiente_nro_proforma();
ALTER TABLE tab_p ALTER COLUMN nro_proforma SET NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_p_nro_proforma ON tab_p (nro_proforma);

-- Una proforma activa por orden (dos registros simultáneos chocan aquí).
CREATE UNIQUE INDEX IF NOT EXISTS uq_p_activa_por_orden ON tab_p (orden_id)
    WHERE orden_id IS NOT NULL AND estado IN ('PENDIENTE', 'APROBADA');

ALTER TABLE tab_dp ADD COLUMN IF NOT EXISTS producto_id INT REFERENCES tab_producto(id);
ALTER TABLE tab_dp DROP CONSTRAINT IF EXISTS ck_dp_producto;
ALTER TABLE tab_dp ADD CONSTRAINT ck_dp_producto CHECK (tipo_item = 'REPUESTO' OR producto_id IS NULL);

COMMIT;
