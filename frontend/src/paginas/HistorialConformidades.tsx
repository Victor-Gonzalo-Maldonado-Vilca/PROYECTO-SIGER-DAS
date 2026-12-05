import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState, type FormEvent } from 'react';
import { FileSignature, Eye, Pencil, Trash2 } from 'lucide-react';
import { Campo } from '@/componentes/Campo';
import { Codigo, DosLineas } from '@/componentes/celdas';
import { ConfirmDialog } from '@/componentes/ConfirmDialog';
import { DataTable, type Columna } from '@/componentes/DataTable';
import { Mensaje } from '@/componentes/Mensaje';
import { RowActions } from '@/componentes/RowActions';
import { DetailList, DetailSheet, FormSheet } from '@/componentes/SidePanel';
import { Button } from '@/componentes/ui/button';
import { Input } from '@/componentes/ui/input';
import { Textarea } from '@/componentes/ui/textarea';
import { api, leerErrorApi, type ErrorApi } from '../api/cliente';
import { MensajeError, PanelEspera } from '../componentes/TallerComunes';
import { importe } from '@/lib/formato';

/**
 * INT-076 / INT-077 / INT-078 — Historial, edición y eliminación de conformidades (ILA-0076 a ILA-0078).
 * INP-18 búsqueda, INP-19 / INP-20 rango, BTN-13 Buscar, BTN-16 Limpiar, TBL-11 listado, BTN-05 Ver detalle,
 * BTN-03 Editar, BTN-04 Eliminar, LBL-04 y MSG-06 a MSG-08; el detalle y la edición van en panel lateral.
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
const soles = (n: number) => `S/ ${importe(n)}`;
const MSG_06 = 'No se encontraron conformidades con los criterios ingresados.';

export default function HistorialConformidades() {
  const [borrador, setBorrador] = useState<Filtro>(VACIO);
  const [filtro, setFiltro] = useState<Filtro>(VACIO);
  const [abierta, setAbierta] = useState<{ id: number; modo: Modo } | null>(null);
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

  const abrir = (id: number, modo: Modo) => {
    setAviso(null);
    setAbierta({ id, modo });
  };

  const columnas: Columna<Fila>[] = [
    { id: 'nroConformidad', header: 'N.° conformidad', accessorFn: (c) => c.nroConformidad, cell: ({ row }) => <Codigo>{row.original.nroConformidad}</Codigo> },
    {
      id: 'fecha',
      header: 'Fecha de emisión',
      accessorFn: (c) => c.fechaEmision,
      cell: ({ row }) => new Date(row.original.fechaEmision).toLocaleString('es-PE'),
    },
    {
      id: 'cliente',
      header: 'Cliente',
      accessorFn: (c) => c.cliente,
      cell: ({ row: { original: c } }) => <DosLineas principal={c.cliente} secundario={`Orden ${c.nroOrden}`} />,
    },
    {
      id: 'placa',
      header: 'Placa',
      accessorFn: (c) => c.placa ?? '—',
      cell: ({ row: { original: c } }) => (c.placa ? <Codigo>{c.placa}</Codigo> : <span className="text-muted-foreground">—</span>),
    },
    {
      id: 'kilometraje',
      header: 'Km',
      accessorFn: (c) => c.kilometraje,
      cell: ({ row }) => row.original.kilometraje.toLocaleString('es-PE'),
      meta: { numerica: true },
    },
    { id: 'total', header: 'Total', accessorFn: (c) => c.precioTotal, cell: ({ row }) => soles(row.original.precioTotal), meta: { numerica: true } },
    {
      id: 'acciones',
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      cell: ({ row: { original: c } }) => (
        <RowActions
          etiqueta={c.nroConformidad}
          acciones={[
            { etiqueta: 'Ver detalle', Icono: Eye, alSeleccionar: () => abrir(c.id, 'ver') },
            { etiqueta: 'Editar', Icono: Pencil, alSeleccionar: () => abrir(c.id, 'editar') },
            { etiqueta: 'Eliminar', Icono: Trash2, destructiva: true, alSeleccionar: () => abrir(c.id, 'eliminar') },
          ]}
        />
      ),
    },
  ];

  return (
    <section className="flex flex-col gap-section">
      {aviso && <Mensaje tono="exito">{aviso}</Mensaje>}
      {error && <MensajeError error={error} />}

      <DataTable
        columnas={columnas}
        datos={filas}
        idDeFila={(c) => String(c.id)}
        cargando={lista.isPending}
        alAbrirFila={(c) => abrir(c.id, 'ver')}
        IconoVacio={FileSignature}
        herramientas={
          <form className="flex flex-wrap items-center gap-2" onSubmit={buscar} noValidate>
            <Input
              className="w-56"
              aria-label="Orden, placa o cliente"
              placeholder="Orden, placa o cliente"
              value={borrador.q}
              onChange={(e) => setBorrador({ ...borrador, q: e.target.value })}
            />
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              Desde
              <Input
                type="date"
                className="w-40"
                value={borrador.desde}
                aria-invalid={error?.campo === 'desde'}
                onChange={(e) => setBorrador({ ...borrador, desde: e.target.value })}
              />
            </label>
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              Hasta
              <Input
                type="date"
                className="w-40"
                value={borrador.hasta}
                aria-invalid={error?.campo === 'hasta'}
                onChange={(e) => setBorrador({ ...borrador, hasta: e.target.value })}
              />
            </label>
            <Button type="submit" variant="outline">
              Buscar
            </Button>
            <Button type="button" variant="ghost" onClick={limpiar}>
              Limpiar filtro
            </Button>
          </form>
        }
        vacio={hayFiltro ? MSG_06 : 'Aún no hay conformidades.'}
      />

      {abierta && (
        <DetalleConformidad
          key={`${abierta.id}-${abierta.modo}`}
          id={abierta.id}
          modo={abierta.modo}
          alCerrar={(mensaje) => {
            setAbierta(null);
            if (mensaje) {
              setAviso(mensaje);
              void consultas.invalidateQueries({ queryKey: ['conformidades'] });
            }
          }}
        />
      )}
    </section>
  );
}

function DetalleConformidad({ id, modo, alCerrar }: { id: number; modo: Modo; alCerrar: (mensaje?: string) => void }) {
  const consultas = useQueryClient();
  const [editando, setEditando] = useState(modo === 'editar');
  // null = sin tocar: se muestra el valor guardado
  const [kmEditado, setKmEditado] = useState<string | null>(null);
  const [obsEditadas, setObsEditadas] = useState<string | null>(null);
  const [firmaUrl, setFirmaUrl] = useState<string | null>(null);
  const [confirmacion, setConfirmacion] = useState<string | null>(null);

  const detalle = useQuery({
    queryKey: ['conformidades', 'detalle', id],
    queryFn: async () => (await api.get<Detalle>(`/conformidades/${id}`)).data,
    gcTime: 0,
  });
  const d = detalle.data;
  const kilometraje = kmEditado ?? String(d?.kilometraje ?? '');
  const observaciones = obsEditadas ?? d?.observaciones ?? '';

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

  // La opción «Eliminar» de la fila abre el panel y pide la confirmación una sola vez.
  useEffect(() => {
    if (modo === 'eliminar') pedirEliminacion.mutate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fallo = guardar.error ?? pedirEliminacion.error ?? eliminar.error ?? detalle.error;
  const error: ErrorApi | null = fallo ? leerErrorApi(fallo) : null;
  const ocupado = guardar.isPending || eliminar.isPending;

  if (!d) {
    return <PanelEspera titulo="Detalle de conformidad" error={error} texto="Cargando la conformidad…" alVolver={() => alCerrar()} />;
  }

  const titulo = `Conformidad ${d.nroConformidad}`;
  const descripcion = `Orden ${d.nroOrden}, ${d.cliente}, ${d.placa ?? 'sin placa'}`;

  const firma = (
    <div className="flex flex-col items-start gap-2 text-sm">
      <strong>Firma del cliente</strong>
      {firmaUrl ? (
        <img src={firmaUrl} alt="Firma del cliente" className="max-w-80 rounded-md border bg-card" />
      ) : (
        <span className="text-muted-foreground">Cargando firma…</span>
      )}
    </div>
  );

  const confirmar = (
    // LBL-04: confirmación antes de eliminar
    <ConfirmDialog
      abierto={confirmacion !== null}
      titulo={titulo}
      descripcion={
        <>
          <strong>LBL-04: </strong>
          {confirmacion}
        </>
      }
      textoConfirmar="Confirmar eliminación"
      textoOcupado="Eliminando…"
      ocupado={eliminar.isPending}
      destructivo
      alConfirmar={() => eliminar.mutate()}
      alCancelar={() => (modo === 'eliminar' ? alCerrar() : setConfirmacion(null))}
    />
  );

  if (editando) {
    return (
      <>
        <FormSheet
          abierto
          titulo={titulo}
          descripcion={descripcion}
          alCerrar={() => {
            // Cancelar descarta los cambios y vuelve al detalle, como antes.
            setEditando(false);
            setKmEditado(null);
            setObsEditadas(null);
            guardar.reset();
          }}
          alEnviar={() => guardar.mutate()}
          etiquetaEnviar="Guardar cambios"
          ocupado={ocupado}
        >
          <Campo etiqueta="Kilometraje">
            <Input type="number" min={0} step={1} value={kilometraje} aria-invalid={error?.campo === 'kilometraje'} onChange={(e) => setKmEditado(e.target.value)} />
          </Campo>
          <Campo etiqueta="Observaciones">
            <Textarea rows={3} maxLength={500} value={observaciones} aria-invalid={error?.campo === 'observaciones'} onChange={(e) => setObsEditadas(e.target.value)} />
          </Campo>
          {firma}
          {error && <MensajeError error={error} />}
        </FormSheet>
        {confirmar}
      </>
    );
  }

  return (
    <>
      <DetailSheet
        abierto
        titulo={titulo}
        descripcion={descripcion}
        alCerrar={() => alCerrar()}
        acciones={
          <>
            <Button type="button" variant="outline" onClick={() => setEditando(true)}>
              Editar
            </Button>
            <Button type="button" variant="outline" onClick={() => pedirEliminacion.mutate()} disabled={pedirEliminacion.isPending}>
              Eliminar
            </Button>
          </>
        }
      >
        <DetailList
          datos={[
            { etiqueta: 'Emisión', valor: new Date(d.fechaEmision).toLocaleString('es-PE') },
            { etiqueta: 'Registrada por', valor: d.usuario },
            { etiqueta: 'Trabajos realizados', valor: d.trabajosRealizados },
            { etiqueta: 'Insumos empleados', valor: d.insumosEmpleados },
            { etiqueta: 'Precio total', valor: soles(d.precioTotal) },
            { etiqueta: 'Kilometraje', valor: d.kilometraje.toLocaleString('es-PE') },
            { etiqueta: 'Observaciones', valor: d.observaciones },
          ]}
        />
        {firma}
        {error && <MensajeError error={error} />}
      </DetailSheet>
      {confirmar}
    </>
  );
}
