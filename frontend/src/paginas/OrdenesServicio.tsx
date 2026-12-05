import { useCallback, useEffect, useState, type ComponentProps } from 'react';
import { ClipboardList, Eye, Package, Pencil, Trash2 } from 'lucide-react';
import { Campo } from '@/componentes/Campo';
import { Codigo, DosLineas } from '@/componentes/celdas';
import { DataTable, type Columna } from '@/componentes/DataTable';
import { FormSection } from '@/componentes/FormSection';
import { Mensaje } from '@/componentes/Mensaje';
import { PageHeader } from '@/componentes/PageHeader';
import { RowActions } from '@/componentes/RowActions';
import { FormSheet } from '@/componentes/SidePanel';
import { StatusBadge } from '@/componentes/StatusBadge';
import { Button } from '@/componentes/ui/button';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import { Textarea } from '@/componentes/ui/textarea';
import { MensajeError } from '../componentes/TallerComunes';
import { api, leerErrorApi, type ErrorApi } from '../api/cliente';
import EditarOrden from './EditarOrden';
import EliminarOrden from './EliminarOrden';
import RepuestosOrden from './RepuestosOrden';

/**
 * INT-001 — Registro de Orden de Servicio (ILA-0001, EDU-0001, CU-TAL-01).
 * Registro en panel lateral: BTN-06 Nuevo registro, INP-01 a INP-06, SEL-01, BTN-01 Guardar,
 * BTN-02 Cancelar, LBL-01 confirmación, LBL-03 estado y MSG-23 a MSG-30.
 */

const VACIO = {
  nombresCliente: '',
  telefono: '',
  documento: '',
  placa: '',
  color: '',
  modelo: '',
  tipoServicio: '',
  descripcion: '',
};
type Formulario = typeof VACIO;

interface FilaOrden {
  id: number;
  nroOrden: string;
  fechaRecepcion: string;
  estado: string;
  tipoServicio: string;
  descripcion: string;
  cliente: string;
  telefono: string | null;
  placa: string | null;
  modelo: string | null;
}

const ESTADO: Record<string, string> = {
  RECEPCIONADO: 'Recepcionado',
  EN_PROCESO: 'En proceso',
  POR_ENTREGAR: 'Por entregar',
  FINALIZADO: 'Finalizado',
  ENTREGADO: 'Entregado',
  CANCELADO: 'Cancelado',
};
const SERVICIO: Record<string, string> = { MANTENIMIENTO: 'Mantenimiento', REPARACION: 'Reparación' };

