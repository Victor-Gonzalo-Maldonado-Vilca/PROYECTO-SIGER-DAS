import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api, leerErrorApi } from '../api/cliente';
import type { ResultadoEmision } from './PanelEmision';

/**
 * INT-022 Envío directo a SUNAT (TBL-23, BTN-33, BTN-34) e INT-021 Eliminación de comprobante
 * pendiente (TBL-22, BTN-04, MOD-04, LBL-14, BTN-32). MSG-61, MSG-67 a MSG-73.
 */

interface Fila {
  id: number;
  numeroInterno: string;
  tipo: 'BOLETA' | 'FACTURA';
  cliente: string;
  total: number;
  fecha: string;
  estado: 'BORRADOR' | 'LISTO';
  referenciaTransaccion: string;
}

interface VistaEnvio {
  id: number;
  tipo: 'BOLETA' | 'FACTURA';
  numeroCompleto: string;
  cliente: { tipoDocumento: string; numeroDocumento: string; nombre: string };
  subtotal: number;
  igv: number;
  total: number;
}

interface DatosEliminacion {
  id: number;
  tipo: string;
  numeroInterno: string;
  cliente: string;
}

const soles = (n: number) => `S/ ${n.toFixed(2)}`;
const NOMBRE_TIPO = { BOLETA: 'Boleta', FACTURA: 'Factura' } as const;

const TEXTOS = {
  envio: {
    titulo: 'Comprobantes listos para emisión',
    sinDatos: 'MSG-71: No existen comprobantes listos para envío a la plataforma de la SUNAT.',
    sinResultados: 'MSG-72: No se encontraron comprobantes que coincidan con el criterio de búsqueda ingresado.',
  },
  eliminar: {
    titulo: 'Comprobantes pendientes o en borrador',
    sinDatos: 'MSG-67: No existen comprobantes en estado Pendiente o Borrador disponibles para eliminación.',
    sinResultados: 'MSG-68: No se encontraron comprobantes que coincidan con el criterio de búsqueda ingresado.',
  },
} as const;

interface Props {
  modo: 'envio' | 'eliminar';
  alEmitir: (r: ResultadoEmision) => void;
}

