import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Campo } from '@/componentes/Campo';
import { Mensaje } from '@/componentes/Mensaje';
import { FormSection } from '@/componentes/FormSection';
import { Acciones } from '@/componentes/Panel';
import { Button } from '@/componentes/ui/button';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import { api, leerErrorApi } from '../api/cliente';
import type { Producto, ResultadoVentaRepuesto } from '../tipos';
import { importe } from '@/lib/formato';

// MOD-03 venta de repuestos (D4 de Docs/integrante-3.md): soporte sin ILA propia.

const LINEA_VACIA = { productoId: '', cantidad: '1' };

export default function VentaRepuestos({ alVender }: { alVender: () => Promise<void> }) {
  const cache = useQueryClient();
  const [clienteId, setClienteId] = useState('');
  const [lineas, setLineas] = useState([LINEA_VACIA]);
  const clientes = useQuery({
    queryKey: ['inventario', 'clientes-venta'],
    queryFn: async () =>
      (await api.get<{ id: number; nombre: string }[]>('/inventario/destinatarios', { params: { tipo: 'CLIENTE' } })).data,
  });
  const productos = useQuery({
    queryKey: ['inventario', 'productos-venta'],
    queryFn: async () => (await api.get<Producto[]>('/inventario/productos')).data,
  });
  const vender = useMutation({
    mutationFn: async () =>
      (
        await api.post<ResultadoVentaRepuesto>('/inventario/ventas-repuesto', {
          clienteId: Number(clienteId),
          items: lineas
            .filter((l) => l.productoId)
            .map((l) => ({ productoId: Number(l.productoId), cantidad: Number(l.cantidad) })),
        })
      ).data,
    onSuccess: async () => {
      setClienteId('');
      setLineas([LINEA_VACIA]);
      await Promise.all([cache.invalidateQueries({ queryKey: ['inventario'] }), alVender()]);
    },
  });

  const buscar = (id: string) => productos.data?.find((p) => String(p.id) === id);
  const total = lineas.reduce((s, l) => s + (buscar(l.productoId)?.precioVenta ?? 0) * (Number(l.cantidad) || 0), 0);
  const error = vender.error ?? clientes.error ?? productos.error;
  const detalleError = error ? leerErrorApi(error) : null;
  const cargando = clientes.isPending || productos.isPending;

  const cambiar = (indice: number, cambio: Partial<typeof LINEA_VACIA>) =>
    setLineas(lineas.map((l, i) => (i === indice ? { ...l, ...cambio } : l)));

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    vender.mutate();
  };

  if (cargando) return <p data-slot="texto" role="status" className="text-sm text-muted-foreground">Cargando…</p>;

  return (
    <form className="flex max-w-4xl flex-col gap-section" onSubmit={enviar} noValidate>
      {vender.data && <Mensaje tono="exito">{vender.data.mensaje}</Mensaje>}
      {vender.data?.notificaciones.map((n) => (
        <Mensaje key={n.mensaje} tono="alerta">
          {n.mensaje}
        </Mensaje>
      ))}
      {detalleError && <Mensaje tono="error">{detalleError.mensaje}</Mensaje>}
      {clientes.data?.length === 0 && <p data-slot="texto" className="text-sm text-muted-foreground">No hay clientes activos registrados.</p>}
      {productos.data?.length === 0 && <p data-slot="texto" className="text-sm text-muted-foreground">No hay repuestos registrados.</p>}

      <FormSection titulo="Cliente" className="lg:grid-cols-2">
        <Campo etiqueta="Cliente">
          <NativeSelect
            value={clienteId}
            aria-invalid={detalleError?.campo === 'clienteId'}
            onChange={(e) => setClienteId(e.target.value)}
          >
            <option value="">Seleccione…</option>
            {clientes.data?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </NativeSelect>
        </Campo>
      </FormSection>

      <FormSection titulo="Repuestos" className="grid-cols-1 sm:grid-cols-1 lg:grid-cols-1">
        {lineas.map((linea, i) => (
          <div className="grid items-end gap-field sm:grid-cols-[minmax(0,1fr)_8rem_auto]" key={i}>
            <Campo etiqueta={`Repuesto ${i + 1}`}>
              <NativeSelect
                value={linea.productoId}
                aria-invalid={detalleError?.campo === 'items'}
                onChange={(e) => cambiar(i, { productoId: e.target.value })}
              >
                <option value="">Seleccione…</option>
                {productos.data?.map((p) => (
                  <option
                    key={p.id}
                    value={p.id}
                    disabled={!(p.precioVenta > 0) || lineas.some((l, j) => j !== i && l.productoId === String(p.id))}
                  >
                    {p.codigo} - {p.nombre} - S/ {importe(p.precioVenta)} - stock {p.stockActual}
                  </option>
                ))}
              </NativeSelect>
            </Campo>
            <Campo etiqueta={`Cantidad ${i + 1}`}>
              <Input type="number" min={1} value={linea.cantidad} onChange={(e) => cambiar(i, { cantidad: e.target.value })} />
            </Campo>
            {lineas.length > 1 && (
              <Button type="button" variant="ghost" onClick={() => setLineas(lineas.filter((_, j) => j !== i))}>
                Quitar
              </Button>
            )}
          </div>
        ))}
      </FormSection>

      <p data-slot="total" className="text-right text-base font-semibold tabular-nums">Total: S/ {importe(total)}</p>
      <Acciones>
        <Button type="button" variant="outline" onClick={() => setLineas([...lineas, LINEA_VACIA])}>
          Agregar repuesto
        </Button>
        <Button type="submit" disabled={vender.isPending}>
          {vender.isPending ? 'Guardando…' : 'Registrar venta'}
        </Button>
      </Acciones>
    </form>
  );
}
