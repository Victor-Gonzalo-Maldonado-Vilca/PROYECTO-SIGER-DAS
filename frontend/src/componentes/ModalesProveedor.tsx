import { ConfirmDialog } from '@/componentes/ConfirmDialog';
import { Mensaje } from '@/componentes/Mensaje';
import { Codigo } from '@/componentes/celdas';
import { DetailList, DetailSheet } from '@/componentes/SidePanel';
import type { Proveedor } from '../tipos';
import { importe } from '@/lib/formato';

const soles = (n: number | null) => (n === null ? '—' : `S/ ${importe(n)}`);

// ILA-0024: MOD-05 de solo lectura.
export function DetalleProveedor({ proveedor, cerrar }: { proveedor: Proveedor; cerrar: () => void }) {
  return (
    <DetailSheet abierto titulo="Detalle del proveedor" alCerrar={cerrar}>
      <DetailList
        datos={[
          { etiqueta: 'Código', valor: <Codigo>{proveedor.codigo}</Codigo> },
          { etiqueta: 'Nombre', valor: proveedor.nombre },
          { etiqueta: 'RUC', valor: <Codigo>{proveedor.ruc}</Codigo> },
          { etiqueta: 'Dirección', valor: proveedor.direccion },
          { etiqueta: 'Rubro', valor: proveedor.rubro },
          { etiqueta: 'Nombre de Contacto', valor: proveedor.contacto },
          { etiqueta: 'Teléfono', valor: proveedor.telefono ?? '—' },
          { etiqueta: 'Correo Electrónico', valor: proveedor.correo ?? '—' },
          { etiqueta: 'Precio de Costo', valor: soles(proveedor.precioCosto) },
          { etiqueta: 'Precio de Venta', valor: soles(proveedor.precioVenta) },
        ]}
      />
    </DetailSheet>
  );
}

interface Confirmacion {
  proveedor: Pick<Proveedor, 'nombre' | 'ruc'>;
  error: string | null;
  eliminando: boolean;
  cancelar: () => void;
  confirmar: () => void;
}

// ILA-0026: MOD-07 (modal) con la advertencia LBL-16.
export function ConfirmarEliminacion({ proveedor, error, eliminando, cancelar, confirmar }: Confirmacion) {
  return (
    <ConfirmDialog
      abierto
      destructivo
      titulo="Eliminar proveedor"
      descripcion={`¿Está seguro de que desea eliminar al proveedor ${proveedor.nombre} con RUC ${proveedor.ruc}? Esta acción es permanente e irreversible y no podrá deshacerse una vez confirmada.`}
      textoConfirmar="Confirmar Eliminación"
      textoOcupado="Eliminando…"
      ocupado={eliminando}
      alConfirmar={confirmar}
      alCancelar={cancelar}
    >
      {error && <Mensaje tono="error">{error}</Mensaje>}
    </ConfirmDialog>
  );
}