export function PanelSinNumerar({ modo, alEmitir }: Props) {
  const textos = TEXTOS[modo];
  const consultas = useQueryClient();
  const [texto, setTexto] = useState('');
  const [filtro, setFiltro] = useState('');
  const [vistaEnvio, setVistaEnvio] = useState<VistaEnvio | null>(null);
  const [aEliminar, setAEliminar] = useState<DatosEliminacion | null>(null);
  const [aviso, setAviso] = useState<{ ok: boolean; codigo?: string; mensaje: string } | null>(null);

  const lista = useQuery({
    queryKey: ['comprobantes', 'sin-numerar', modo, filtro],
    queryFn: async () =>
      (await api.get<Fila[]>('/comprobantes/sin-numerar', { params: { solo: modo === 'envio' ? 'listos' : undefined, q: filtro || undefined } })).data,
  });
  const refrescar = () => consultas.invalidateQueries({ queryKey: ['comprobantes'] });

  // BTN-33 Enviar a SUNAT: vista de confirmación
  const prepararEnvio = useMutation({
    mutationFn: async (id: number) => (await api.get<VistaEnvio>(`/comprobantes/${id}/vista-envio`)).data,
    onSuccess: (v) => {
      setAviso(null);
      setVistaEnvio(v);
    },
  });
  // BTN-34 Confirmar Envío a SUNAT
  const enviar = useMutation({
    mutationFn: async (id: number) => (await api.post<ResultadoEmision>(`/comprobantes/${id}/enviar`)).data,
    onSuccess: async (r) => {
      setAviso({ ok: r.emitido, codigo: r.codigo, mensaje: r.mensaje });
      setVistaEnvio(null);
      alEmitir(r);
      await refrescar();
    },
  });
  // BTN-04 Eliminar: datos de LBL-14 en el modal
  const prepararEliminacion = useMutation({
    mutationFn: async (id: number) => (await api.get<DatosEliminacion>(`/comprobantes/${id}/eliminacion`)).data,
    onSuccess: (d) => {
      setAviso(null);
      setAEliminar(d);
    },
  });
  // BTN-32 Confirmar Eliminación
  const eliminar = useMutation({
    mutationFn: async (id: number) => (await api.delete<{ codigo: string; mensaje: string }>(`/comprobantes/${id}`)).data,
    onSuccess: async (r) => {
      setAviso({ ok: true, codigo: r.codigo, mensaje: r.mensaje });
      setAEliminar(null);
      await refrescar();
    },
    // MSG-69 se muestra dentro del modal y la lista se actualiza.
    onError: () => void refrescar(),
  });

  const buscar = (e: FormEvent) => {
    e.preventDefault();
    setFiltro(texto.trim());
  };

  const filas = lista.data ?? [];
  const falla = lista.error ?? prepararEnvio.error ?? enviar.error ?? prepararEliminacion.error;
  const error = falla ? leerErrorApi(falla) : null;
  const ocupado = prepararEnvio.isPending || prepararEliminacion.isPending;

  return (
    <>
      {aviso && (
        <p className={`mensaje ${aviso.ok ? 'exito' : 'error'}`}>
          {aviso.codigo && <strong>{aviso.codigo}: </strong>}
          {aviso.mensaje}
        </p>
      )}
      {error && (
        <p className="mensaje error">
          {error.codigo && <strong>{error.codigo}: </strong>}
          {error.mensaje}
        </p>
      )}

      {vistaEnvio && (
        <div className="tarjeta vista-previa">
          <h3>Confirmar envío a SUNAT</h3>
          <p>
            <strong>Tipo:</strong> {NOMBRE_TIPO[vistaEnvio.tipo]} · <strong>N.° interno:</strong> {vistaEnvio.numeroCompleto}
          </p>
          <p>
            <strong>Cliente:</strong> {vistaEnvio.cliente.nombre} — {vistaEnvio.cliente.tipoDocumento} {vistaEnvio.cliente.numeroDocumento}
          </p>
          <p>
            <strong>Monto total:</strong> {soles(vistaEnvio.total)}
            {vistaEnvio.tipo === 'FACTURA' && <span className="sutil"> (IGV {soles(vistaEnvio.igv)} incluido)</span>}
          </p>
          <div className="acciones">
            <button className="secundario" onClick={() => setVistaEnvio(null)} disabled={enviar.isPending}>
              Cancelar
            </button>
            <button onClick={() => enviar.mutate(vistaEnvio.id)} disabled={enviar.isPending}>
              {enviar.isPending ? 'Enviando a SUNAT…' : 'Confirmar envío a SUNAT'}
            </button>
          </div>
        </div>
      )}

      <div className="tarjeta">
        <div className="encabezado">
          <h3>{textos.titulo}</h3>
          <form onSubmit={buscar} className="busqueda">
            <input
              aria-label="Búsqueda"
              placeholder="N.° de comprobante o cliente"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
            />
            <button type="submit" className="secundario">
              Buscar
            </button>
          </form>
        </div>
        <div className="tabla-scroll">
          <table>
            <thead>
              <tr>
                <th>N.° comprobante</th>
                <th>Tipo</th>
                <th>Transacción</th>
                <th>Cliente</th>
                <th>Monto total</th>
                <th>{modo === 'envio' ? 'Fecha de generación' : 'Fecha de creación'}</th>
                <th></th>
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
                    {filtro ? textos.sinResultados : textos.sinDatos}
                  </td>
                </tr>
              ) : (
                filas.map((c) => (
                  <tr key={c.id}>
                    <td>{c.numeroInterno}</td>
                    <td>{NOMBRE_TIPO[c.tipo]}</td>
                    <td>{c.referenciaTransaccion}</td>
                    <td>{c.cliente}</td>
                    <td>{soles(c.total)}</td>
                    <td>{new Date(c.fecha).toLocaleDateString('es-PE')}</td>
                    <td>
                      {modo === 'envio' ? (
                        <button className="secundario" disabled={ocupado || !!vistaEnvio} onClick={() => prepararEnvio.mutate(c.id)}>
                          Enviar a SUNAT
                        </button>
                      ) : (
                        <button className="secundario" disabled={ocupado} onClick={() => prepararEliminacion.mutate(c.id)}>
                          Eliminar
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {aEliminar && (
        <div className="fondo-modal">
          <div className="modal" role="dialog" aria-label="Confirmación de eliminación">
            <h3>Eliminar comprobante</h3>
            <p>
              {NOMBRE_TIPO[aEliminar.tipo as 'BOLETA' | 'FACTURA']} {aEliminar.numeroInterno} · {aEliminar.cliente}
            </p>
            {eliminar.error && <p className="mensaje error">{leerErrorApi(eliminar.error).mensaje}</p>}
            <div className="acciones">
              <button className="secundario" disabled={eliminar.isPending} onClick={() => setAEliminar(null)}>
                {eliminar.error ? 'Cerrar' : 'Cancelar'}
              </button>
              {!eliminar.error && (
                <button disabled={eliminar.isPending} onClick={() => eliminar.mutate(aEliminar.id)}>
                  {eliminar.isPending ? 'Eliminando…' : 'Confirmar eliminación'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
