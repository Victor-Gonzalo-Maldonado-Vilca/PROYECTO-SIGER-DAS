import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState, type FormEvent } from 'react';
import { api, leerErrorApi, type ErrorApi } from '../api/cliente';
import { Alerta } from '@/componentes/Alerta';
import { Campo } from '@/componentes/Campo';
import { TablaDatos } from '@/componentes/TablaDatos';
import { Button } from '@/componentes/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/componentes/ui/card';
import { Input } from '@/componentes/ui/input';
import { Textarea } from '@/componentes/ui/textarea';
import { TableCell, TableRow } from '@/componentes/ui/table';
import { ClipboardCheckIcon } from 'lucide-react';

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
const textoError = (e: ErrorApi) => (e.codigo ? `${e.codigo}: ${e.mensaje}` : e.mensaje);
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

  const errorDe = (nombre: string) => (error?.campo === nombre ? textoError(error) : undefined);
  const errorEnCampo = error?.campo === 'desde' || error?.campo === 'hasta';

  return (
    <>
      <Card>
        <CardHeader>
          <h2 className="text-base font-semibold">Historial de conformidades</h2>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {aviso && <Alerta tono="exito">{aviso}</Alerta>}

          <form className="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-3" onSubmit={buscar} noValidate>
            <Campo id="historial-q" etiqueta="Orden, placa o cliente (INP-18)">
              <Input value={borrador.q} onChange={(e) => setBorrador({ ...borrador, q: e.target.value })} />
            </Campo>
            <Campo id="historial-desde" etiqueta="Fecha inicio (INP-19)" error={errorDe('desde')}>
              <Input type="date" value={borrador.desde} onChange={(e) => setBorrador({ ...borrador, desde: e.target.value })} />
            </Campo>
            <Campo id="historial-hasta" etiqueta="Fecha fin (INP-20)" error={errorDe('hasta')}>
              <Input type="date" value={borrador.hasta} onChange={(e) => setBorrador({ ...borrador, hasta: e.target.value })} />
            </Campo>
            <div className="flex flex-wrap justify-end gap-2 sm:col-span-2 lg:col-span-3">
              <Button type="button" variant="secondary" onClick={limpiar}>
                Limpiar filtro
              </Button>
              <Button type="submit">Buscar</Button>
            </div>
          </form>

          {error && !errorEnCampo && (
            <Alerta tono="error">
              {error.codigo && <strong>{error.codigo}: </strong>}
              {error.mensaje}
            </Alerta>
          )}
          {!error && !lista.isPending && <p className="text-sm text-muted-foreground">Total de registros encontrados: {lista.data?.total ?? 0} (LBL-06)</p>}

          <TablaDatos
            columnas={['N.° conformidad', 'Fecha de emisión', 'Orden', 'Placa', 'Cliente', 'Km', 'Total', '']}
            filas={filas.length}
            cargando={lista.isPending}
            vacio={{ titulo: hayFiltro ? MSG_06 : 'Aún no hay conformidades.', icono: ClipboardCheckIcon }}
          >
            {filas.map((c) => (
              <TableRow key={c.id}>
                <TableCell>{c.nroConformidad}</TableCell>
                <TableCell>{new Date(c.fechaEmision).toLocaleString('es-PE')}</TableCell>
                <TableCell>{c.nroOrden}</TableCell>
                <TableCell>{c.placa ?? '—'}</TableCell>
                <TableCell>{c.cliente}</TableCell>
                <TableCell>{c.kilometraje.toLocaleString('es-PE')}</TableCell>
                <TableCell>{soles(c.precioTotal)}</TableCell>
                <TableCell>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setAviso(null);
                      setDetalleId(c.id);
                    }}
                  >
                    Ver detalle
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TablaDatos>
        </CardContent>
      </Card>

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
    </>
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
      <Card>
        <CardContent className="flex flex-col gap-3">
          {error ? <Alerta tono="error">{error.mensaje}</Alerta> : <p className="text-sm text-muted-foreground">Cargando la conformidad…</p>}
          <div>
            <Button variant="secondary" onClick={() => alCerrar()}>
              Volver
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const errorDe = (nombre: string) => (error?.campo === nombre ? textoError(error) : undefined);
  const errorEnCampo = error?.campo === 'kilometraje' || error?.campo === 'observaciones';

  return (
    <Card>
      <CardHeader>
        <h2 className="text-base font-semibold">Conformidad {d.nroConformidad}</h2>
        <span className="text-sm text-muted-foreground">
          Orden {d.nroOrden} · {d.cliente} · {d.placa ?? 'sin placa'} · {new Date(d.fechaEmision).toLocaleString('es-PE')} · {d.usuario}
        </span>
      </CardHeader>

      <CardContent className="flex flex-col gap-4">
        <p>
          <strong>Trabajos realizados:</strong> {d.trabajosRealizados}
        </p>
        <p>
          <strong>Insumos empleados:</strong> {d.insumosEmpleados}
        </p>
        <p>
          <strong>Precio total:</strong> {soles(d.precioTotal)}
        </p>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Campo id="detalle-kilometraje" etiqueta="Kilometraje" error={errorDe('kilometraje')}>
            <Input type="number" min={0} step={1} value={editando ? kilometraje : d.kilometraje} disabled={!editando || ocupado} onChange={(e) => setKilometraje(e.target.value)} />
          </Campo>
        </div>
        <Campo id="detalle-observaciones" etiqueta="Observaciones (INP-94)" error={errorDe('observaciones')}>
          <Textarea rows={2} maxLength={500} value={editando ? observaciones : (d.observaciones ?? '')} disabled={!editando || ocupado} onChange={(e) => setObservaciones(e.target.value)} />
        </Campo>

        <div className="flex flex-col gap-2">
          <strong className="text-sm font-medium">Firma del cliente</strong>
          <div>
            {firmaUrl ? (
              <img src={firmaUrl} alt="Firma del cliente" className="max-w-xs rounded-lg border bg-white" />
            ) : (
              <span className="text-sm text-muted-foreground">Cargando firma…</span>
            )}
          </div>
        </div>

        {confirmacion && (
          <Alerta tono="error">
            <strong>LBL-04: </strong>
            {confirmacion}
          </Alerta>
        )}
        {error && !errorEnCampo && (
          <Alerta tono="error">
            {error.codigo && <strong>{error.codigo}: </strong>}
            {error.mensaje}
          </Alerta>
        )}
      </CardContent>

      <CardFooter>
        {editando ? (
          <>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setEditando(false);
                guardar.reset();
              }}
              disabled={ocupado}
            >
              Cancelar
            </Button>
            <Button type="button" onClick={() => guardar.mutate()} disabled={ocupado}>
              {guardar.isPending ? 'Guardando…' : 'Guardar'}
            </Button>
          </>
        ) : confirmacion ? (
          <>
            <Button type="button" variant="secondary" onClick={() => setConfirmacion(null)} disabled={ocupado}>
              Cancelar
            </Button>
            <Button type="button" variant="destructive" onClick={() => eliminar.mutate()} disabled={ocupado}>
              {eliminar.isPending ? 'Eliminando…' : 'Confirmar eliminación'}
            </Button>
          </>
        ) : (
          <>
            <Button type="button" variant="secondary" onClick={() => alCerrar()}>
              Cerrar
            </Button>
            <Button type="button" variant="secondary" onClick={abrirEdicion}>
              Editar
            </Button>
            <Button type="button" variant="destructive" onClick={() => pedirEliminacion.mutate()} disabled={pedirEliminacion.isPending}>
              Eliminar
            </Button>
          </>
        )}
      </CardFooter>
    </Card>
  );
}
