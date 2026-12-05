import type { Dispatch, FormEvent, SetStateAction } from 'react';
import { Campo, REJILLA } from '@/componentes/Campo';
import { MensajeError, Opcional } from '@/componentes/InventarioComun';
import { Acciones, SUPERFICIE, TituloSeccion } from '@/componentes/Panel';
import { Button } from '@/componentes/ui/button';
import { Checkbox } from '@/componentes/ui/checkbox';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import type { ErrorApi } from '../api/cliente';
import type { Categoria, Producto } from '../tipos';

export const ENTRADA_VACIA = {
  esNuevo: false,
  productoId: '',
  cantidad: '',
  observacion: '',
  nombre: '',
  descripcion: '',
  categoriaId: '',
  stockMinimo: '',
  codigoBarras: '',
  precioVenta: '',
};
export const SALIDA_VACIA = {
  productoId: '',
  destinoTipo: '',
  destinoId: '',
  cantidad: '',
  observacion: '',
};

interface Comun {
  productos: Producto[];
  error: ErrorApi | null;
  guardando: boolean;
  registrar: (e: FormEvent) => void;
  cancelar: () => void;
}

function Botones({ guardando, cancelar, texto }: { guardando: boolean; cancelar: () => void; texto: string }) {
  return (
    <Acciones>
      <Button type="button" variant="outline" onClick={cancelar} disabled={guardando}>
        Cancelar
      </Button>
      <Button type="submit" disabled={guardando}>
        {guardando ? 'Registrando…' : texto}
      </Button>
    </Acciones>
  );
}

// INT-053: entrada de producto existente o nuevo (CHK-02).
export function FormularioEntrada({
  entrada, setEntrada, categorias, productos, error, guardando, registrar, cancelar,
}: Comun & {
  entrada: typeof ENTRADA_VACIA;
  setEntrada: Dispatch<SetStateAction<typeof ENTRADA_VACIA>>;
  categorias: Categoria[];
}) {
  const invalido = (campo: string) => error?.campo === campo;

  return (
    <form className={SUPERFICIE} onSubmit={registrar} noValidate>
      <TituloSeccion>Entrada de producto al almacén</TituloSeccion>
      <label data-slot="campo-casilla" className="flex items-center gap-2 text-sm font-medium">
        <Checkbox checked={entrada.esNuevo} onCheckedChange={(v) => setEntrada({ ...entrada, esNuevo: v === true })} />
        Es producto nuevo (CHK-02)
      </label>
      <div className={REJILLA}>
        {!entrada.esNuevo ? (
          <Campo etiqueta="Producto">
            <NativeSelect
              value={entrada.productoId}
              onChange={(e) => setEntrada({ ...entrada, productoId: e.target.value })}
              aria-invalid={invalido('productoId')}
            >
              <option value="">Seleccione…</option>
              {productos.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.codigo} · {p.nombre} (stock {p.stockActual})
                </option>
              ))}
            </NativeSelect>
          </Campo>
        ) : (
          <>
            <Campo etiqueta="Nombre">
              <Input
                maxLength={120}
                value={entrada.nombre}
                onChange={(e) => setEntrada({ ...entrada, nombre: e.target.value })}
                aria-invalid={invalido('nombre')}
              />
            </Campo>
            <Campo etiqueta="Categoría">
              <NativeSelect
                value={entrada.categoriaId}
                onChange={(e) => setEntrada({ ...entrada, categoriaId: e.target.value })}
                aria-invalid={invalido('categoriaId')}
              >
                <option value="">Seleccione…</option>
                {categorias.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre} ({c.subcategoria === 'ACCESORIO' ? 'Accesorio' : 'Repuesto'})
                  </option>
                ))}
              </NativeSelect>
            </Campo>
            <Campo etiqueta={<>Código de barras / QR <Opcional /></>}>
              <Input
                placeholder="Escanee o digite"
                value={entrada.codigoBarras}
                onChange={(e) => setEntrada({ ...entrada, codigoBarras: e.target.value })}
                aria-invalid={invalido('codigoBarras')}
              />
            </Campo>
            <Campo etiqueta={<>Stock mínimo <Opcional /></>}>
              <Input
                inputMode="numeric"
                value={entrada.stockMinimo}
                onChange={(e) => setEntrada({ ...entrada, stockMinimo: e.target.value })}
                aria-invalid={invalido('stockMinimo')}
              />
            </Campo>
            <Campo etiqueta={<>Precio de venta S/ <Opcional /></>}>
              <Input
                inputMode="decimal"
                placeholder="0.00"
                value={entrada.precioVenta}
                onChange={(e) => setEntrada({ ...entrada, precioVenta: e.target.value })}
                aria-invalid={invalido('precioVenta')}
              />
            </Campo>
            <Campo etiqueta={<>Descripción <Opcional /></>}>
              <Input
                maxLength={300}
                value={entrada.descripcion}
                onChange={(e) => setEntrada({ ...entrada, descripcion: e.target.value })}
                aria-invalid={invalido('descripcion')}
              />
            </Campo>
          </>
        )}
        <Campo etiqueta={entrada.esNuevo ? 'Cantidad inicial' : 'Cantidad ingresada'}>
          <Input
            inputMode="numeric"
            value={entrada.cantidad}
            onChange={(e) => setEntrada({ ...entrada, cantidad: e.target.value })}
            aria-invalid={invalido('cantidad')}
          />
        </Campo>
        <Campo etiqueta={<>Referencia <Opcional texto="(proveedor, guía)" /></>}>
          <Input
            maxLength={200}
            value={entrada.observacion}
            onChange={(e) => setEntrada({ ...entrada, observacion: e.target.value })}
            aria-invalid={invalido('observacion')}
          />
        </Campo>
      </div>
      <MensajeError error={error} />
      <Botones guardando={guardando} cancelar={cancelar} texto="Registrar entrada" />
    </form>
  );
}

