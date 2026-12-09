import { useCallback, useEffect, useState, type ComponentProps, type FormEvent } from 'react';
import { PlusIcon, WrenchIcon } from 'lucide-react';
import { api, leerErrorApi, type ErrorApi } from '../api/cliente';
import { Alerta } from '@/componentes/Alerta';
import { Buscador } from '@/componentes/Buscador';
import { Campo } from '@/componentes/Campo';
import { EncabezadoPagina } from '@/componentes/EncabezadoPagina';
import { EtiquetaEstado } from '@/componentes/EtiquetaEstado';
import { TablaDatos } from '@/componentes/TablaDatos';
import { Button } from '@/componentes/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/componentes/ui/card';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import { TableCell, TableRow } from '@/componentes/ui/table';
import { Textarea } from '@/componentes/ui/textarea';
import EditarOrden, { TONO_ORDEN } from './EditarOrden';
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
const CAMPOS = ['nombresCliente', 'telefono', 'documento', 'placa', 'color', 'modelo', 'tipoServicio', 'descripcion'];
const textoError = (e: ErrorApi) => (e.codigo ? `${e.codigo}: ${e.mensaje}` : e.mensaje);
const subtitulo = 'text-xs font-medium tracking-wide text-muted-foreground uppercase';
const rejilla = 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3';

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

  const errorDe = (nombre: string) => (error?.campo === nombre ? textoError(error) : undefined);
  const errorEnCampo = error?.campo !== undefined && CAMPOS.includes(error.campo);
  const campo = (nombre: keyof Formulario, etiqueta: string, codigo: string, props: ComponentProps<'input'> = {}) => (
    <Campo id={`orden-${nombre}`} etiqueta={`${etiqueta} (${codigo})`} error={errorDe(nombre)}>
      <Input value={form[nombre]} onChange={(e) => setForm({ ...form, [nombre]: e.target.value })} {...props} />
    </Campo>
  );
  const sinPanel = !abierto && editando === null && repuestosDe === null && detalleDe === null && eliminando === null;

  return (
    <section className="flex flex-col gap-6">
      <EncabezadoPagina
        icono={WrenchIcon}
        titulo="Órdenes de servicio"
        acciones={
          sinPanel && (
            <Button onClick={() => void nuevo()}>
              <PlusIcon data-icon="inline-start" />
              Nueva orden
            </Button>
          )
        }
      />

      {aviso && <Alerta tono="exito">{aviso}</Alerta>}
      {editando !== null && <EditarOrden key={editando} ordenId={editando} alCerrar={cerrarEdicion} />}
      {detalleDe !== null && <EditarOrden key={`d${detalleDe}`} ordenId={detalleDe} soloLectura alCerrar={cerrarEdicion} />}
      {eliminando !== null && <EliminarOrden key={`e${eliminando}`} ordenId={eliminando} alCerrar={cerrarEdicion} />}
      {repuestosDe !== null && <RepuestosOrden key={repuestosDe} ordenId={repuestosDe} alCerrar={cerrarEdicion} />}

      {exito && (
        <Alerta tono="exito">
          {exito.mensaje}: <strong>{exito.nroOrden}</strong> · Estado: {ESTADO[exito.estado] ?? exito.estado}
        </Alerta>
      )}

      {abierto && (
        <Card>
          <form onSubmit={guardar} noValidate className="flex flex-col gap-4">
            <CardHeader>
              <h2 className="text-base font-semibold">Recepción de motocicleta</h2>
              {cabecera && (
                <span className="text-sm text-muted-foreground">
                  N.° {cabecera.nroOrdenReferencial} (referencial) · {new Date(cabecera.fecha).toLocaleString('es-PE')}
                </span>
              )}
            </CardHeader>

            <CardContent className="flex flex-col gap-4">
              <h3 className={subtitulo}>Cliente</h3>
              <div className={rejilla}>
                {campo('nombresCliente', 'Nombres', 'INP-01', { autoFocus: true, maxLength: 150 })}
                {campo('telefono', 'Teléfono', 'INP-02', { inputMode: 'tel', placeholder: '959123456' })}
                {campo('documento', 'DNI / RUC (opcional)', 'no figura en INT-001', { inputMode: 'numeric', maxLength: 11 })}
              </div>

              <h3 className={subtitulo}>Motocicleta</h3>
              <div className={rejilla}>
                {campo('placa', 'Placa', 'INP-03', { placeholder: '1234-AB', className: 'uppercase' })}
                {campo('color', 'Color (opcional)', 'INP-04', { maxLength: 30 })}
                {campo('modelo', 'Modelo (opcional)', 'INP-05', { maxLength: 50 })}
              </div>

              <h3 className={subtitulo}>Servicio</h3>
              <div className={rejilla}>
                <Campo id="orden-tipoServicio" etiqueta="Tipo de servicio (SEL-01)" error={errorDe('tipoServicio')}>
                  <NativeSelect value={form.tipoServicio} onChange={(e) => setForm({ ...form, tipoServicio: e.target.value })}>
                    <option value="">Seleccione…</option>
                    <option value="MANTENIMIENTO">Mantenimiento</option>
                    <option value="REPARACION">Reparación</option>
                  </NativeSelect>
                </Campo>
              </div>
              <Campo id="orden-descripcion" etiqueta="Descripción de la falla o requerimiento (INP-06)" error={errorDe('descripcion')}>
                <Textarea rows={3} maxLength={500} value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} />
              </Campo>

              {error && !errorEnCampo && (
                <Alerta tono="error">
                  {error.codigo && <strong>{error.codigo}: </strong>}
                  {error.mensaje}
                </Alerta>
              )}
            </CardContent>

            <CardFooter>
              <Button type="button" variant="secondary" onClick={cancelar} disabled={guardando}>
                Cancelar
              </Button>
              <Button type="submit" disabled={guardando}>
                {guardando ? 'Guardando…' : 'Guardar'}
              </Button>
            </CardFooter>
          </form>
        </Card>
      )}

      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold">Órdenes registradas</h2>
          <form
            className="flex flex-wrap items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void cargar(busqueda.trim());
            }}
          >
            <Buscador etiqueta="Buscar órdenes" placeholder="N.° de orden, placa o cliente" valor={busqueda} alCambiar={setBusqueda} className="w-64" />
            <Button type="submit" variant="secondary">
              Buscar
            </Button>
          </form>
        </div>
        <TablaDatos
          columnas={['N.° orden', 'Recepción', 'Cliente', 'Teléfono', 'Placa', 'Servicio', 'Descripción', 'Estado', '']}
          filas={ordenes.length}
          vacio={{
            titulo: buscado ? 'No se encontraron órdenes de servicio con el criterio ingresado.' : 'Aún no hay órdenes registradas.',
            icono: WrenchIcon,
          }}
        >
          {ordenes.map((o) => (
            <TableRow key={o.id}>
              <TableCell>{o.nroOrden}</TableCell>
              <TableCell>{new Date(o.fechaRecepcion).toLocaleString('es-PE')}</TableCell>
              <TableCell>{o.cliente}</TableCell>
              <TableCell>{o.telefono ?? '—'}</TableCell>
              <TableCell>{o.placa ?? '—'}</TableCell>
              <TableCell>{SERVICIO[o.tipoServicio] ?? o.tipoServicio}</TableCell>
              <TableCell className="max-w-64 whitespace-normal">{o.descripcion}</TableCell>
              <TableCell>
                <EtiquetaEstado tono={TONO_ORDEN[o.estado] ?? 'gris'} punto>
                  {ESTADO[o.estado] ?? o.estado}
                </EtiquetaEstado>
              </TableCell>
              <TableCell>
                <div className="flex flex-wrap justify-end gap-1">
                  {/* BTN-05 Ver detalle (ILA-0002) */}
                  <Button variant="secondary" size="sm" onClick={() => abrirPanel('detalle', o.id)}>
                    Ver detalle
                  </Button>
                  {/* BTN-03 Editar (las órdenes Entregado/Cancelado se abren en solo lectura) */}
                  <Button variant="secondary" size="sm" onClick={() => editar(o.id)}>
                    {o.estado === 'ENTREGADO' || o.estado === 'CANCELADO' ? 'Ver' : 'Editar'}
                  </Button>
                  {/* ILA-0005: INT-005 repuestos de la orden */}
                  <Button variant="secondary" size="sm" onClick={() => verRepuestos(o.id)}>
                    Repuestos
                  </Button>
                  {/* ILA-0004: BTN-04 Eliminar (el backend valida estado y movimientos) */}
                  <Button variant="destructive" size="sm" onClick={() => abrirPanel('eliminar', o.id)}>
                    Eliminar
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TablaDatos>
      </div>
    </section>
  );
}
