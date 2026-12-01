import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api, leerErrorApi } from '../api/cliente';

/**
 * INT-018 (boleta), INT-019 (factura) e INT-020 (comprobante según personería).
 * TBL-19/20/21 · BTN-28 Buscar · BTN-21 Emitir · vista previa (LBL-13, LBL-10, LBL-11, LBL-12)
 * · BTN-31 Confirmar Emisión · BTN-02 Cancelar · MSG-59 a MSG-66 y MSG-61/62.
 */

export type FlujoEmision = 'BOLETA' | 'FACTURA' | 'GENERAL';

interface Pendiente {
  tipo: string;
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
  numeroReferencial: string;
  fecha: string;
  transaccion: { tipo: string; id: number; referencia: string };
  cliente: { tipoDocumento: string; numeroDocumento: string; nombre: string };
  items: Array<{ descripcion: string; cantidad: number; importe: number }>;
  subtotal: number;
  igv: number;
  total: number;
}

export interface ResultadoEmision {
  codigo: string;
  mensaje: string;
  emitido: boolean;
  comprobanteId: number;
  numeroCompleto: string;
}

const CONFIG: Record<
  FlujoEmision,
  { titulo: string; endpoint: string; boton: string; placeholder: string; sinDatos: string; sinResultados: string }
> = {
  BOLETA: {
    titulo: 'Transacciones pendientes de boleta',
    endpoint: '/comprobantes/boletas',
    boton: 'Emitir boleta',
    placeholder: 'N.° de transacción, cliente o DNI',
    sinDatos: 'MSG-59: No existen transacciones pendientes de emisión de boleta para clientes personas naturales.',
    sinResultados: 'MSG-60: No se encontraron transacciones que coincidan con el criterio de búsqueda ingresado.',
  },
  FACTURA: {
    titulo: 'Transacciones pendientes de factura',
    endpoint: '/comprobantes/facturas',
    boton: 'Emitir factura',
    placeholder: 'N.° de transacción, razón social o RUC',
    sinDatos: 'MSG-63: No existen transacciones pendientes de emisión de factura para clientes con personería jurídica.',
    sinResultados: 'MSG-64: No se encontraron transacciones que coincidan con el criterio de búsqueda ingresado.',
  },
  GENERAL: {
    titulo: 'Transacciones aceptadas pendientes de comprobante',
    endpoint: '/comprobantes/generar',
    boton: 'Generar comprobante',
    placeholder: 'N.° de transacción, nombre o razón social',
    sinDatos: 'MSG-65: No existen transacciones con presupuesto aceptado o compra confirmada pendientes de emisión de comprobante.',
    sinResultados: 'MSG-66: No se encontraron transacciones que coincidan con el criterio de búsqueda ingresado.',
  },
};

const soles = (n: number) => `S/ ${n.toFixed(2)}`;
const TIPO: Record<string, string> = { VENTA_MOTO: 'Venta de moto', ORDEN_SERVICIO: 'Orden de servicio', VENTA_REPUESTO: 'Venta de repuestos' };

interface Props {
  flujo: FlujoEmision;
  /** Se avisa al shell para refrescar el listado general y ofrecer BTN-22. */
  alEmitir: (r: ResultadoEmision) => void;
}