// INT-054: salida hacia mecánico o cliente.
export function FormularioSalida({
  salida, setSalida, destinatarios, elegirDestino, productos, error, guardando, registrar, cancelar,
}: Comun & {
  salida: typeof SALIDA_VACIA;
  setSalida: Dispatch<SetStateAction<typeof SALIDA_VACIA>>;
  destinatarios: Array<{ id: number; nombre: string }>;
  elegirDestino: (tipo: string) => Promise<void>;
}) {
  const invalido = (campo: string) => error?.campo === campo;
  const productoSalida = productos.find((p) => String(p.id) === salida.productoId);

  return (
    <form className={SUPERFICIE} onSubmit={registrar} noValidate>
      <TituloSeccion>Salida de producto del almacén</TituloSeccion>
      <div className={REJILLA}>
        <Campo etiqueta="Producto">
          <NativeSelect
            value={salida.productoId}
            onChange={(e) => setSalida({ ...salida, productoId: e.target.value })}
            aria-invalid={invalido('productoId')}
          >
            <option value="">Seleccione…</option>
            {productos.map((p) => (
              <option key={p.id} value={p.id}>
                {p.codigo} · {p.nombre}
              </option>
            ))}
          </NativeSelect>
        </Campo>
        <Campo etiqueta="Stock disponible">
          <Input disabled value={productoSalida ? `${productoSalida.stockActual} unidades` : '—'} />
        </Campo>
        <Campo etiqueta="Destino">
          <NativeSelect
            value={salida.destinoTipo}
            onChange={(e) => void elegirDestino(e.target.value)}
            aria-invalid={invalido('destinoTipo')}
          >
            <option value="">Seleccione…</option>
            <option value="MECANICO">Mecánico (taller)</option>
            <option value="CLIENTE">Cliente (mostrador)</option>
          </NativeSelect>
        </Campo>
        <Campo etiqueta="Destinatario">
          <NativeSelect
            value={salida.destinoId}
            disabled={!salida.destinoTipo}
            onChange={(e) => setSalida({ ...salida, destinoId: e.target.value })}
            aria-invalid={invalido('destinoId')}
          >
            <option value="">Seleccione…</option>
            {destinatarios.map((d) => (
              <option key={d.id} value={d.id}>
                {d.nombre}
              </option>
            ))}
          </NativeSelect>
        </Campo>
        <Campo etiqueta="Cantidad a retirar">
          <Input
            inputMode="numeric"
            value={salida.cantidad}
            onChange={(e) => setSalida({ ...salida, cantidad: e.target.value })}
            aria-invalid={invalido('cantidad')}
          />
        </Campo>
        <Campo etiqueta={<>Observación <Opcional /></>}>
          <Input maxLength={200} value={salida.observacion} onChange={(e) => setSalida({ ...salida, observacion: e.target.value })} />
        </Campo>
      </div>
      <MensajeError error={error} />
      <Botones guardando={guardando} cancelar={cancelar} texto="Registrar salida" />
    </form>
  );
}
