import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState, type FormEvent } from 'react';
import { api, leerErrorApi, type ErrorApi } from '../api/cliente';

/**
 * INT-076 / INT-077 / INT-078 — Historial, edición y eliminación de conformidades (ILA-0076 a ILA-0078).
 * INP-18 búsqueda · INP-19 / INP-20 rango · BTN-13 Buscar · BTN-16 Limpiar · TBL-11 listado
 * · LBL-06 total · BTN-05 Ver detalle · BTN-03 Editar · BTN-04 Eliminar · LBL-04 · MSG-06 a MSG-08.
 */

interface Fila {
  id: number;
  nroConformidad: string;
  fechaEmision: string;
  nroOrden: string;
  placa: string | null;
  cliente: string;
  kilometraje: number;
  precioTotal: number;
}

interface Detalle extends Fila {
  version: number;
  trabajosRealizados: string;
  insumosEmpleados: string;
  observaciones: string | null;
  usuario: string;
  eliminable: boolean;
}

interface Filtro {
  q: string;
  desde: string;
  hasta: string;
}

const VACIO: Filtro = { q: '', desde: '', hasta: '' };
const soles = (n: number) => `S/ ${n.toFixed(2)}`;
const MSG_06 = 'No se encontraron conformidades con los criterios ingresados.';