export default function OrdenesServicio() {
  const [abierto, setAbierto] = useState(false);
  const [cabecera, setCabecera] = useState<{ nroOrdenReferencial: string; fecha: string } | null>(null);
  const [form, setForm] = useState<Formulario>(VACIO);
  const [error, setError] = useState<ErrorApi | null>(null);
  const [exito, setExito] = useState<{ mensaje: string; nroOrden: string; estado: string } | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [ordenes, setOrdenes] = useState<FilaOrden[]>([]);
  const [busqueda, setBusqueda] = useState('');
  // CU-TAL-03: orden en edición (INT-003) y confirmación LBL-01 de la edición
  const [editando, setEditando] = useState<number | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  // ILA-0005: orden cuyos repuestos se están imputando (INT-005)
  const [repuestosDe, setRepuestosDe] = useState<number | null>(null);
  // ILA-0002 BTN-05 (detalle de solo lectura) e ILA-0004 BTN-04 (eliminar)
  const [detalleDe, setDetalleDe] = useState<number | null>(null);
  const [eliminando, setEliminando] = useState<number | null>(null);
  const [buscado, setBuscado] = useState('');
  const [cargado, setCargado] = useState(false);

  const abrirPanel = (panel: 'editar' | 'detalle' | 'repuestos' | 'eliminar', id: number) => {
    setAbierto(false);
    setExito(null);
    setAviso(null);
    setEditando(panel === 'editar' ? id : null);
    setDetalleDe(panel === 'detalle' ? id : null);
    setRepuestosDe(panel === 'repuestos' ? id : null);
    setEliminando(panel === 'eliminar' ? id : null);
  };

  const editar = (id: number) => {
    setAbierto(false);
    setExito(null);
    setAviso(null);
    setRepuestosDe(null);
    setEditando(id);
  };

  const verRepuestos = (id: number) => {
    setAbierto(false);
    setExito(null);
    setAviso(null);
    setEditando(null);
    setRepuestosDe(id);
  };

  const cerrarEdicion = (mensaje?: string) => {
    setEditando(null);
    setRepuestosDe(null);
    setDetalleDe(null);
    setEliminando(null);
    if (mensaje) {
      setAviso(mensaje);
      void cargar(busqueda.trim());
    }
  };

  const cargar = useCallback(async (q = '') => {
    try {
      setOrdenes((await api.get<FilaOrden[]>('/ordenes', { params: q ? { q } : {} })).data);
      setBuscado(q);
    } catch (err) {
      setError(leerErrorApi(err));
    } finally {
      setCargado(true);
    }
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  // BTN-06 Nuevo registro (paso 2: N.° ORD-AAAA-XXXX y fecha/hora)
  const nuevo = async () => {
    setError(null);
    setExito(null);
    setForm(VACIO);
    try {
      setCabecera((await api.get('/ordenes/proximo-numero')).data);
    } catch {
      setCabecera(null);
    }
    setAbierto(true);
  };

  // BTN-02 Cancelar: descarta sin registrar nada.
  const cancelar = () => {
    setForm(VACIO);
    setError(null);
    setAbierto(false);
  };

  // BTN-01 Guardar
  const guardar = async () => {
    setError(null);
    setGuardando(true);
    try {
      const r = await api.post<{ mensaje: string; nroOrden: string; estado: string }>('/ordenes', form);
      setExito(r.data); // LBL-01 + LBL-03
      setForm(VACIO); // paso 9: limpia los campos
      setAbierto(false);
      await cargar(busqueda);
    } catch (err) {
      setError(leerErrorApi(err)); // los datos se mantienen para corregirlos
    } finally {
      setGuardando(false);
    }
  };

  const campo = (nombre: keyof Formulario, etiqueta: string, props: ComponentProps<'input'> = {}) => (
    <Campo etiqueta={etiqueta}>
      <Input
        value={form[nombre]}
        onChange={(e) => setForm({ ...form, [nombre]: e.target.value })}
        aria-invalid={error?.campo === nombre}
        {...props}
      />
    </Campo>
  );

  const columnas: Columna<FilaOrden>[] = [
    { id: 'nroOrden', header: 'N.° orden', accessorFn: (o) => o.nroOrden, cell: ({ row }) => <Codigo>{row.original.nroOrden}</Codigo> },
    {
      id: 'recepcion',
      header: 'Recepción',
      accessorFn: (o) => o.fechaRecepcion,
      cell: ({ row }) => new Date(row.original.fechaRecepcion).toLocaleString('es-PE'),
    },
    {
      id: 'cliente',
      header: 'Cliente',
      accessorFn: (o) => o.cliente,
      cell: ({ row: { original: o } }) => <DosLineas principal={o.cliente} secundario={o.telefono ?? undefined} />,
    },
    {
      id: 'placa',
      header: 'Placa',
      accessorFn: (o) => o.placa ?? '—',
      cell: ({ row: { original: o } }) => (o.placa ? <Codigo>{o.placa}</Codigo> : <span className="text-muted-foreground">—</span>),
    },
    { id: 'servicio', header: 'Servicio', accessorFn: (o) => SERVICIO[o.tipoServicio] ?? o.tipoServicio },
    { id: 'descripcion', header: 'Descripción', accessorFn: (o) => o.descripcion, meta: { clase: 'min-w-48 whitespace-normal' } },
    {
      id: 'estado',
      header: 'Estado',
      accessorFn: (o) => ESTADO[o.estado] ?? o.estado,
      cell: ({ row: { original: o } }) => <StatusBadge estado={o.estado}>{ESTADO[o.estado] ?? o.estado}</StatusBadge>,
    },
    {
      id: 'acciones',
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      cell: ({ row: { original: o } }) => (
        <RowActions
          etiqueta={o.nroOrden}
          acciones={[
            // BTN-05 Ver detalle (ILA-0002)
            { etiqueta: 'Ver detalle', Icono: Eye, alSeleccionar: () => abrirPanel('detalle', o.id) },
            // BTN-03 Editar (las órdenes Entregado/Cancelado solo se consultan)
            ...(o.estado === 'ENTREGADO' || o.estado === 'CANCELADO' ? [] : [{ etiqueta: 'Editar', Icono: Pencil, alSeleccionar: () => editar(o.id) }]),
            // ILA-0005: INT-005 repuestos de la orden
            { etiqueta: 'Repuestos', Icono: Package, alSeleccionar: () => verRepuestos(o.id) },
            // ILA-0004: BTN-04 Eliminar (el backend valida estado y movimientos)
            { etiqueta: 'Eliminar', Icono: Trash2, destructiva: true, alSeleccionar: () => abrirPanel('eliminar', o.id) },
          ]}
        />
      ),
    },
  ];

  return (
    <section className="flex flex-col gap-section">
      <PageHeader
        titulo="Órdenes de servicio"
        acciones={
          <Button type="button" onClick={() => void nuevo()}>
            Nueva orden
          </Button>
        }
      />

      {aviso && <Mensaje tono="exito">{aviso}</Mensaje>}
      {exito && (
        <Mensaje tono="exito">
          {exito.mensaje}: <strong>{exito.nroOrden}</strong>. Estado: {ESTADO[exito.estado] ?? exito.estado}
        </Mensaje>
      )}
      {error && !abierto && <MensajeError error={error} />}

      <DataTable
        columnas={columnas}
        datos={ordenes}
        idDeFila={(o) => String(o.id)}
        cargando={!cargado}
        alAbrirFila={(o) => abrirPanel('detalle', o.id)}
        IconoVacio={ClipboardList}
        accionVacia={
          buscado ? undefined : (
            <Button type="button" variant="outline" size="sm" onClick={() => void nuevo()}>
              Nueva orden
            </Button>
          )
        }
        herramientas={
          <form
            className="flex flex-wrap items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void cargar(busqueda.trim());
            }}
          >
            <Input className="w-64" aria-label="N.° de orden, placa o cliente" placeholder="N.° de orden, placa o cliente" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
            <Button type="submit" variant="outline">
              Buscar
            </Button>
          </form>
        }
        vacio={buscado ? 'No se encontraron órdenes de servicio con el criterio ingresado.' : 'Aún no hay órdenes registradas.'}
      />

      <FormSheet
        abierto={abierto}
        ancho="lg"
        titulo="Recepción de motocicleta"
        descripcion={cabecera && `N.° ${cabecera.nroOrdenReferencial} (referencial), ${new Date(cabecera.fecha).toLocaleString('es-PE')}`}
        alCerrar={cancelar}
        alEnviar={() => void guardar()}
        etiquetaEnviar="Guardar orden"
        ocupado={guardando}
      >
        <FormSection titulo="Cliente" className="lg:grid-cols-2">
          {campo('nombresCliente', 'Nombres', { autoFocus: true, maxLength: 150 })}
          {campo('telefono', 'Teléfono', { inputMode: 'tel', placeholder: '959123456' })}
          {campo('documento', 'DNI / RUC (opcional)', { inputMode: 'numeric', maxLength: 11 })}
        </FormSection>

        <FormSection titulo="Motocicleta" className="lg:grid-cols-2">
          {campo('placa', 'Placa', { placeholder: '1234-AB', className: 'uppercase' })}
          {campo('color', 'Color (opcional)', { maxLength: 30 })}
          {campo('modelo', 'Modelo (opcional)', { maxLength: 50 })}
        </FormSection>

        <FormSection titulo="Servicio" className="lg:grid-cols-2">
          <Campo etiqueta="Tipo de servicio">
            <NativeSelect value={form.tipoServicio} aria-invalid={error?.campo === 'tipoServicio'} onChange={(e) => setForm({ ...form, tipoServicio: e.target.value })}>
              <option value="">Seleccione…</option>
              <option value="MANTENIMIENTO">Mantenimiento</option>
              <option value="REPARACION">Reparación</option>
            </NativeSelect>
          </Campo>
          <Campo className="sm:col-span-2 lg:col-span-2" etiqueta="Descripción de la falla o requerimiento">
            <Textarea
              rows={3}
              maxLength={500}
              value={form.descripcion}
              aria-invalid={error?.campo === 'descripcion'}
              onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
            />
          </Campo>
        </FormSection>

        {error && <MensajeError error={error} />}
      </FormSheet>

      {editando !== null && <EditarOrden key={editando} ordenId={editando} alCerrar={cerrarEdicion} />}
      {detalleDe !== null && <EditarOrden key={`d${detalleDe}`} ordenId={detalleDe} soloLectura alCerrar={cerrarEdicion} />}
      {eliminando !== null && <EliminarOrden key={`e${eliminando}`} ordenId={eliminando} alCerrar={cerrarEdicion} />}
      {repuestosDe !== null && <RepuestosOrden key={repuestosDe} ordenId={repuestosDe} alCerrar={cerrarEdicion} />}
    </section>
  );
}