export function PanelEmision({ flujo, alEmitir }: Props) {
  const cfg = CONFIG[flujo];
  const consultas = useQueryClient();
  const [texto, setTexto] = useState('');
  const [filtro, setFiltro] = useState('');
  const [seleccion, setSeleccion] = useState<Pendiente | null>(null);
  const [vista, setVista] = useState<VistaPrevia | null>(null);
  const [resultado, setResultado] = useState<ResultadoEmision | null>(null);

  const lista = useQuery({
    queryKey: ['comprobantes', 'pendientes', flujo, filtro],
    queryFn: async () => (await api.get<Pendiente[]>('/comprobantes/transacciones-pendientes', { params: { flujo, q: filtro || undefined } })).data,
  });

  const previa = useMutation({
    mutationFn: async (p: Pendiente) =>
      (await api.get<VistaPrevia>('/comprobantes/vista-previa', { params: { flujo, tipo: p.tipo, id: p.id } })).data,
    onSuccess: (v) => {
      setResultado(null);
      setVista(v);
    },
  });

  const emitir = useMutation({
    mutationFn: async (v: VistaPrevia) =>
      (await api.post<ResultadoEmision>(cfg.endpoint, { tipoTransaccion: v.transaccion.tipo, transaccionId: v.transaccion.id })).data,
    onSuccess: async (r) => {
      setResultado(r);
      setVista(null);
      setSeleccion(null);
      alEmitir(r);
      await consultas.invalidateQueries({ queryKey: ['comprobantes'] }); // actualiza la tabla sin la transacción
    },
  });

  const buscar = (e: FormEvent) => {
    e.preventDefault();
    setSeleccion(null);
    setFiltro(texto.trim());
  };

  const filas = lista.data ?? [];
  const falla = previa.error ?? emitir.error ?? lista.error;
  const error = falla ? leerErrorApi(falla) : null;

  return (
    <>
      {resultado && (
        <p className={`mensaje ${resultado.emitido ? 'exito' : 'error'}`}>
          <strong>{resultado.codigo}: </strong>
          {resultado.mensaje} ({resultado.numeroCompleto})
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
            N.° {vista.numeroReferencial} (referencial: el número definitivo se asigna al confirmar) ·{' '}
            {new Date(vista.fecha).toLocaleString('es-PE')} · {TIPO[vista.transaccion.tipo]} {vista.transaccion.referencia}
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
            <button onClick={() => emitir.mutate(vista)} disabled={emitir.isPending}>
              {emitir.isPending ? 'Enviando a SUNAT…' : 'Confirmar emisión'}
            </button>
          </div>
        </div>
      )}

      <div className="tarjeta">
        <div className="encabezado">
          <h3>{cfg.titulo}</h3>
          <form onSubmit={buscar} className="busqueda">
            <input aria-label="Búsqueda" placeholder={cfg.placeholder} value={texto} onChange={(e) => setTexto(e.target.value)} />
            <button type="submit" className="secundario">
              Buscar
            </button>
          </form>
        </div>
        <div className="tabla-scroll">
          <table>
            <thead>
              <tr>
                <th></th>
                <th>N.° transacción</th>
                <th>Tipo</th>
                <th>{flujo === 'FACTURA' ? 'Razón social' : 'Cliente'}</th>
                <th>{flujo === 'BOLETA' ? 'DNI' : flujo === 'FACTURA' ? 'RUC' : 'Personería'}</th>
                <th>Monto total</th>
                <th>Fecha</th>
              </tr>
            </thead>
            <tbody>
              {lista.isLoading ? (
                <tr>
                  <td colSpan={7} className="sutil">
                    Cargando…
                  </td>
                </tr>
              ) : filas.length === 0 ? (
                <tr>
                  <td colSpan={7} className="sutil">
                    {filtro ? cfg.sinResultados : cfg.sinDatos}
                  </td>
                </tr>
              ) : (
                filas.map((p) => {
                  const marcada = seleccion?.tipo === p.tipo && seleccion.id === p.id;
                  return (
                    <tr key={`${p.tipo}-${p.id}`} className={marcada ? 'seleccionada' : ''} onClick={() => setSeleccion(p)}>
                      <td>
                        <input type="radio" checked={marcada} onChange={() => setSeleccion(p)} aria-label={p.referencia} />
                      </td>
                      <td>{p.referencia}</td>
                      <td>{TIPO[p.tipo] ?? p.tipo}</td>
                      <td>{p.cliente}</td>
                      <td>
                        {flujo === 'GENERAL'
                          ? `${p.tipoDocumento === 'RUC' ? 'Jurídica' : 'Natural'} · ${p.documento}`
                          : p.documento}
                      </td>
                      <td>{soles(p.total)}</td>
                      <td>{new Date(p.fecha).toLocaleDateString('es-PE')}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <div className="acciones">
          <button disabled={!seleccion || !!vista || previa.isPending} onClick={() => seleccion && previa.mutate(seleccion)}>
            {cfg.boton}
          </button>
        </div>
      </div>
    </>
  );
}
