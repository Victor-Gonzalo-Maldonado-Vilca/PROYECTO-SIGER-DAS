import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { api, leerErrorApi, type ErrorApi } from '../api/cliente';
import { Alerta } from '@/componentes/Alerta';
import { Campo } from '@/componentes/Campo';
import { Dialogo } from '@/componentes/Dialogo';
import { DialogoConfirmacion } from '@/componentes/DialogoConfirmacion';
import { DialogoDetalle } from '@/componentes/DialogoDetalle';
import { DialogoFormulario } from '@/componentes/DialogoFormulario';
import { MenuAcciones } from '@/componentes/MenuAcciones';
import { TablaDatos } from '@/componentes/TablaDatos';
import { BotonBuscar, BotonLimpiarFiltros } from '@/componentes/BotonesFiltro';
import { Button } from '@/componentes/ui/button';
import { Card, CardContent, CardHeader } from '@/componentes/ui/card';
import { Input } from '@/componentes/ui/input';
import { Textarea } from '@/componentes/ui/textarea';
import { TableCell, TableRow } from '@/componentes/ui/table';
import { ClipboardCheckIcon, EyeIcon, PencilIcon, Trash2Icon } from 'lucide-react';
import { soles } from '@/lib/formato';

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

type Modo = 'ver' | 'editar' | 'eliminar';

const VACIO: Filtro = { q: '', desde: '', hasta: '' };
const textoError = (e: ErrorApi) => e.mensaje;
// Solo el listado y las órdenes aptas se refrescan; el detalle abierto se descarta al cerrar.
const refrescable = (q: { queryKey: readonly unknown[] }) => q.queryKey[1] === 'registradas' || q.queryKey[1] === 'ordenes-aptas';
const MSG_06 = 'No se encontraron conformidades con los criterios ingresados.';

export default function HistorialConformidades() {
  const [borrador, setBorrador] = useState<Filtro>(VACIO);
  const [filtro, setFiltro] = useState<Filtro>(VACIO);
  const [abierta, setAbierta] = useState<{ modo: Modo; fila: Fila } | null>(null);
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
          <form className="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-3" onSubmit={buscar} noValidate>
            <Campo id="historial-q" etiqueta="Orden, placa o cliente">
              <Input value={borrador.q} onChange={(e) => setBorrador({ ...borrador, q: e.target.value })} />
            </Campo>
            <Campo id="historial-desde" etiqueta="Fecha inicio" error={errorDe('desde')}>
              <Input type="date" value={borrador.desde} onChange={(e) => setBorrador({ ...borrador, desde: e.target.value })} />
            </Campo>
            <Campo id="historial-hasta" etiqueta="Fecha fin" error={errorDe('hasta')}>
              <Input type="date" value={borrador.hasta} onChange={(e) => setBorrador({ ...borrador, hasta: e.target.value })} />
            </Campo>
            <div className="flex flex-wrap justify-end gap-2 sm:col-span-2 lg:col-span-3">
              <BotonBuscar />
              <BotonLimpiarFiltros onClick={limpiar} />
            </div>
          </form>

          {error && !errorEnCampo && (
            <Alerta tono="error">
              {error.mensaje}
            </Alerta>
          )}
          {!error && !lista.isPending && <p className="text-sm text-muted-foreground">Total de registros encontrados: {lista.data?.total ?? 0}</p>}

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
                <TableCell className="text-right">
                  <MenuAcciones
                    etiqueta={`Acciones de ${c.nroConformidad}`}
                    acciones={[
                      // BTN-05 Ver detalle
                      { etiqueta: 'Ver detalle', icono: EyeIcon, alSeleccionar: () => setAbierta({ modo: 'ver', fila: c }) },
                      // BTN-03 Editar
                      { etiqueta: 'Editar', icono: PencilIcon, alSeleccionar: () => setAbierta({ modo: 'editar', fila: c }) },
                      // BTN-04 Eliminar
                      { etiqueta: 'Eliminar', icono: Trash2Icon, destructiva: true, alSeleccionar: () => setAbierta({ modo: 'eliminar', fila: c }) },
                    ]}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TablaDatos>
        </CardContent>
      </Card>

      {abierta?.modo === 'ver' && <VerConformidad key={abierta.fila.id} fila={abierta.fila} alCerrar={() => setAbierta(null)} />}
      {abierta?.modo === 'editar' && <EditarConformidad key={abierta.fila.id} fila={abierta.fila} alCerrar={() => setAbierta(null)} />}
      {abierta?.modo === 'eliminar' && <EliminarConformidad key={abierta.fila.id} fila={abierta.fila} alCerrar={() => setAbierta(null)} />}
    </>
  );
}

