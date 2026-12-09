import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { cloneElement, useState, type FormEvent, type ReactElement } from 'react';
import { api, leerErrorApi } from '../api/cliente';
import { Alerta } from '@/componentes/Alerta';
import { Button } from '@/componentes/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/componentes/ui/card';
import { Input } from '@/componentes/ui/input';
import { Label } from '@/componentes/ui/label';
import { NativeSelect } from '@/componentes/ui/native-select';
import { Spinner } from '@/componentes/ui/spinner';
import type { Producto, ResultadoVentaRepuesto } from '../tipos';
import { PlusIcon, XIcon } from 'lucide-react';

// MOD-03 venta de repuestos (D4 de Docs/integrante-3.md): soporte sin ILA propia.

// Etiqueta + control propios: las pruebas leen aria-invalid="false", que Campo no emite.
function CampoVenta({ id, etiqueta, children }: { id: string; etiqueta: string; children: ReactElement<Record<string, unknown>> }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{etiqueta}</Label>
      {cloneElement(children, { id })}
    </div>
  );
}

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

  if (cargando)
    return (
      <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
        <Spinner /> Cargando…
      </p>
    );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Venta de repuestos</CardTitle>
      </CardHeader>
      <CardContent>
        <form className="flex flex-col gap-4" onSubmit={enviar} noValidate>
          {vender.data && <Alerta tono="exito">{vender.data.mensaje}</Alerta>}
          {vender.data?.notificaciones.map((n) => (
            <Alerta key={n.mensaje} tono="aviso">
              {n.mensaje}
            </Alerta>
          ))}
          {detalleError && <Alerta tono="error">{detalleError.mensaje}</Alerta>}
          {clientes.data?.length === 0 && <p className="text-sm text-muted-foreground">No hay clientes activos registrados.</p>}
          {productos.data?.length === 0 && <p className="text-sm text-muted-foreground">No hay repuestos registrados.</p>}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <CampoVenta id="venta-cliente" etiqueta="Cliente">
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
            </CampoVenta>
          </div>

          {lineas.map((linea, i) => (
            <div className="grid items-end gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto]" key={i}>
              <CampoVenta id={`venta-repuesto-${i}`} etiqueta={`Repuesto ${i + 1}`}>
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
                      {p.codigo} · {p.nombre} · S/ {p.precioVenta.toFixed(2)} · stock {p.stockActual}
                    </option>
                  ))}
                </NativeSelect>
              </CampoVenta>
              <CampoVenta id={`venta-cantidad-${i}`} etiqueta={`Cantidad ${i + 1}`}>
                <Input type="number" min={1} value={linea.cantidad} onChange={(e) => cambiar(i, { cantidad: e.target.value })} />
              </CampoVenta>
              {lineas.length > 1 && (
                <Button type="button" variant="secondary" onClick={() => setLineas(lineas.filter((_, j) => j !== i))}>
                  <XIcon data-icon="inline-start" />
                  Quitar
                </Button>
              )}
            </div>
          ))}

          <p className="text-base font-semibold tabular-nums">Total: S/ {total.toFixed(2)}</p>
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setLineas([...lineas, LINEA_VACIA])}>
              <PlusIcon data-icon="inline-start" />
              Agregar repuesto
            </Button>
            <Button type="submit" disabled={vender.isPending}>
              {vender.isPending ? 'Guardando…' : 'Registrar venta'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
