import { BikeIcon } from 'lucide-react';
import { useState } from 'react';
import { api, leerErrorApi } from '../api/cliente';
import type { EstadoVenta, FilaVentaMoto } from '../tipos';
import { DialogoConfirmacion } from '@/componentes/DialogoConfirmacion';
import { DialogoDetalle } from '@/componentes/DialogoDetalle';
import { EtiquetaEstado, type Tono } from '@/componentes/EtiquetaEstado';

export const ETIQUETA_ESTADO_VENTA: Record<EstadoVenta, string> = {
  SIN_CLIENTE: 'Sin cliente',
  CON_CLIENTE: 'Con cliente',
  COMPROBANTE_EMITIDO: 'Comprobante emitido',
};

// Sin cliente pide acción (amarillo); con cliente avanza (azul); emitido cierra (verde).
export const TONO_ESTADO_VENTA: Record<EstadoVenta, Tono> = {
  SIN_CLIENTE: 'amarillo',
  CON_CLIENTE: 'azul',
  COMPROBANTE_EMITIDO: 'verde',
};

// ILA-0013: detalle de solo lectura de la venta.
export function ModalDetalleVenta({ venta, cerrar }: { venta: FilaVentaMoto; cerrar: () => void }) {
  return (
    <DialogoDetalle
      icono={BikeIcon}
      titulo={`Venta ${venta.nroVenta}`}
      subtitulo={`${venta.marca} ${venta.modelo} · ${new Date(venta.fecha).toLocaleString('es-PE')}`}
      estado={
        <EtiquetaEstado tono={TONO_ESTADO_VENTA[venta.estado]} punto>
          {ETIQUETA_ESTADO_VENTA[venta.estado]}
        </EtiquetaEstado>
      }
      secciones={[
        {
          titulo: 'Vehículo',
          campos: [
            { etiqueta: 'N.° de venta', valor: venta.nroVenta },
            { etiqueta: 'Marca', valor: venta.marca },
            { etiqueta: 'Modelo', valor: venta.modelo },
            { etiqueta: 'Año', valor: String(venta.anio) },
            { etiqueta: 'Color', valor: venta.color },
            { etiqueta: 'N.° de motor', valor: venta.numeroMotor },
            { etiqueta: 'N.° de chasis', valor: venta.numeroChasis },
          ],
        },
        {
          titulo: 'Venta',
          campos: [
            { etiqueta: 'Cliente', valor: venta.cliente },
            { etiqueta: 'Fecha de venta', valor: new Date(venta.fecha).toLocaleString('es-PE') },
          ],
        },
      ]}
      alCerrar={cerrar}
    />
  );
}

// ILA-0015: confirmación de eliminación con la advertencia del servidor.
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
  const [error, setError] = useState<string | null>(null);

  const confirmar = async () => {
    setEliminando(true);
    setError(null);
    try {
      const r = await api.delete<{ mensaje: string }>(`/ventas-moto/${ventaId}`);
      alEliminar(r.data.mensaje);
    } catch (err) {
      // Otro usuario pudo emitir el comprobante mientras tanto: el error queda en el diálogo.
      setError(leerErrorApi(err).mensaje);
      setEliminando(false);
    }
  };

  return (
    <DialogoConfirmacion
      titulo="Confirmar eliminación"
      descripcion={advertencia}
      etiquetaConfirmar="Confirmar"
      procesando={eliminando}
      error={error}
      alConfirmar={() => void confirmar()}
      alCerrar={cancelar}
    />
  );
}
