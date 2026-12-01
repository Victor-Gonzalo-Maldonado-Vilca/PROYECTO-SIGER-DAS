import { useCallback, useEffect, useState } from 'react';
import { api, leerErrorApi, type ErrorApi } from '../api/cliente';
import { PanelEmision, type ResultadoEmision } from '../componentes/PanelEmision';
import { PanelSinNumerar } from '../componentes/PanelSinNumerar';
import type { Usuario } from '../tipos';

/**
 * MOD-08 Gestión de Comprobantes de Pago (EDU-0005): una pestaña por pantalla.
 * INT-018 Boleta · INT-019 Factura · INT-020 Generar · INT-022 Envío SUNAT · INT-021 Pendientes.
 * Debajo, el listado de comprobantes con su estado de envío y BTN-22 Imprimir o Descargar.
 */

type Pestana = 'BOLETA' | 'FACTURA' | 'GENERAL' | 'ENVIO' | 'PENDIENTES';

const PESTANAS: ReadonlyArray<{ clave: Pestana; titulo: string }> = [
  { clave: 'BOLETA', titulo: 'Boleta' },
  { clave: 'FACTURA', titulo: 'Factura' },
  { clave: 'GENERAL', titulo: 'Generar' },
  { clave: 'ENVIO', titulo: 'Envío SUNAT' },
  { clave: 'PENDIENTES', titulo: 'Pendientes' },
];

interface FilaComprobante {
  id: number;
  numeroCompleto: string;
  fechaEmision: string;
  cliente: string;
  total: number;
  estado: 'BORRADOR' | 'LISTO' | 'GENERADO' | 'EMITIDO' | 'RECHAZADO';
  estadoEnvio: string | null;
  intentos: number;
  ultimoError: string | null;
  referenciaTransaccion: string;
}

interface Documento {
  tipo: 'BOLETA' | 'FACTURA';
  numeroCompleto: string;
  fechaEmision: string;
  estado: string;
  emisor: { ruc: string; razonSocial: string; direccionFiscal: string };
  cliente: { tipoDocumento: string; numeroDocumento: string; nombre: string };
  items: Array<{ descripcion: string; cantidad: number; importe: number }>;
  subtotal: number;
  igv: number;
  total: number;
  codigoRespuesta: string | null;
  descripcionRespuesta: string | null;
}

const soles = (n: number) => `S/ ${n.toFixed(2)}`;
const ENVIO: Record<string, string> = {
  PENDIENTE: 'Pendiente',
  EN_PROCESO: 'En proceso',
  CONFIRMADO: 'Confirmado',
  RECHAZADO: 'Rechazado',
  POR_CONCILIAR: 'Por conciliar',
  REVISION_REQUERIDA: 'Revisión requerida',
};
const REINTENTABLE = ['PENDIENTE', 'POR_CONCILIAR'];

