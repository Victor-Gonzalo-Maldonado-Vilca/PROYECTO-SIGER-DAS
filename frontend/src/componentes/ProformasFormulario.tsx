import type { Dispatch, SetStateAction } from 'react';
import { Campo } from '@/componentes/Campo';
import { FormSection } from '@/componentes/FormSection';
import { Button } from '@/componentes/ui/button';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import { Table, TableBody, TableCell, TableRow } from '@/componentes/ui/table';
import type { ErrorApi } from '../api/cliente';
import {
  CodigoPartida, ESTADO, EncabezadoPartidas, MensajeError, PieTotales, etiquetaTipo, soles, subtotalFila,
  type ClienteOpcion, type Detalle, type Estado, type FilaTBL13, type OrdenPresupuestable, type Repuesto,
} from './ProformasComun';

interface Props {
  editando: Detalle | null;
  origen: 'orden' | 'cliente';
  setOrigen: (o: 'orden' | 'cliente') => void;
  ordenes: OrdenPresupuestable[];
  ordenId: string;
  setOrdenId: (v: string) => void;
  clientes: ClienteOpcion[];
  buscaCliente: string;
  setBuscaCliente: (v: string) => void;
  clienteId: string;
  setClienteId: (v: string) => void;
  buscarClientes: () => void;
  repuestos: Repuesto[];
  filas: FilaTBL13[];
  setFilas: (f: FilaTBL13[]) => void;
  cambiarFila: (i: number, campo: 'cantidad' | 'costo', valor: string) => void;
  estado: Estado;
  setEstado: (e: Estado) => void;
  nuevoRepuesto: { productoId: string; cantidad: string; costo: string };
  setNuevoRepuesto: Dispatch<SetStateAction<{ productoId: string; cantidad: string; costo: string }>>;
  nuevoServicio: { descripcion: string; cantidad: string; costo: string };
  setNuevoServicio: Dispatch<SetStateAction<{ descripcion: string; cantidad: string; costo: string }>>;
  agregarRepuesto: () => void;
  agregarServicio: () => void;
  cargarRepuestosDeOrden: () => void;
  totales: { subtotal: number; igv: number; total: number };
  error: ErrorApi | null;
}