const subtituloFila = (d: Detalle) =>
  `Orden ${d.nroOrden} · ${d.cliente} · ${d.placa ?? 'sin placa'} · ${new Date(d.fechaEmision).toLocaleString('es-PE')} · ${d.usuario}`;

function useDetalle(id: number) {
  return useQuery({
    queryKey: ['conformidades', 'detalle', id],
    queryFn: async () => (await api.get<Detalle>(`/conformidades/${id}`)).data,
    gcTime: 0,
  });
}

// Estado de carga o de error al abrir un diálogo que depende de una consulta.
function DialogoEspera({ titulo, error, alCerrar }: { titulo: string; error: ErrorApi | null; alCerrar: () => void }) {
  return (
    <Dialogo
      icono={ClipboardCheckIcon}
      titulo={titulo}
      alCerrar={alCerrar}
      pie={
        <Button variant="secondary" onClick={alCerrar}>
          Volver
        </Button>
      }
    >
      {error ? <Alerta tono="error">{error.mensaje}</Alerta> : <p className="text-sm text-muted-foreground">Cargando la conformidad…</p>}
    </Dialogo>
  );
}

// BTN-05 Ver detalle: solo lectura
function VerConformidad({ fila, alCerrar }: { fila: Fila; alCerrar: () => void }) {
  const detalle = useDetalle(fila.id);
  const d = detalle.data;
  const [firmaUrl, setFirmaUrl] = useState<string | null>(null);

  // La firma se pide con el token de sesión, por eso se descarga como imagen y no con <img src>.
  useEffect(() => {
    let url: string | null = null;
    let vigente = true;
    api
      .get<Blob>(`/conformidades/${fila.id}/firma`, { responseType: 'blob' })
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
  }, [fila.id]);

  if (!d) return <DialogoEspera titulo={`Conformidad ${fila.nroConformidad}`} error={detalle.error ? leerErrorApi(detalle.error) : null} alCerrar={alCerrar} />;

  return (
    <DialogoDetalle
      icono={ClipboardCheckIcon}
      titulo={`Conformidad ${d.nroConformidad}`}
      subtitulo={`Emitida el ${new Date(d.fechaEmision).toLocaleString('es-PE')}`}
      ancho="amplio"
      alCerrar={alCerrar}
      secciones={[
        {
          titulo: 'Orden y cliente',
          campos: [
            { etiqueta: 'Orden', valor: d.nroOrden },
            { etiqueta: 'Cliente', valor: d.cliente },
            { etiqueta: 'Placa', valor: d.placa },
            { etiqueta: 'Registrada por', valor: d.usuario },
          ],
        },
        {
          titulo: 'Servicio',
          campos: [
            { etiqueta: 'Trabajos realizados', valor: d.trabajosRealizados, completo: true },
            { etiqueta: 'Insumos empleados', valor: d.insumosEmpleados, completo: true },
            { etiqueta: 'Precio total', valor: soles(d.precioTotal) },
            { etiqueta: 'Kilometraje', valor: d.kilometraje.toLocaleString('es-PE') },
            { etiqueta: 'Observaciones', valor: d.observaciones, completo: true },
          ],
        },
      ]}
    >
      <section className="flex flex-col gap-2 border-t pt-4">
        <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Firma del cliente</h3>
        {firmaUrl ? (
          <img src={firmaUrl} alt="Firma del cliente" className="max-w-xs rounded-lg border bg-white" />
        ) : (
          <span className="text-sm text-muted-foreground">Cargando firma…</span>
        )}
      </section>
    </DialogoDetalle>
  );
}

