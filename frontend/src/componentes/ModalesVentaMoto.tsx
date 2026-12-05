import { useState } from 'react';
import { Mensaje } from '@/componentes/Mensaje';
import { Codigo } from '@/componentes/celdas';
import { ConfirmDialog } from '@/componentes/ConfirmDialog';
import { DetailList, DetailSheet } from '@/componentes/SidePanel';
import { StatusBadge } from '@/componentes/StatusBadge';
import { api, leerErrorApi, type ErrorApi } from '../api/cliente';
import type { EstadoVenta, FilaVentaMoto } from '../tipos';

const ETIQUETA_ESTADO: Record<EstadoVenta, string> = {
  SIN_CLIENTE: 'Sin cliente',
  CON_CLIENTE: 'Con cliente',
  COMPROBANTE_EMITIDO: 'Comprobante emitido',
};

// ILA-0013: detalle de solo lectura en panel lateral (BTN-27 Ver detalle).
export function DetalleVenta({ venta, alCerrar }: { venta: FilaVentaMoto; alCerrar: () => void }) {
  return (
    <DetailSheet abierto titulo="Detalle de venta de moto" descripcion={venta.nroVenta} alCerrar={alCerrar}>
      <DetailList
        datos={[
          { etiqueta: 'N.° de venta', valor: <Codigo>{venta.nroVenta}</Codigo> },
          { etiqueta: 'Marca', valor: venta.marca },
          { etiqueta: 'Modelo', valor: venta.modelo },
          { etiqueta: 'Año', valor: String(venta.anio) },
          { etiqueta: 'Color', valor: venta.color },
          { etiqueta: 'N.° de motor', valor: <Codigo>{venta.numeroMotor}</Codigo> },
          { etiqueta: 'N.° de chasis', valor: <Codigo>{venta.numeroChasis}</Codigo> },
          { etiqueta: 'Cliente', valor: venta.cliente ?? '—' },
          { etiqueta: 'Fecha de venta', valor: new Date(venta.fecha).toLocaleString('es-PE') },
          { etiqueta: 'Estado', valor: <StatusBadge estado={venta.estado}>{ETIQUETA_ESTADO[venta.estado]}</StatusBadge> },
        ]}
      />
    </DetailSheet>
  );
}

// ILA-0015: MOD-03 (modal) con LBL-04. BTN-29 Confirmar y BTN-02 Cancelar.
export function ModalEliminarVenta({
  advertencia,
  ventaId,
  alEliminar,
  cancelar,
}: {
  advertencia: string;
  ventaId: number;
  alEliminar: (mensaje: string) => void;
  cancelar: () => void;
}) {
  const [eliminando, setEliminando] = useState(false);
  const [error, setError] = useState<ErrorApi | null>(null);

  const confirmar = async () => {
    setEliminando(true);
    setError(null);
    try {
      const r = await api.delete<{ mensaje: string }>(`/ventas-moto/${ventaId}`);
      alEliminar(r.data.mensaje); // MSG-53
    } catch (err) {
      setError(leerErrorApi(err)); // p. ej. MSG-51 si otro usuario emitió el comprobante mientras tanto
      setEliminando(false);
    }
  };

  return (
    <ConfirmDialog
      abierto
      titulo="Confirmar eliminación"
      descripcion={advertencia}
      textoConfirmar="Confirmar"
      textoOcupado="Eliminando…"
      ocupado={eliminando}
      destructivo
      alConfirmar={() => void confirmar()}
      alCancelar={cancelar}
    >
      {error && (
        <Mensaje tono="error">
          {error.codigo && <strong>{error.codigo}: </strong>}
          {error.mensaje}
        </Mensaje>
      )}
    </ConfirmDialog>
  );
}