export default function HistorialConformidades() {
  const [borrador, setBorrador] = useState<Filtro>(VACIO);
  const [filtro, setFiltro] = useState<Filtro>(VACIO);
  const [detalleId, setDetalleId] = useState<number | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const consultas = useQueryClient();

  const lista = useQuery({
    queryKey: ['conformidades', 'registradas', filtro],
    queryFn: async () =>
      (await api.get<{ total: number; filas: Fila[] }>('/conformidades', { params: { q: filtro.q, desde: filtro.desde, hasta: filtro.hasta } })).data,
  });
  const filas = lista.data?.filas ?? [];
  const error: ErrorApi | null = lista.error ? leerErrorApi(lista.error) : null;
  const hayFiltro = filtro.q !== '' || filtro.desde !== '' || filtro.hasta !== '';

  // BTN-13 Buscar
  const buscar = (e: FormEvent) => {
    e.preventDefault();
    setFiltro(borrador);
  };
  // BTN-16 Limpiar filtro: restablece y recarga el listado general
  const limpiar = () => {
    setBorrador(VACIO);
    setFiltro(VACIO);
  };

  return (
    <div className="tarjeta">
      <h3>Historial de conformidades</h3>
      {aviso && <p className="mensaje exito">{aviso}</p>}

      <form className="rejilla" onSubmit={buscar} noValidate>
        <label>
          Orden, placa o cliente <span className="sutil">(INP-18)</span>
          <input value={borrador.q} onChange={(e) => setBorrador({ ...borrador, q: e.target.value })} />
        </label>
        <label className={error?.campo === 'desde' ? 'invalido' : ''}>
          Fecha inicio <span className="sutil">(INP-19)</span>
          <input type="date" value={borrador.desde} onChange={(e) => setBorrador({ ...borrador, desde: e.target.value })} />
        </label>
        <label className={error?.campo === 'hasta' ? 'invalido' : ''}>
          Fecha fin <span className="sutil">(INP-20)</span>
          <input type="date" value={borrador.hasta} onChange={(e) => setBorrador({ ...borrador, hasta: e.target.value })} />
        </label>
        <div className="acciones">
          <button type="submit">Buscar</button>
          <button type="button" className="secundario" onClick={limpiar}>
            Limpiar filtro
          </button>
        </div>
      </form>

      {error && <p className="mensaje error">{error.codigo && <strong>{error.codigo}: </strong>}{error.mensaje}</p>}
      {!error && !lista.isPending && <p className="sutil">Total de registros encontrados: {lista.data?.total ?? 0} (LBL-06)</p>}

      <div className="tabla-scroll">
        <table>
          <thead>
            <tr>
              <th>N.° conformidad</th>
              <th>Fecha de emisión</th>
              <th>Orden</th>
              <th>Placa</th>
              <th>Cliente</th>
              <th>Km</th>
              <th>Total</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filas.length === 0 ? (
              <tr>
                <td colSpan={8} className="sutil">
                  {lista.isPending ? 'Cargando…' : hayFiltro ? MSG_06 : 'Aún no hay conformidades.'}
                </td>
              </tr>
            ) : (
              filas.map((c) => (
                <tr key={c.id}>
                  <td>{c.nroConformidad}</td>
                  <td>{new Date(c.fechaEmision).toLocaleString('es-PE')}</td>
                  <td>{c.nroOrden}</td>
                  <td>{c.placa ?? '—'}</td>
                  <td>{c.cliente}</td>
                  <td>{c.kilometraje.toLocaleString('es-PE')}</td>
                  <td>{soles(c.precioTotal)}</td>
                  <td>
                    <button className="secundario" onClick={() => { setAviso(null); setDetalleId(c.id); }}>
                      Ver detalle
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {detalleId !== null && (
        <DetalleConformidad
          key={detalleId}
          id={detalleId}
          alCerrar={(mensaje) => {
            setDetalleId(null);
            if (mensaje) {
              setAviso(mensaje);
              void consultas.invalidateQueries({ queryKey: ['conformidades'] });
            }
          }}
        />
      )}
    </div>
  );
}

function DetalleConformidad({ id, alCerrar }: { id: number; alCerrar: (mensaje?: string) => void }) {
  const consultas = useQueryClient();
  const [editando, setEditando] = useState(false);
  const [kilometraje, setKilometraje] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [firmaUrl, setFirmaUrl] = useState<string | null>(null);
  const [confirmacion, setConfirmacion] = useState<string | null>(null);

  const detalle = useQuery({
    queryKey: ['conformidades', 'detalle', id],
    queryFn: async () => (await api.get<Detalle>(`/conformidades/${id}`)).data,
    gcTime: 0,
  });
  const d = detalle.data;

  // La firma se pide con el token de sesión, por eso se descarga como imagen y no con <img src>.
  useEffect(() => {
    let url: string | null = null;
    let vigente = true;
    api
      .get<Blob>(`/conformidades/${id}/firma`, { responseType: 'blob' })
      .then((r) => {
        if (!vigente) return;
        url = URL.createObjectURL(r.data);
        setFirmaUrl(url);
      })
      .catch(() => undefined);
    return () => {
      vigente = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [id]);

  // BTN-03 Editar: habilita solo kilometraje y observaciones
  const abrirEdicion = () => {
    if (!d) return;
    setKilometraje(String(d.kilometraje));
    setObservaciones(d.observaciones ?? '');
    setEditando(true);
  };

  // BTN-01 Guardar
  const guardar = useMutation({
    mutationFn: async () =>
      (await api.put<{ mensaje: string }>(`/conformidades/${id}`, { version: d?.version, kilometraje: kilometraje === '' ? undefined : Number(kilometraje), observaciones })).data,
    onSuccess: async (r) => {
      setEditando(false);
      await consultas.invalidateQueries({ queryKey: ['conformidades'] });
      alCerrar(r.mensaje); // LBL-01
    },
  });

  // BTN-04 Eliminar: pide LBL-04 al servidor (o MSG-08 si hay comprobante vinculado)
  const pedirEliminacion = useMutation({
    mutationFn: async () => (await api.get<{ advertencia: string }>(`/conformidades/${id}/eliminacion`)).data,
    onSuccess: (r) => setConfirmacion(r.advertencia),
  });
  const eliminar = useMutation({
    mutationFn: async () => (await api.delete<{ mensaje: string }>(`/conformidades/${id}`)).data,
    onSuccess: (r) => alCerrar(r.mensaje),
    onError: () => setConfirmacion(null),
  });

  const fallo = guardar.error ?? pedirEliminacion.error ?? eliminar.error ?? detalle.error;
  const error: ErrorApi | null = fallo ? leerErrorApi(fallo) : null;
  const ocupado = guardar.isPending || eliminar.isPending;

  if (!d) {
    return (
      <div className="tarjeta">
        {error ? <p className="mensaje error">{error.mensaje}</p> : <p className="sutil">Cargando la conformidad…</p>}
        <button className="secundario" onClick={() => alCerrar()}>Volver</button>
      </div>
    );
  }

  return (
    <div className="tarjeta">
      <div className="encabezado">
        <h4>Conformidad {d.nroConformidad}</h4>
        <span className="sutil">
          Orden {d.nroOrden} · {d.cliente} · {d.placa ?? 'sin placa'} · {new Date(d.fechaEmision).toLocaleString('es-PE')} · {d.usuario}
        </span>
      </div>

      <p><strong>Trabajos realizados:</strong> {d.trabajosRealizados}</p>
      <p><strong>Insumos empleados:</strong> {d.insumosEmpleados}</p>
      <p><strong>Precio total:</strong> {soles(d.precioTotal)}</p>

      <div className="rejilla">
        <label className={error?.campo === 'kilometraje' ? 'invalido' : ''}>
          Kilometraje
          <input type="number" min={0} step={1} value={editando ? kilometraje : d.kilometraje} disabled={!editando || ocupado} onChange={(e) => setKilometraje(e.target.value)} />
        </label>
      </div>
      <label className={`ancho ${error?.campo === 'observaciones' ? 'invalido' : ''}`}>
        Observaciones <span className="sutil">(INP-94)</span>
        <textarea rows={2} maxLength={500} value={editando ? observaciones : (d.observaciones ?? '')} disabled={!editando || ocupado} onChange={(e) => setObservaciones(e.target.value)} />
      </label>

      <div>
        <strong>Firma del cliente</strong>
        <div>{firmaUrl ? <img src={firmaUrl} alt="Firma del cliente" style={{ maxWidth: 320, border: '1px solid #ccc', background: '#fff' }} /> : <span className="sutil">Cargando firma…</span>}</div>
      </div>

      {confirmacion && (
        <p className="mensaje error" role="alert">
          <strong>LBL-04: </strong>
          {confirmacion}
        </p>
      )}
      {error && (
        <p className="mensaje error">
          {error.codigo && <strong>{error.codigo}: </strong>}
          {error.mensaje}
        </p>
      )}

      <div className="acciones">
        {editando ? (
          <>
            <button type="button" className="secundario" onClick={() => { setEditando(false); guardar.reset(); }} disabled={ocupado}>
              Cancelar
            </button>
            <button type="button" onClick={() => guardar.mutate()} disabled={ocupado}>
              {guardar.isPending ? 'Guardando…' : 'Guardar'}
            </button>
          </>
        ) : confirmacion ? (
          <>
            <button type="button" className="secundario" onClick={() => setConfirmacion(null)} disabled={ocupado}>
              Cancelar
            </button>
            <button type="button" onClick={() => eliminar.mutate()} disabled={ocupado}>
              {eliminar.isPending ? 'Eliminando…' : 'Confirmar eliminación'}
            </button>
          </>
        ) : (
          <>
            <button type="button" className="secundario" onClick={() => alCerrar()}>
              Cerrar
            </button>
            <button type="button" className="secundario" onClick={abrirEdicion}>
              Editar
            </button>
            <button type="button" className="secundario" onClick={() => pedirEliminacion.mutate()} disabled={pedirEliminacion.isPending}>
              Eliminar
            </button>
          </>
        )}
      </div>
    </div>
  );
}
