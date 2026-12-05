import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState, type FormEvent } from 'react';
import { Campo, REJILLA } from '@/componentes/Campo';
import { ConfirmDialog } from '@/componentes/ConfirmDialog';
import { DataTable, type Columna } from '@/componentes/DataTable';
import { Mensaje } from '@/componentes/Mensaje';
import { Acciones, SUPERFICIE, TituloSeccion } from '@/componentes/Panel';
import { Button } from '@/componentes/ui/button';
import { Input } from '@/componentes/ui/input';
import { Textarea } from '@/componentes/ui/textarea';
import { api, leerErrorApi, type ErrorApi } from '../api/cliente';
import { MensajeError, PanelEspera, Sutil } from '../componentes/TallerComunes';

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

  const columnas: Columna<Fila>[] = [
    { id: 'nroConformidad', header: 'N.° conformidad', accessorFn: (c) => c.nroConformidad },
    {
      id: 'fecha',
      header: 'Fecha de emisión',
      accessorFn: (c) => c.fechaEmision,
      cell: ({ row }) => new Date(row.original.fechaEmision).toLocaleString('es-PE'),
    },
    { id: 'nroOrden', header: 'Orden', accessorFn: (c) => c.nroOrden },
    { id: 'placa', header: 'Placa', accessorFn: (c) => c.placa ?? '—' },
    { id: 'cliente', header: 'Cliente', accessorFn: (c) => c.cliente },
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
        <div className="flex justify-end">
          <Button type="button" variant="ghost" size="sm" onClick={() => { setAviso(null); setDetalleId(c.id); }}>
            Ver detalle
          </Button>
        </div>
      ),
    },
  ];

  return (
    <section className="flex flex-col gap-3">
      <TituloSeccion>Historial de conformidades</TituloSeccion>
      {aviso && <Mensaje tono="exito">{aviso}</Mensaje>}

      <form className={REJILLA} onSubmit={buscar} noValidate>
        <Campo etiqueta={<>Orden, placa o cliente <Sutil>(INP-18)</Sutil></>}>
          <Input value={borrador.q} onChange={(e) => setBorrador({ ...borrador, q: e.target.value })} />
        </Campo>
        <Campo etiqueta={<>Fecha inicio <Sutil>(INP-19)</Sutil></>}>
          <Input
            type="date"
            value={borrador.desde}
            aria-invalid={error?.campo === 'desde'}
            onChange={(e) => setBorrador({ ...borrador, desde: e.target.value })}
          />
        </Campo>
        <Campo etiqueta={<>Fecha fin <Sutil>(INP-20)</Sutil></>}>
          <Input
            type="date"
            value={borrador.hasta}
            aria-invalid={error?.campo === 'hasta'}
            onChange={(e) => setBorrador({ ...borrador, hasta: e.target.value })}
          />
        </Campo>
        <div className="flex flex-wrap gap-2 self-end">
          <Button type="submit" variant="outline">
            Buscar
          </Button>
          <Button type="button" variant="ghost" onClick={limpiar}>
            Limpiar filtro
          </Button>
        </div>
      </form>

      {error && <MensajeError error={error} />}
      {!error && !lista.isPending && (
        <p data-slot="texto" className="text-aux text-muted-foreground">
          Total de registros encontrados: {lista.data?.total ?? 0} (LBL-06)
        </p>
      )}

      <DataTable
        columnas={columnas}
        datos={filas}
        idDeFila={(c) => String(c.id)}
        cargando={lista.isPending}
        vacio={hayFiltro ? MSG_06 : 'Aún no hay conformidades.'}
      />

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
    </section>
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
    return <PanelEspera error={error} texto="Cargando la conformidad…" alVolver={() => alCerrar()} />;
  }

  return (
    <div className={SUPERFICIE}>
      <TituloSeccion
        acciones={
          <span className="text-aux text-muted-foreground">
            Orden {d.nroOrden} · {d.cliente} · {d.placa ?? 'sin placa'} · {new Date(d.fechaEmision).toLocaleString('es-PE')} · {d.usuario}
          </span>
        }
      >
        Conformidad {d.nroConformidad}
      </TituloSeccion>

      <div className="flex flex-col gap-2 text-sm">
        <p data-slot="texto"><strong>Trabajos realizados:</strong> {d.trabajosRealizados}</p>
        <p data-slot="texto"><strong>Insumos empleados:</strong> {d.insumosEmpleados}</p>
        <p data-slot="texto"><strong>Precio total:</strong> {soles(d.precioTotal)}</p>
      </div>

      <div className={REJILLA}>
        <Campo etiqueta="Kilometraje">
          <Input
            type="number"
            min={0}
            step={1}
            value={editando ? kilometraje : d.kilometraje}
            disabled={!editando || ocupado}
            aria-invalid={error?.campo === 'kilometraje'}
            onChange={(e) => setKilometraje(e.target.value)}
          />
        </Campo>
      </div>
      <Campo etiqueta={<>Observaciones <Sutil>(INP-94)</Sutil></>}>
        <Textarea
          rows={2}
          maxLength={500}
          value={editando ? observaciones : (d.observaciones ?? '')}
          disabled={!editando || ocupado}
          aria-invalid={error?.campo === 'observaciones'}
          onChange={(e) => setObservaciones(e.target.value)}
        />
      </Campo>

      <div className="flex flex-col items-start gap-2 text-sm">
        <strong>Firma del cliente</strong>
        {firmaUrl ? (
          <img src={firmaUrl} alt="Firma del cliente" className="max-w-80 rounded-md border bg-card" />
        ) : (
          <span className="text-muted-foreground">Cargando firma…</span>
        )}
      </div>

      {error && <MensajeError error={error} />}

      <Acciones>
        {editando ? (
          <>
            <Button type="button" variant="outline" onClick={() => { setEditando(false); guardar.reset(); }} disabled={ocupado}>
              Cancelar
            </Button>
            <Button type="button" onClick={() => guardar.mutate()} disabled={ocupado}>
              {guardar.isPending ? 'Guardando…' : 'Guardar'}
            </Button>
          </>
        ) : (
          <>
            <Button type="button" variant="outline" onClick={() => alCerrar()}>
              Cerrar
            </Button>
            <Button type="button" variant="outline" onClick={abrirEdicion}>
              Editar
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="text-destructive-strong"
              onClick={() => pedirEliminacion.mutate()}
              disabled={pedirEliminacion.isPending}
            >
              Eliminar
            </Button>
          </>
        )}
      </Acciones>

      {/* LBL-04: confirmación antes de eliminar */}
      <ConfirmDialog
        abierto={confirmacion !== null}
        titulo={`Conformidad ${d.nroConformidad}`}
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
        alCancelar={() => setConfirmacion(null)}
      />
    </div>
  );
}
