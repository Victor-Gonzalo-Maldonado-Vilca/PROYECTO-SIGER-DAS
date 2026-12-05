import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api, leerErrorApi } from '../api/cliente';
import type { Producto, ResultadoVentaRepuesto } from '../tipos';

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

  if (cargando) return <p className="sutil">Cargando…</p>;

  return (
    <form className="tarjeta" onSubmit={enviar} noValidate>
      <h3>Venta de repuestos</h3>
      {vender.data && <p className="mensaje exito">{vender.data.mensaje}</p>}
      {vender.data?.notificaciones.map((n) => (
        <p key={n.mensaje} className="mensaje alerta">
          {n.mensaje}
        </p>
      ))}
      {detalleError && <p className="mensaje error">{detalleError.mensaje}</p>}
      {clientes.data?.length === 0 && <p className="sutil">No hay clientes activos registrados.</p>}
      {productos.data?.length === 0 && <p className="sutil">No hay repuestos registrados.</p>}

      <div className="rejilla">
        <label className={detalleError?.campo === 'clienteId' ? 'invalido' : ''}>
          Cliente
          <select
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
          </select>
        </label>
      </div>

      {lineas.map((linea, i) => (
        <div className="rejilla" key={i}>
          <label className={detalleError?.campo === 'items' ? 'invalido' : ''}>
            Repuesto {i + 1}
            <select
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
            </select>
          </label>
          <label>
            Cantidad {i + 1}
            <input type="number" min={1} value={linea.cantidad} onChange={(e) => cambiar(i, { cantidad: e.target.value })} />
          </label>
          {lineas.length > 1 && (
            <button type="button" className="secundario enlinea" onClick={() => setLineas(lineas.filter((_, j) => j !== i))}>
              Quitar
            </button>
          )}
        </div>
      ))}

      <p className="subtitulo">Total: S/ {total.toFixed(2)}</p>
      <div className="acciones">
        <button type="button" className="secundario" onClick={() => setLineas([...lineas, LINEA_VACIA])}>
          Agregar repuesto
        </button>
        <button type="submit" disabled={vender.isPending}>
          {vender.isPending ? 'Guardando…' : 'Registrar venta'}
        </button>
      </div>
    </form>
  );
}