// INT-083 / INT-085: campos de la proforma; el panel lateral aporta Guardar y Cancelar.
export function FormularioProforma(p: Props) {
  const { editando, origen, error, filas } = p;
  const filaConError = error?.campo?.startsWith('item-') ? Number(error.campo.slice(5)) : null;
  const ordenElegida = p.ordenes.find((o) => String(o.id) === p.ordenId);

  return (
    // Sin <form> propio: Enter en un campo no debe guardar la proforma, como antes.
    <div
      className="flex flex-col gap-section"
      onKeyDown={(e) => {
        if (e.key === 'Enter' && e.target instanceof HTMLInputElement) e.preventDefault();
      }}
    >
      {/* Origen: SEL-04 orden de servicio (o cliente, CU-VEN-01 paso 3) */}
      <FormSection titulo="Origen" className="lg:grid-cols-2">
        {editando ? (
          <p data-slot="texto" className="text-sm sm:col-span-2 lg:col-span-2">
            {editando.nroOrden
              ? `Orden ${editando.nroOrden} (bloqueada), ${editando.cliente}, placa ${editando.placa ?? '—'}`
              : `Cliente ${editando.cliente}${editando.documentoCliente ? `, ${editando.documentoCliente}` : ''}`}
          </p>
        ) : (
          <>
            <Campo etiqueta="Proforma para">
              <NativeSelect value={origen} onChange={(e) => p.setOrigen(e.target.value as 'orden' | 'cliente')}>
                <option value="orden">Una orden de servicio</option>
                <option value="cliente">Solo un cliente</option>
              </NativeSelect>
            </Campo>
            {origen === 'orden' ? (
              <Campo etiqueta="Orden de servicio" ayuda={ordenElegida && `Cliente: ${ordenElegida.cliente}`}>
                <NativeSelect value={p.ordenId} aria-invalid={error?.campo === 'ordenId'} onChange={(e) => p.setOrdenId(e.target.value)}>
                  <option value="">{p.ordenes.length ? 'Seleccione…' : 'No hay órdenes por presupuestar'}</option>
                  {p.ordenes.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.nroOrden} - {o.cliente} - {o.placa ?? 'sin placa'}
                    </option>
                  ))}
                </NativeSelect>
              </Campo>
            ) : (
              <>
                <Campo etiqueta="Buscar cliente" ayuda="DNI, RUC o nombre">
                  <Input
                    value={p.buscaCliente}
                    onChange={(e) => p.setBuscaCliente(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), p.buscarClientes())}
                  />
                </Campo>
                <Campo etiqueta="Cliente">
                  <NativeSelect
                    value={p.clienteId}
                    aria-invalid={error?.campo === 'clienteId'}
                    onChange={(e) => p.setClienteId(e.target.value)}
                    onFocus={() => !p.clientes.length && p.buscarClientes()}
                  >
                    <option value="">Seleccione…</option>
                    {p.clientes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nombre} {c.documento ? `- ${c.documento}` : ''}
                      </option>
                    ))}
                  </NativeSelect>
                </Campo>
              </>
            )}
          </>
        )}
      </FormSection>

      <FormSection titulo="Agregar repuesto" className="lg:grid-cols-2">
        <Campo etiqueta="Repuesto">
          <NativeSelect value={p.nuevoRepuesto.productoId} onChange={(e) => p.setNuevoRepuesto({ ...p.nuevoRepuesto, productoId: e.target.value })}>
            <option value="">Seleccione…</option>
            {p.repuestos.map((r) => (
              <option key={r.id} value={r.id}>
                {r.nombre} - {r.codigo} - {soles(r.precioVenta)}
              </option>
            ))}
          </NativeSelect>
        </Campo>
        <Campo etiqueta="Cantidad">
          <Input inputMode="numeric" value={p.nuevoRepuesto.cantidad} onChange={(e) => p.setNuevoRepuesto({ ...p.nuevoRepuesto, cantidad: e.target.value })} />
        </Campo>
        <Campo etiqueta="Costo unitario ajustado (opcional)">
          <Input
            inputMode="decimal"
            placeholder="Precio de venta"
            value={p.nuevoRepuesto.costo}
            onChange={(e) => p.setNuevoRepuesto({ ...p.nuevoRepuesto, costo: e.target.value })}
          />
        </Campo>
        <div className="flex flex-wrap gap-2 self-end">
          <Button type="button" variant="outline" onClick={p.agregarRepuesto}>
            Agregar repuesto
          </Button>
          {(editando?.ordenId || (origen === 'orden' && p.ordenId)) && (
            <Button type="button" variant="ghost" onClick={p.cargarRepuestosDeOrden}>
              Cargar repuestos de la orden
            </Button>
          )}
        </div>
      </FormSection>

      <FormSection titulo="Agregar servicio" className="lg:grid-cols-2">
        <Campo etiqueta="Servicio">
          <Input
            maxLength={200}
            placeholder="Ej.: Mano de obra de mantenimiento"
            value={p.nuevoServicio.descripcion}
            onChange={(e) => p.setNuevoServicio({ ...p.nuevoServicio, descripcion: e.target.value })}
          />
        </Campo>
        <Campo etiqueta="Cantidad">
          <Input inputMode="numeric" value={p.nuevoServicio.cantidad} onChange={(e) => p.setNuevoServicio({ ...p.nuevoServicio, cantidad: e.target.value })} />
        </Campo>
        <Campo etiqueta="Costo unitario">
          <Input inputMode="decimal" value={p.nuevoServicio.costo} onChange={(e) => p.setNuevoServicio({ ...p.nuevoServicio, costo: e.target.value })} />
        </Campo>
        <div className="self-end">
          <Button type="button" variant="outline" onClick={p.agregarServicio}>
            Agregar servicio
          </Button>
        </div>
      </FormSection>

      {/* TBL-13 Detalle de proforma */}
      <Table>
        <EncabezadoPartidas acciones />
        <TableBody>
          {filas.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} className="text-muted-foreground">
                Agregue repuestos o servicios al presupuesto.
              </TableCell>
            </TableRow>
          ) : (
            filas.map((f, i) => (
              <TableRow key={`${f.tipo}-${f.productoId ?? f.descripcion}-${i}`} className={filaConError === i ? 'bg-destructive-soft' : undefined}>
                <TableCell>{etiquetaTipo(f.tipo)}</TableCell>
                <TableCell>
                  <CodigoPartida codigo={f.codigo} />
                </TableCell>
                <TableCell className="whitespace-normal">{f.descripcion}</TableCell>
                <TableCell className="text-right">
                  <Input
                    className="ml-auto w-20 text-right tabular-nums"
                    inputMode="numeric"
                    aria-label={`Cantidad de ${f.descripcion}`}
                    aria-invalid={filaConError === i}
                    value={f.cantidad}
                    onChange={(e) => p.cambiarFila(i, 'cantidad', e.target.value)}
                  />
                </TableCell>
                <TableCell className="text-right">
                  <Input
                    className="ml-auto w-24 text-right tabular-nums"
                    inputMode="decimal"
                    aria-label={`Costo de ${f.descripcion}`}
                    aria-invalid={filaConError === i}
                    value={f.costo}
                    onChange={(e) => p.cambiarFila(i, 'costo', e.target.value)}
                  />
                </TableCell>
                <TableCell className="text-right tabular-nums">{soles(subtotalFila(f))}</TableCell>
                <TableCell className="text-right">
                  <Button type="button" variant="ghost" size="sm" onClick={() => p.setFilas(filas.filter((_, k) => k !== i))}>
                    Quitar
                  </Button>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
        <PieTotales t={p.totales} extra={1} />
      </Table>

      <Campo
        etiqueta="Estado"
        ayuda={
          !editando
            ? 'Toda proforma nueva se registra Pendiente.'
            : p.estado === 'APROBADA' && editando.nroOrden && `Al aprobarla, la orden ${editando.nroOrden} pasará a Por entregar.`
        }
      >
        <NativeSelect value={p.estado} disabled={!editando} aria-invalid={error?.campo === 'estado'} onChange={(e) => p.setEstado(e.target.value as Estado)}>
          {(Object.keys(ESTADO) as Estado[]).map((e) => (
            <option key={e} value={e}>
              {ESTADO[e]}
            </option>
          ))}
        </NativeSelect>
      </Campo>

      {error && <MensajeError error={error} />}
    </div>
  );
}
