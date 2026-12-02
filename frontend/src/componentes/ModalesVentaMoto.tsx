import { useState } from 'react';
import { api, leerErrorApi, type ErrorApi } from '../api/cliente';
import type { EstadoVenta, FilaVentaMoto } from '../tipos';

const ETIQUETA_ESTADO: Record<EstadoVenta, string> = {
  SIN_CLIENTE: 'Sin cliente',
  CON_CLIENTE: 'Con cliente',
  COMPROBANTE_EMITIDO: 'Comprobante emitido',
};

// ILA-0013: MOD-02 (modal) de solo lectura; BTN-02 Cerrar.
export function ModalDetalleVenta({ venta, cerrar }: { venta: FilaVentaMoto; cerrar: () => void }) {
  const filas: Array<[string, string]> = [
    ['N.° de venta', venta.nroVenta],
    ['Marca', venta.marca],
    ['Modelo', venta.modelo],
    ['Año', String(venta.anio)],
    ['Color', venta.color],
    ['N.° de motor', venta.numeroMotor],
    ['N.° de chasis', venta.numeroChasis],
    ['Cliente', venta.cliente ?? '—'],
    ['Fecha de venta', new Date(venta.fecha).toLocaleString('es-PE')],
    ['Estado', ETIQUETA_ESTADO[venta.estado]],
  ];
  return (
    <div className="fondo-modal" onClick={cerrar}>
      <div className="modal" role="dialog" aria-label="Detalle de venta de moto" onClick={(e) => e.stopPropagation()}>
        <h3>Detalle de venta de moto</h3>
        <dl className="ficha">
          {filas.flatMap(([etiqueta, valor]) => [<dt key={`t-${etiqueta}`}>{etiqueta}</dt>, <dd key={`d-${etiqueta}`}>{valor}</dd>])}
        </dl>
        <div className="acciones">
          <button onClick={cerrar}>Cerrar</button>
        </div>
      </div>
    </div>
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
    <div className="fondo-modal">
      <div className="modal" role="dialog" aria-label="Confirmar eliminación de venta">
        <h3>Confirmar eliminación</h3>
        <p>{advertencia}</p>
        {error && (
          <p className="mensaje error">
            {error.codigo && <strong>{error.codigo}: </strong>}
            {error.mensaje}
          </p>
        )}
        <div className="acciones">
          <button className="secundario" onClick={cancelar} disabled={eliminando}>
            {error ? 'Cerrar' : 'Cancelar'}
          </button>
          {!error && (
            <button onClick={() => void confirmar()} disabled={eliminando}>
              {eliminando ? 'Eliminando…' : 'Confirmar'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
