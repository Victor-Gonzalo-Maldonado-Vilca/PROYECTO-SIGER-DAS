import { useCallback, useEffect, useState, type ComponentProps, type FormEvent } from 'react';
import { Campo, REJILLA } from '@/componentes/Campo';
import { DataTable, type Columna } from '@/componentes/DataTable';
import { Mensaje } from '@/componentes/Mensaje';
import { PageHeader } from '@/componentes/PageHeader';
import { Acciones, SUPERFICIE, TituloSeccion } from '@/componentes/Panel';
import { StatusBadge } from '@/componentes/StatusBadge';
import { Button } from '@/componentes/ui/button';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import { Textarea } from '@/componentes/ui/textarea';
import { MensajeError, Sutil, TituloBloque } from '../componentes/TallerComunes';
import { api, leerErrorApi, type ErrorApi } from '../api/cliente';
import EditarOrden from './EditarOrden';
import EliminarOrden from './EliminarOrden';
import RepuestosOrden from './RepuestosOrden';

/**
 * INT-001 — Registro de Orden de Servicio (ILA-0001, EDU-0001, CU-TAL-01).
 * BTN-06 Nuevo registro · INP-01 nombres · INP-02 teléfono · INP-03 placa · INP-04 color
 * · INP-05 modelo · SEL-01 tipo de servicio · INP-06 descripción · BTN-01 Guardar
 * · BTN-02 Cancelar · LBL-01 confirmación · LBL-03 estado · MSG-23 a MSG-30.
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

  const abrirPanel = (panel: 'editar' | 'detalle' | 'repuestos' | 'eliminar', id: number) => {
    setAbierto(false);
    setExito(null);
    setAviso(null);
    setEditando(panel === 'editar' ? id : null);
    setDetalleDe(panel === 'detalle' ? id : null);
    setRepuestosDe(panel === 'repuestos' ? id : null);
    setEliminando(panel === 'eliminar' ? id : null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const editar = (id: number) => {
    setAbierto(false);
    setExito(null);
    setAviso(null);
    setRepuestosDe(null);
    setEditando(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const verRepuestos = (id: number) => {
    setAbierto(false);
    setExito(null);
    setAviso(null);
    setEditando(null);
    setRepuestosDe(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
  const guardar = async (e: FormEvent) => {
    e.preventDefault();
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

  const campo = (nombre: keyof Formulario, etiqueta: string, codigo: string, props: ComponentProps<'input'> = {}) => (
    <Campo etiqueta={<>{etiqueta} <Sutil>({codigo})</Sutil></>}>
      <Input
        value={form[nombre]}
        onChange={(e) => setForm({ ...form, [nombre]: e.target.value })}
        aria-invalid={error?.campo === nombre}
        {...props}
      />
    </Campo>
  );

  const columnas: Columna<FilaOrden>[] = [
    { id: 'nroOrden', header: 'N.° orden', accessorFn: (o) => o.nroOrden },
    {
      id: 'recepcion',
      header: 'Recepción',
      accessorFn: (o) => o.fechaRecepcion,
      cell: ({ row }) => new Date(row.original.fechaRecepcion).toLocaleString('es-PE'),
    },
    { id: 'cliente', header: 'Cliente', accessorFn: (o) => o.cliente },
    { id: 'telefono', header: 'Teléfono', accessorFn: (o) => o.telefono ?? '—' },
    { id: 'placa', header: 'Placa', accessorFn: (o) => o.placa ?? '—' },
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
        <div className="grid grid-cols-2 justify-end gap-1 lg:flex">
          {/* BTN-05 Ver detalle (ILA-0002) */}
          <Button type="button" variant="ghost" size="sm" onClick={() => abrirPanel('detalle', o.id)}>
            Ver detalle
          </Button>
          {/* BTN-03 Editar (las órdenes Entregado/Cancelado se abren en solo lectura) */}
          <Button type="button" variant="ghost" size="sm" onClick={() => editar(o.id)}>
            {o.estado === 'ENTREGADO' || o.estado === 'CANCELADO' ? 'Ver' : 'Editar'}
          </Button>
          {/* ILA-0005: INT-005 repuestos de la orden */}
          <Button type="button" variant="ghost" size="sm" onClick={() => verRepuestos(o.id)}>
            Repuestos
          </Button>
          {/* ILA-0004: BTN-04 Eliminar (el backend valida estado y movimientos) */}
          <Button type="button" variant="ghost" size="sm" className="text-destructive-strong" onClick={() => abrirPanel('eliminar', o.id)}>
            Eliminar
          </Button>
        </div>
      ),
    },
  ];

  return (
    <section className="flex flex-col gap-section">
      <PageHeader
        titulo="Órdenes de servicio"
        acciones={
          !abierto && editando === null && repuestosDe === null && detalleDe === null && eliminando === null && (
            <Button type="button" onClick={() => void nuevo()}>
              Nueva orden
            </Button>
          )
        }
      />

      {aviso && <Mensaje tono="exito">{aviso}</Mensaje>}
      {editando !== null && <EditarOrden key={editando} ordenId={editando} alCerrar={cerrarEdicion} />}
      {detalleDe !== null && <EditarOrden key={`d${detalleDe}`} ordenId={detalleDe} soloLectura alCerrar={cerrarEdicion} />}
      {eliminando !== null && <EliminarOrden key={`e${eliminando}`} ordenId={eliminando} alCerrar={cerrarEdicion} />}
      {repuestosDe !== null && <RepuestosOrden key={repuestosDe} ordenId={repuestosDe} alCerrar={cerrarEdicion} />}

      {exito && (
        <Mensaje tono="exito">
          {exito.mensaje}: <strong>{exito.nroOrden}</strong> · Estado: {ESTADO[exito.estado] ?? exito.estado}
        </Mensaje>
      )}

      {abierto && (
        <form className={SUPERFICIE} onSubmit={guardar} noValidate>
          <TituloSeccion
            acciones={
              cabecera && (
                <span className="text-aux text-muted-foreground">
                  N.° {cabecera.nroOrdenReferencial} (referencial) · {new Date(cabecera.fecha).toLocaleString('es-PE')}
                </span>
              )
            }
          >
            Recepción de motocicleta
          </TituloSeccion>

          <TituloBloque>Cliente</TituloBloque>
          <div className={REJILLA}>
            {campo('nombresCliente', 'Nombres', 'INP-01', { autoFocus: true, maxLength: 150 })}
            {campo('telefono', 'Teléfono', 'INP-02', { inputMode: 'tel', placeholder: '959123456' })}
            {campo('documento', 'DNI / RUC (opcional)', 'no figura en INT-001', { inputMode: 'numeric', maxLength: 11 })}
          </div>

          <TituloBloque>Motocicleta</TituloBloque>
          <div className={REJILLA}>
            {campo('placa', 'Placa', 'INP-03', { placeholder: '1234-AB', className: 'uppercase' })}
            {campo('color', 'Color (opcional)', 'INP-04', { maxLength: 30 })}
            {campo('modelo', 'Modelo (opcional)', 'INP-05', { maxLength: 50 })}
          </div>

          <TituloBloque>Servicio</TituloBloque>
          <div className={REJILLA}>
            <Campo etiqueta={<>Tipo de servicio <Sutil>(SEL-01)</Sutil></>}>
              <NativeSelect
                value={form.tipoServicio}
                aria-invalid={error?.campo === 'tipoServicio'}
                onChange={(e) => setForm({ ...form, tipoServicio: e.target.value })}
              >
                <option value="">Seleccione…</option>
                <option value="MANTENIMIENTO">Mantenimiento</option>
                <option value="REPARACION">Reparación</option>
              </NativeSelect>
            </Campo>
          </div>
          <Campo etiqueta={<>Descripción de la falla o requerimiento <Sutil>(INP-06)</Sutil></>}>
            <Textarea
              rows={3}
              maxLength={500}
              value={form.descripcion}
              aria-invalid={error?.campo === 'descripcion'}
              onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
            />
          </Campo>

          {error && <MensajeError error={error} />}
          <Acciones>
            <Button type="button" variant="outline" onClick={cancelar} disabled={guardando}>
              Cancelar
            </Button>
            <Button type="submit" disabled={guardando}>
              {guardando ? 'Guardando…' : 'Guardar'}
            </Button>
          </Acciones>
        </form>
      )}

      <section className="flex flex-col gap-3">
        <TituloSeccion>Órdenes registradas</TituloSeccion>
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            void cargar(busqueda.trim());
          }}
        >
          <Campo etiqueta="N.° de orden, placa o cliente" className="w-full sm:w-72">
            <Input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
          </Campo>
          <Button type="submit" variant="outline">
            Buscar
          </Button>
        </form>
        <DataTable
          columnas={columnas}
          datos={ordenes}
          idDeFila={(o) => String(o.id)}
          vacio={buscado ? 'No se encontraron órdenes de servicio con el criterio ingresado.' : 'Aún no hay órdenes registradas.'}
        />
      </section>
    </section>
  );
}
