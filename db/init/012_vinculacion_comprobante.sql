-- =====================================================================
-- SIGER - ILA-0007 (EDU-0002, MOD-02) / CU-TAL-08: vincular los repuestos y
-- servicios de la orden con su comprobante de pago.
--
-- ILA-0007 v02.00, postcondición: «la orden de servicio queda enlazada al
-- comprobante mediante la actualización e inserción de claves foráneas» y pasa
-- de manera irreversible de Finalizado a Entregado.
-- RN-TAL-17: cada orden liquidada tiene un único comprobante (UNIQUE).
--
-- Desde este script, ILA-0018 ya no pasa la orden a Entregado al aceptarse la
-- boleta: la orden queda Finalizado («Pendiente de Facturación» / pendiente de
-- vinculación) hasta que el actor confirme la vinculación (ver README).
--
-- Si la BD ya existía, aplicar con:
--   Get-Content db/init/012_vinculacion_comprobante.sql | docker exec -i siger-db psql -U siger -d db_siger
-- =====================================================================

BEGIN;

ALTER TABLE tab_os
    ADD COLUMN IF NOT EXISTS comprobante_id       INT REFERENCES tab_comprobante_oficial(id),
    ADD COLUMN IF NOT EXISTS fecha_vinculacion    TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS usuario_vinculacion  INT REFERENCES tab_usuario(id);

CREATE UNIQUE INDEX IF NOT EXISTS uq_os_comprobante ON tab_os (comprobante_id)
    WHERE comprobante_id IS NOT NULL;

-- Vinculada <=> Entregado (salvo las entregadas antes de existir este vínculo).
ALTER TABLE tab_os DROP CONSTRAINT IF EXISTS ck_os_vinculo_completo;
ALTER TABLE tab_os ADD CONSTRAINT ck_os_vinculo_completo CHECK (
    (comprobante_id IS NULL) = (fecha_vinculacion IS NULL)
    AND (comprobante_id IS NULL OR estado = 'ENTREGADO')
);

-- Órdenes que ILA-0018 ya había pasado a Entregado: se registra su vínculo.
UPDATE tab_os os
   SET comprobante_id = co.id,
       fecha_vinculacion = co.fecha_emision,
       usuario_vinculacion = co.usuario_id
  FROM tab_comprobante_oficial co
 WHERE os.estado = 'ENTREGADO'
   AND os.comprobante_id IS NULL
   AND co.tipo_transaccion = 'ORDEN_SERVICIO'
   AND co.transaccion_id = os.id
   AND co.estado = 'EMITIDO';

COMMIT;
