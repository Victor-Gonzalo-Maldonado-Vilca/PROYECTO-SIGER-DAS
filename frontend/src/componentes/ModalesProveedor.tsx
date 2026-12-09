import { Alerta } from '@/componentes/Alerta';
import { Dialogo } from '@/componentes/Dialogo';
import { Button } from '@/componentes/ui/button';
import type { Proveedor } from '../tipos';

const soles = (n: number | null) => (n === null ? '—' : `S/ ${n.toFixed(2)}`);

// ILA-0024: MOD-05 (modal) de solo lectura.
export function DetalleProveedor({ proveedor, cerrar }: { proveedor: Proveedor; cerrar: () => void }) {
  return (
    <Dialogo titulo="Detalle del proveedor" alCerrar={cerrar} pie={<Button onClick={cerrar}>Cerrar</Button>}>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
        <dt className="text-muted-foreground">Código</dt>
        <dd>{proveedor.codigo}</dd>
        <dt className="text-muted-foreground">Nombre</dt>
        <dd>{proveedor.nombre}</dd>
        <dt className="text-muted-foreground">RUC</dt>
        <dd>{proveedor.ruc}</dd>
        <dt className="text-muted-foreground">Dirección</dt>
        <dd>{proveedor.direccion}</dd>
        <dt className="text-muted-foreground">Rubro</dt>
        <dd>{proveedor.rubro}</dd>
        <dt className="text-muted-foreground">Nombre de Contacto</dt>
        <dd>{proveedor.contacto}</dd>
        <dt className="text-muted-foreground">Teléfono</dt>
        <dd>{proveedor.telefono ?? '—'}</dd>
        <dt className="text-muted-foreground">Correo Electrónico</dt>
        <dd>{proveedor.correo ?? '—'}</dd>
        <dt className="text-muted-foreground">Precio de Costo</dt>
        <dd>{soles(proveedor.precioCosto)}</dd>
        <dt className="text-muted-foreground">Precio de Venta</dt>
        <dd>{soles(proveedor.precioVenta)}</dd>
      </dl>
    </Dialogo>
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
    <Dialogo
      titulo="Eliminar proveedor"
      alCerrar={cancelar}
      pie={
        <>
          <Button variant="secondary" disabled={eliminando} onClick={cancelar}>
            Cancelar
          </Button>
          <Button variant="destructive" disabled={eliminando} onClick={confirmar}>
            {eliminando ? 'Eliminando…' : 'Confirmar Eliminación'}
          </Button>
        </>
      }
    >
      <p className="text-sm">
        ¿Está seguro de que desea eliminar al proveedor {proveedor.nombre} con RUC {proveedor.ruc}? Esta acción es
        permanente e irreversible y no podrá deshacerse una vez confirmada.
      </p>
      {error && <Alerta tono="error">{error}</Alerta>}
    </Dialogo>
  );
}
