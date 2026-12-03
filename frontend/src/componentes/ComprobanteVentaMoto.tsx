import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api, leerErrorApi } from '../api/cliente';

/**
 * ILA-0016 / INT-016 — Generar el comprobante de una venta de moto.
 * TBL-18 (ventas sin comprobante) · BTN-30 Generar Comprobante · vista previa · BTN-21 Emitir · MSG-54 y MSG-55.
 * El comprobante queda «Listo para emisión»; el envío a SUNAT es la ILA-0022 (pestaña Comprobantes).
 */

interface Pendiente {
  id: number;
  referencia: string;
  cliente: string;
  tipoDocumento: 'DNI' | 'RUC';
  documento: string;
  total: number;
  fecha: string;
}

interface VistaPrevia {
  tipo: 'BOLETA' | 'FACTURA';
  fecha: string;
  transaccion: { tipo: string; id: number; referencia: string };
  cliente: { tipoDocumento: string; numeroDocumento: string; nombre: string };
  items: Array<{ descripcion: string; cantidad: number; importe: number }>;
  subtotal: number;
  igv: number;
  total: number;
}

const soles = (n: number) => `S/ ${n.toFixed(2)}`;
const MSG_54 = 'MSG-54: No existen ventas de motos pendientes de generación de comprobante.';

export function ComprobanteVentaMoto({ alGenerar }: { alGenerar: () => void }) {
  const consultas = useQueryClient();
  const [texto, setTexto] = useState('');
  const [filtro, setFiltro] = useState('');
  const [vista, setVista] = useState<VistaPrevia | null>(null);
  const [aviso, setAviso] = useState<{ codigo: string; mensaje: string } | null>(null);

  const lista = useQuery({
    queryKey: ['ventas-moto', 'sin-comprobante', filtro],
    queryFn: async () => (await api.get<Pendiente[]>('/ventas-moto/sin-comprobante', { params: { q: filtro || undefined } })).data,
  });

  // BTN-30: paso 6, vista previa
  const previa = useMutation({
    mutationFn: async (id: number) => (await api.get<VistaPrevia>(`/ventas-moto/${id}/comprobante/vista-previa`)).data,
    onSuccess: (v) => {
      setAviso(null);
      setVista(v);
    },
  });

  // BTN-21: pasos 8 a 10
  const emitir = useMutation({
    mutationFn: async (id: number) => (await api.post<{ codigo: string; mensaje: string }>(`/ventas-moto/${id}/comprobante`)).data,
    onSuccess: async (r) => {
      setAviso({ codigo: r.codigo, mensaje: r.mensaje });
      setVista(null);
      alGenerar();
      await consultas.invalidateQueries({ queryKey: ['ventas-moto'] });
      await consultas.invalidateQueries({ queryKey: ['comprobantes'] });
    },
  });

  const buscar = (e: FormEvent) => {
    e.preventDefault();
    setFiltro(texto.trim());
  };

  const filas = lista.data ?? [];
  const falla = lista.error ?? previa.error ?? emitir.error;
  const error = falla ? leerErrorApi(falla) : null;

  return (
    <>
      {aviso && (
        <p className="mensaje exito">
          <strong>{aviso.codigo}: </strong>
          {aviso.mensaje}
        </p>
      )}
      {error && (
        <p className="mensaje error">
          {error.codigo && <strong>{error.codigo}: </strong>}
          {error.mensaje}
        </p>
      )}

      {vista && (
        <div className="tarjeta vista-previa">
          <h3>Vista previa · {vista.tipo === 'FACTURA' ? 'Factura' : 'Boleta de venta'}</h3>
          <p className="sutil">
            Venta {vista.transaccion.referencia} · {new Date(vista.fecha).toLocaleString('es-PE')} · el número oficial se asigna al enviar a SUNAT
          </p>
          <p>
            <strong>Cliente:</strong> {vista.cliente.nombre} — {vista.cliente.tipoDocumento} {vista.cliente.numeroDocumento}
          </p>
          <table>
            <thead>
              <tr>
                <th>Descripción</th>
                <th>Cant.</th>
                <th>Importe</th>
              </tr>
            </thead>
            <tbody>
              {vista.items.map((i, k) => (
                <tr key={k}>
                  <td className="ajustar">{i.descripcion}</td>
                  <td>{i.cantidad}</td>
                  <td>{soles(i.importe)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={2}>Op. gravada</td>
                <td>{soles(vista.subtotal)}</td>
              </tr>
              <tr>
                <td colSpan={2}>IGV (18 %)</td>
                <td>{soles(vista.igv)}</td>
              </tr>
              <tr>
                <th colSpan={2}>Importe total</th>
                <th>{soles(vista.total)}</th>
              </tr>
            </tfoot>
          </table>
          <div className="acciones">
            <button className="secundario" onClick={() => setVista(null)} disabled={emitir.isPending}>
              Cancelar
            </button>
            <button onClick={() => emitir.mutate(vista.transaccion.id)} disabled={emitir.isPending}>
              {emitir.isPending ? 'Generando…' : 'Emitir comprobante'}
            </button>
          </div>
        </div>
      )}

      <div className="tarjeta">
        <div className="encabezado">
          <h3>Ventas sin comprobante</h3>
          <form onSubmit={buscar} className="busqueda">
            <input aria-label="Búsqueda" placeholder="N.° de venta o cliente" value={texto} onChange={(e) => setTexto(e.target.value)} />
            <button type="submit" className="secundario">
              Buscar
            </button>
          </form>
        </div>
        <div className="tabla-scroll">
          <table>
            <thead>
              <tr>
                <th>N.° venta</th>
                <th>Cliente</th>
                <th>Documento</th>
                <th>Monto total</th>
                <th>Fecha</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {lista.isLoading ? (
                <tr>
                  <td colSpan={6} className="sutil">
                    Cargando…
                  </td>
                </tr>
              ) : filas.length === 0 ? (
                <tr>
                  <td colSpan={6} className="sutil">
                    {filtro ? 'No se encontraron ventas que coincidan con el criterio de búsqueda ingresado.' : MSG_54}
                  </td>
                </tr>
              ) : (
                filas.map((p) => (
                  <tr key={p.id}>
                    <td>{p.referencia}</td>
                    <td>{p.cliente}</td>
                    <td>
                      {p.tipoDocumento} {p.documento}
                    </td>
                    <td>{soles(p.total)}</td>
                    <td>{new Date(p.fecha).toLocaleDateString('es-PE')}</td>
                    <td>
                      <button className="secundario" disabled={!!vista || previa.isPending} onClick={() => previa.mutate(p.id)}>
                        Generar comprobante
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