// BTN-03 Editar: habilita solo kilometraje y observaciones
function EditarConformidad({ fila, alCerrar }: { fila: Fila; alCerrar: () => void }) {
  const consultas = useQueryClient();
  const detalle = useDetalle(fila.id);
  const d = detalle.data;
  const [kilometraje, setKilometraje] = useState('');
  const [observaciones, setObservaciones] = useState('');

  // Los valores del formulario parten del registro una sola vez, al llegar el detalle.
  useEffect(() => {
    if (!d) return;
    setKilometraje(String(d.kilometraje));
    setObservaciones(d.observaciones ?? '');
  }, [d]);

  // BTN-01 Guardar
  const guardar = useMutation({
    mutationFn: async () =>
      (await api.put<{ mensaje: string }>(`/conformidades/${fila.id}`, { version: d?.version, kilometraje: kilometraje === '' ? undefined : Number(kilometraje), observaciones })).data,
    onSuccess: async (r) => {
      toast.success(r.mensaje); // LBL-01
      await consultas.invalidateQueries({ queryKey: ['conformidades'], predicate: refrescable });
      alCerrar();
    },
  });

  const fallo = guardar.error ?? detalle.error;
  const error: ErrorApi | null = fallo ? leerErrorApi(fallo) : null;
  if (!d) return <DialogoEspera titulo={`Editar conformidad ${fila.nroConformidad}`} error={error} alCerrar={alCerrar} />;

  const errorDe = (nombre: string) => (error?.campo === nombre ? textoError(error) : undefined);
  const errorEnCampo = error?.campo === 'kilometraje' || error?.campo === 'observaciones';

  return (
    <DialogoFormulario
      icono={PencilIcon}
      titulo={`Editar conformidad ${d.nroConformidad}`}
      descripcion={subtituloFila(d)}
      alCerrar={alCerrar}
      alEnviar={() => guardar.mutate()}
      enviando={guardar.isPending}
      error={error && !errorEnCampo ? error.mensaje : null}
    >
      <Campo id="detalle-kilometraje" etiqueta="Kilometraje" error={errorDe('kilometraje')}>
        <Input type="number" min={0} step={1} value={kilometraje} onChange={(e) => setKilometraje(e.target.value)} />
      </Campo>
      <Campo id="detalle-observaciones" etiqueta="Observaciones" error={errorDe('observaciones')}>
        <Textarea rows={2} maxLength={500} value={observaciones} onChange={(e) => setObservaciones(e.target.value)} />
      </Campo>
    </DialogoFormulario>
  );
}

// BTN-04 Eliminar: el servidor entrega LBL-04, o MSG-08 si hay comprobante vinculado
function EliminarConformidad({ fila, alCerrar }: { fila: Fila; alCerrar: () => void }) {
  const consultas = useQueryClient();
  const titulo = `Eliminar conformidad ${fila.nroConformidad}`;
  const aviso = useQuery({
    queryKey: ['conformidades', 'eliminacion', fila.id],
    queryFn: async () => (await api.get<{ advertencia: string }>(`/conformidades/${fila.id}/eliminacion`)).data,
    gcTime: 0,
  });
  const eliminar = useMutation({
    mutationFn: async () => (await api.delete<{ mensaje: string }>(`/conformidades/${fila.id}`)).data,
    onSuccess: async (r) => {
      toast.success(r.mensaje);
      await consultas.invalidateQueries({ queryKey: ['conformidades'], predicate: refrescable });
      alCerrar();
    },
  });

  const fallo = eliminar.error ?? aviso.error;
  const error: ErrorApi | null = fallo ? leerErrorApi(fallo) : null;
  if (!aviso.data) return <DialogoEspera titulo={titulo} error={error} alCerrar={alCerrar} />;

  return (
    <DialogoConfirmacion
      titulo={titulo}
      descripcion={aviso.data.advertencia}
      procesando={eliminar.isPending}
      error={error?.mensaje}
      alConfirmar={() => eliminar.mutate()}
      alCerrar={alCerrar}
    />
  );
}
