import type { Proveedor } from '../tipos';

const soles = (n: number | null) => (n === null ? '—' : `S/ ${n.toFixed(2)}`);

// ILA-0024: MOD-05 (modal) de solo lectura.
export function DetalleProveedor({ proveedor, cerrar }: { proveedor: Proveedor; cerrar: () => void }) {
  return (
    <div className="fondo-modal" onClick={cerrar}>
      <div className="modal" role="dialog" aria-label="Detalle del proveedor" onClick={(e) => e.stopPropagation()}>
        <h3>Detalle del proveedor</h3>
        <dl className="ficha">
          <dt>Código</dt>
          <dd>{proveedor.codigo}</dd>
          <dt>Nombre</dt>
          <dd>{proveedor.nombre}</dd>
          <dt>RUC</dt>
          <dd>{proveedor.ruc}</dd>
          <dt>Dirección</dt>
          <dd>{proveedor.direccion}</dd>
          <dt>Rubro</dt>
          <dd>{proveedor.rubro}</dd>
          <dt>Nombre de Contacto</dt>
          <dd>{proveedor.contacto}</dd>
          <dt>Teléfono</dt>
          <dd>{proveedor.telefono ?? '—'}</dd>
          <dt>Correo Electrónico</dt>
          <dd>{proveedor.correo ?? '—'}</dd>
          <dt>Precio de Costo</dt>
          <dd>{soles(proveedor.precioCosto)}</dd>
          <dt>Precio de Venta</dt>
          <dd>{soles(proveedor.precioVenta)}</dd>
        </dl>
        <div className="acciones">
          <button onClick={cerrar}>Cerrar</button>
        </div>
      </div>
    </div>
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
    <div className="fondo-modal">
      <div className="modal" role="dialog" aria-label="Confirmar eliminación">
        <h3>Eliminar proveedor</h3>
        <p>
          ¿Está seguro de que desea eliminar al proveedor {proveedor.nombre} con RUC {proveedor.ruc}? Esta acción es
          permanente e irreversible y no podrá deshacerse una vez confirmada.
        </p>
        {error && <p className="mensaje error">{error}</p>}
        <div className="acciones">
          <button className="secundario" disabled={eliminando} onClick={cancelar}>
            Cancelar
          </button>
          <button disabled={eliminando} onClick={confirmar}>
            {eliminando ? 'Eliminando…' : 'Confirmar Eliminación'}
          </button>
        </div>
      </div>
    </div>
  );
}