export default function Comprobantes({ usuario }: { usuario: Usuario }) {
  const [pestana, setPestana] = useState<Pestana>('BOLETA');
  const [error, setError] = useState<ErrorApi | null>(null);
  const [comprobantes, setComprobantes] = useState<FilaComprobante[]>([]);
  const [documento, setDocumento] = useState<Documento | null>(null);
  const [modoSunat, setModoSunat] = useState<{ modo: string; modos: string[] } | null>(null);

  const cargarComprobantes = useCallback(async () => {
    setComprobantes((await api.get<FilaComprobante[]>('/comprobantes')).data);
  }, []);

  useEffect(() => {
    cargarComprobantes().catch((e) => setError(leerErrorApi(e)));
    // Solo desarrollo: panel de la SUNAT simulada (si el perfil puede verlo).
    api
      .get('/dev/sunat-simulado')
      .then((r) => setModoSunat(r.data))
      .catch(() => setModoSunat(null));
    // Refresca el estado de envío: el job puede confirmar comprobantes en segundo plano.
    const t = setInterval(() => {
      cargarComprobantes().catch(() => {});
    }, 10000);
    return () => clearInterval(t);
  }, [cargarComprobantes, usuario.id]);

  const reintentar = async (id: number) => {
    setError(null);
    try {
      await api.post(`/comprobantes/${id}/reintentar`);
    } catch (err) {
      setError(leerErrorApi(err));
    }
    await cargarComprobantes();
  };

  // BTN-22 Imprimir o Descargar
  const verDocumento = async (id: number) => {
    try {
      setDocumento((await api.get<Documento>(`/comprobantes/${id}`)).data);
    } catch (err) {
      setError(leerErrorApi(err));
    }
  };


  const cambiarModoSunat = async (modo: string) => {
    const r = await api.put('/dev/sunat-simulado', { modo });
    setModoSunat((m) => (m ? { ...m, modo: r.data.modo } : m));
  };

  return (
    <section>
      <div className="encabezado">
        <h2>Comprobantes de pago</h2>
        {modoSunat && (
          <label className="sunat-dev">
            SUNAT simulada (desarrollo)
            <select value={modoSunat.modo} onChange={(e) => void cambiarModoSunat(e.target.value)}>
              {modoSunat.modos.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
        )}
      </div>

      <div className="pestanas-internas">
        {PESTANAS.map((p) => (
          <button key={p.clave} className={pestana === p.clave ? '' : 'secundario'} onClick={() => setPestana(p.clave)}>
            {p.titulo}
          </button>
        ))}
      </div>

      {error && (
        <p className="mensaje error">
          {error.codigo && <strong>{error.codigo}: </strong>}
          {error.mensaje}
        </p>
      )}

      {pestana === 'BOLETA' && <PanelEmision flujo="BOLETA" alEmitir={() => void cargarComprobantes()} />}
      {pestana === 'FACTURA' && <PanelEmision flujo="FACTURA" alEmitir={() => void cargarComprobantes()} />}
      {pestana === 'GENERAL' && <PanelEmision flujo="GENERAL" alEmitir={() => void cargarComprobantes()} />}
      {pestana === 'ENVIO' && <PanelSinNumerar modo="envio" alEmitir={() => void cargarComprobantes()} />}
      {pestana === 'PENDIENTES' && <PanelSinNumerar modo="eliminar" alEmitir={() => void cargarComprobantes()} />}

      {/* Comprobantes y estado de envío a SUNAT */}
      <div className="tarjeta">
        <h3>Comprobantes</h3>
        <div className="tabla-scroll">
          <table>
            <thead>
              <tr>
                <th>N.° comprobante</th>
                <th>Fecha</th>
                <th>Transacción</th>
                <th>Cliente</th>
                <th>Total</th>
                <th>Estado</th>
                <th>Envío SUNAT</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {comprobantes.length === 0 ? (
                <tr>
                  <td colSpan={8} className="sutil">
                    Aún no hay comprobantes.
                  </td>
                </tr>
              ) : (
                comprobantes.map((c) => (
                  <tr key={c.id}>
                    <td>{c.numeroCompleto}</td>
                    <td>{new Date(c.fechaEmision).toLocaleString('es-PE')}</td>
                    <td>{c.referenciaTransaccion}</td>
                    <td>{c.cliente}</td>
                    <td>{soles(c.total)}</td>
                    <td>
                      <span className={`estado ${c.estado}`}>{c.estado}</span>
                    </td>
                    <td title={c.ultimoError ?? ''}>
                      {c.estadoEnvio ? ENVIO[c.estadoEnvio] ?? c.estadoEnvio : '—'}
                      {c.intentos > 0 && <span className="sutil"> · {c.intentos} int.</span>}
                    </td>
                    <td>
                      {c.estado === 'EMITIDO' && (
                        <button className="secundario" onClick={() => void verDocumento(c.id)}>
                          Imprimir
                        </button>
                      )}
                      {c.estadoEnvio && REINTENTABLE.includes(c.estadoEnvio) && (
                        <button className="secundario" onClick={() => void reintentar(c.id)}>
                          Reintentar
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

      {/* BTN-22: representación imprimible */}
      {documento && (
        <div className="fondo-modal" onClick={() => setDocumento(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <article className="documento-imprimible">
              <header>
                <div>
                  <strong>{documento.emisor.razonSocial}</strong>
                  <p>{documento.emisor.direccionFiscal}</p>
                </div>
                <div className="recuadro">
                  <p>RUC {documento.emisor.ruc}</p>
                  <p>
                    <strong>{documento.tipo === 'FACTURA' ? 'FACTURA ELECTRÓNICA' : 'BOLETA DE VENTA ELECTRÓNICA'}</strong>
                  </p>
                  <p>{documento.numeroCompleto}</p>
                </div>
              </header>
              <p>
                <strong>Fecha de emisión:</strong> {new Date(documento.fechaEmision).toLocaleString('es-PE')}
              </p>
              <p>
                <strong>Cliente:</strong> {documento.cliente.nombre} — {documento.cliente.tipoDocumento}{' '}
                {documento.cliente.numeroDocumento}
              </p>
              <table>
                <thead>
                  <tr>
                    <th>Cant.</th>
                    <th>Descripción</th>
                    <th>Importe</th>
                  </tr>
                </thead>
                <tbody>
                  {documento.items.map((i, k) => (
                    <tr key={k}>
                      <td>{i.cantidad}</td>
                      <td className="ajustar">{i.descripcion}</td>
                      <td>{soles(i.importe)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={2}>Op. gravada</td>
                    <td>{soles(documento.subtotal)}</td>
                  </tr>
                  <tr>
                    <td colSpan={2}>IGV (18 %)</td>
                    <td>{soles(documento.igv)}</td>
                  </tr>
                  <tr>
                    <th colSpan={2}>Importe total</th>
                    <th>{soles(documento.total)}</th>
                  </tr>
                </tfoot>
              </table>
              <p className="sutil">
                {documento.descripcionRespuesta} {documento.codigoRespuesta && `(código ${documento.codigoRespuesta})`}
              </p>
            </article>
            <div className="acciones no-imprimir">
              <button className="secundario" onClick={() => setDocumento(null)}>
                Cerrar
              </button>
              <button onClick={() => window.print()}>Imprimir / Guardar PDF</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
