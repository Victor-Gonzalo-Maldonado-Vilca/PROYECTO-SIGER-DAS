import { TruckIcon } from 'lucide-react';
import { DialogoConfirmacion } from '@/componentes/DialogoConfirmacion';
import { DialogoDetalle } from '@/componentes/DialogoDetalle';
import type { Proveedor } from '../tipos';
import { soles } from '@/lib/formato';

const solesOpcional = (n: number | null) => (n === null ? null : soles(n));

// Detalle de solo lectura del proveedor.
export function DetalleProveedor({ proveedor, cerrar }: { proveedor: Proveedor; cerrar: () => void }) {
  return (
    <DialogoDetalle
      icono={TruckIcon}
      titulo="Detalle del proveedor"
      subtitulo={proveedor.nombre}
      alCerrar={cerrar}
      secciones={[
        {
          titulo: 'Datos generales',
          campos: [
            { etiqueta: 'Código', valor: proveedor.codigo },
            { etiqueta: 'RUC', valor: proveedor.ruc },
            { etiqueta: 'Nombre', valor: proveedor.nombre },
            { etiqueta: 'Rubro', valor: proveedor.rubro },
            { etiqueta: 'Dirección', valor: proveedor.direccion, completo: true },
          ],
        },
        {
          titulo: 'Contacto',
          campos: [
            { etiqueta: 'Nombre de Contacto', valor: proveedor.contacto },
            { etiqueta: 'Teléfono', valor: proveedor.telefono },
            { etiqueta: 'Correo Electrónico', valor: proveedor.correo, completo: true },
          ],
        },
        {
          titulo: 'Precios',
          campos: [
            { etiqueta: 'Precio de Costo', valor: solesOpcional(proveedor.precioCosto) },
            { etiqueta: 'Precio de Venta', valor: solesOpcional(proveedor.precioVenta) },
          ],
        },
      ]}
    />
  );
}

interface Confirmacion {
  proveedor: Pick<Proveedor, 'nombre' | 'ruc'>;
  error: string | null;
  eliminando: boolean;
  cancelar: () => void;
  confirmar: () => void;
}

// Confirmación de la baja con la advertencia de que es irreversible.
export function ConfirmarEliminacion({ proveedor, error, eliminando, cancelar, confirmar }: Confirmacion) {
  return (
    <DialogoConfirmacion
      titulo="Eliminar proveedor"
      descripcion={`¿Está seguro de que desea eliminar al proveedor ${proveedor.nombre} con RUC ${proveedor.ruc}? Esta acción es permanente e irreversible y no podrá deshacerse una vez confirmada.`}
      etiquetaConfirmar="Confirmar Eliminación"
      procesando={eliminando}
      error={error}
      alConfirmar={confirmar}
      alCerrar={cancelar}
    />
  );
}
