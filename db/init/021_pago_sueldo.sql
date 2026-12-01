-- =====================================================================
-- SIGER - MOD-07 Pagos de sueldo (EDU-0011; ILA-0045 e ILA-0048)
-- Vista Lógica Fig08: Empleado "recibe" PagoSueldo (fechaPago, monto > 0).
-- Fuente de los gastos de planilla de MOD-09 (integrante 1).
-- Si la BD ya existía, aplicar con:
--   Get-Content db/init/021_pago_sueldo.sql -Raw | docker exec -i siger-db psql -U siger -d db_siger
-- =====================================================================

BEGIN;

CREATE TABLE IF NOT EXISTS tab_pago_sueldo (
    id                  SERIAL        PRIMARY KEY,
    -- RESTRICT: un empleado con pagos no se puede eliminar (RN-PER-05).
    empleado_id         INT           NOT NULL REFERENCES tab_empleado(id),
    -- Sueldo vigente al pagar (referencia de ESP-0048); si luego se elimina (ILA-0047) el pago se conserva.
    sueldo_empleado_id  INT           REFERENCES tab_sueldo_empleado(id) ON DELETE SET NULL,
    monto               NUMERIC(10,2) NOT NULL CHECK (monto > 0),
    -- MSG-131: no futura; se valida en la aplicación con la fecha de Perú.
    fecha_pago          DATE          NOT NULL,
    usuario_id          INT           NOT NULL REFERENCES tab_usuario(id),
    fecha_registro      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- ILA-0045 filtra por empleado y período; MOD-09 suma por período.
CREATE INDEX IF NOT EXISTS ix_pago_sueldo_empleado_fecha ON tab_pago_sueldo (empleado_id, fecha_pago);
CREATE INDEX IF NOT EXISTS ix_pago_sueldo_fecha ON tab_pago_sueldo (fecha_pago);

COMMIT;
