import { ConfirmDialog } from '@/componentes/ConfirmDialog';
import { Mensaje } from '@/componentes/Mensaje';
import { Modal } from '@/componentes/Modal';
import { Acciones, Ficha } from '@/componentes/Panel';
import { Button } from '@/componentes/ui/button';
import type { Proveedor } from '../tipos';

const soles = (n: number | null) => (n === null ? '—' : `S/ ${n.toFixed(2)}`);

// ILA-0024: MOD-05 (modal) de solo lectura.
export function DetalleProveedor({ proveedor, cerrar }: { proveedor: Proveedor; cerrar: () => void }) {
  return (
    <Modal soloLectura titulo="Detalle del proveedor" alCerrar={cerrar}>
      <Ficha
        filas={[
          ['Código', proveedor.codigo],
          ['Nombre', proveedor.nombre],
          ['RUC', proveedor.ruc],
          ['Dirección', proveedor.direccion],
          ['Rubro', proveedor.rubro],
          ['Nombre de Contacto', proveedor.contacto],
          ['Teléfono', proveedor.telefono ?? '—'],
          ['Correo Electrónico', proveedor.correo ?? '—'],
          ['Precio de Costo', soles(proveedor.precioCosto)],
          ['Precio de Venta', soles(proveedor.precioVenta)],
        ]}
      />
      <Acciones>
        <Button type="button" onClick={cerrar}>
          Cerrar
        </Button>
      </Acciones>
    </Modal>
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
