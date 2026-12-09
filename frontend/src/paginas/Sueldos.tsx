import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { BanknoteIcon, PencilIcon, Trash2Icon, WalletIcon } from 'lucide-react';
import { api, leerErrorApi } from '../api/cliente';
import { Alerta } from '@/componentes/Alerta';
import { Campo } from '@/componentes/Campo';
import { BotonNuevo } from '@/componentes/BotonNuevo';
import { DialogoConfirmacion } from '@/componentes/DialogoConfirmacion';
import { DialogoFormulario } from '@/componentes/DialogoFormulario';
import { EncabezadoPagina } from '@/componentes/EncabezadoPagina';
import { MenuAcciones } from '@/componentes/MenuAcciones';
import { TablaDatos } from '@/componentes/TablaDatos';
import { Button } from '@/componentes/ui/button';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import { TableCell, TableRow } from '@/componentes/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/componentes/ui/tabs';

// Gestión de Sueldos (EDU-0011, solo el Gerente): sueldos base INT-044 (ILA-0044) con edición MOD-20 (ILA-0046) y eliminación MOD-21 (ILA-0047), pagos INT-048 (ILA-0048) e historial INT-045 (ILA-0045).

interface FilaSueldo {
  id: number;
  empleadoId: number;
  codigoEmpleado: string;
  empleado: string;
  monto: number;
  fechaVigencia: string;
}

interface OpcionEmpleado {
  id: number;
  codigo: string;
  nombreCompleto: string;
  tieneSueldoVigente: boolean;
}

const VACIO = { empleadoId: '', monto: '', fechaVigencia: '' };

const soles = (n: number) => `S/ ${n.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
// AAAA-MM-DD -> DD/MM/AAAA sin pasar por Date (evita el desfase de zona horaria).
const fecha = (iso: string) => iso.split('-').reverse().join('/');

interface FilaPago {
  id: number;
  empleadoId: number;
  codigoEmpleado: string;
  empleado: string;
  monto: number;
  fechaPago: string;
}

interface EmpleadoConSueldo {
  id: number;
  codigo: string;
  nombreCompleto: string;
  sueldo: number;
}

// SEL-26 (empleado) y SEL-14 (período) de ILA-0045; vacío = sin ese filtro.
interface FiltroPagos {
  empleadoId: string;
  desde: string;
  hasta: string;
}

const SIN_FILTRO: FiltroPagos = { empleadoId: '', desde: '', hasta: '' };
const MSG_113 = 'El periodo seleccionado no es válido. La fecha inicial no puede ser posterior a la fecha final.';
const MSG_114 = 'No se encontraron pagos registrados para los criterios seleccionados.';

const PESTANAS = [
  { clave: 'sueldos', titulo: 'Sueldos base' },
  { clave: 'pagos', titulo: 'Pagos' },
] as const;

export default function Sueldos() {
  const [pestana, setPestana] = useState<(typeof PESTANAS)[number]['clave']>('sueldos');
  // El botón "Nuevo …" del encabezado corresponde a la pestaña activa y abre su formulario.
  const [altaAbierta, setAltaAbierta] = useState(false);

  const cambiarPestana = (clave: (typeof PESTANAS)[number]['clave']) => {
    setAltaAbierta(false);
    setPestana(clave);
  };

  return (
    <section className="flex flex-col gap-6">
      <EncabezadoPagina
        icono={WalletIcon}
        titulo="Sueldos"
        descripcion="Gestión de sueldos base y pagos de sueldo del personal."
        acciones={<BotonNuevo entidad={pestana === 'sueldos' ? 'sueldo' : 'pago'} onClick={() => setAltaAbierta(true)} />}
      />
      <Tabs value={pestana} onValueChange={(v) => cambiarPestana(v as (typeof PESTANAS)[number]['clave'])}>
        <TabsList>
          {PESTANAS.map((p) => (
            <TabsTrigger key={p.clave} value={p.clave}>
              {p.titulo}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="sueldos">
          <SueldosBase abierto={altaAbierta} alCerrarAlta={() => setAltaAbierta(false)} />
        </TabsContent>
        <TabsContent value="pagos">
          <PagosSueldo abierto={altaAbierta} alCerrarAlta={() => setAltaAbierta(false)} />
        </TabsContent>
      </Tabs>
    </section>
  );
}

// Sueldos base (ILA-0044) con edición (ILA-0046) y eliminación (ILA-0047).
function SueldosBase({ abierto, alCerrarAlta }: { abierto: boolean; alCerrarAlta: () => void }) {
  const [datos, setDatos] = useState(VACIO);
  const [enEdicion, setEnEdicion] = useState<FilaSueldo | null>(null);
  const [aEliminar, setAEliminar] = useState<FilaSueldo | null>(null);
  // Estos errores se muestran fuera del diálogo, que ya se cerró.
  const [errorEdicion, setErrorEdicion] = useState<string | null>(null);
  const consultas = useQueryClient();

  const lista = useQuery({
    queryKey: ['sueldos', 'lista'],
    queryFn: async () => (await api.get<FilaSueldo[]>('/sueldos')).data,
  });
  // Los empleados se cargan al abrir el formulario.
  const empleados = useQuery({
    queryKey: ['sueldos', 'empleados'],
    queryFn: async () => (await api.get<OpcionEmpleado[]>('/sueldos/empleados')).data,
    enabled: abierto,
  });

  // El backend valida los datos del sueldo.
  const registro = useMutation({
    mutationFn: async () => (await api.post<{ mensaje: string }>('/sueldos', datos)).data,
    onSuccess: (r) => {
      toast.success(r.mensaje);
      setDatos(VACIO);
      alCerrarAlta();
      return consultas.invalidateQueries({ queryKey: ['sueldos'] });
    },
  });
  // El backend responde éxito o conflicto; en ambos casos se cierra el diálogo y se refresca la tabla.
  const baja = useMutation({
    mutationFn: async (id: number) => (await api.delete<{ mensaje: string }>(`/sueldos/${id}`)).data,
    onSuccess: (r) => toast.success(r.mensaje),
    onError: (e) => setErrorEdicion(leerErrorApi(e).mensaje),
    onSettled: () => {
      setAEliminar(null);
      return consultas.invalidateQueries({ queryKey: ['sueldos'] });
    },
  });

  const guardando = registro.isPending;
  const error = registro.error ? leerErrorApi(registro.error) : null;
  const errorLista = lista.error ?? empleados.error;
  // El mensaje va junto al campo que el backend señala; si no hay campo visible, va en un aviso general.
  const errorCampo = (campo: string) => (error?.campo === campo ? error.mensaje : undefined);
  const errorGeneral = error && !(error.campo && ['empleadoId', 'monto', 'fechaVigencia'].includes(error.campo)) ? error : null;
  const sueldos = lista.data ?? [];
  const opciones = empleados.data ?? [];

  // Cancelar descarta los datos sin escribir en la BD.
  const cancelar = () => {
    alCerrarAlta();
    setDatos(VACIO);
    registro.reset();
  };

  return (
    <div className="flex flex-col gap-4">
      {errorEdicion && <Alerta tono="error">{errorEdicion}</Alerta>}
      {errorLista && <Alerta tono="error">{leerErrorApi(errorLista).mensaje}</Alerta>}

      <div className="flex flex-col gap-3">
        <h2 className="text-base font-semibold">Sueldos base por empleado</h2>
        <TablaDatos
          columnas={['Código', 'Empleado', 'Monto', 'Fecha de vigencia', { contenido: 'Acciones', className: 'text-right' }]}
          filas={sueldos.length}
          cargando={lista.isPending}
          vacio={{ titulo: 'Sin sueldos', descripcion: 'Aún no hay sueldos base registrados.' }}
        >
          {sueldos.map((s) => (
            <TableRow key={s.id}>
              <TableCell>{s.codigoEmpleado}</TableCell>
              <TableCell className="font-medium">{s.empleado}</TableCell>
              <TableCell>{soles(s.monto)}</TableCell>
              <TableCell>{fecha(s.fechaVigencia)}</TableCell>
              <TableCell className="text-right">
                <MenuAcciones
                  etiqueta={`Acciones de ${s.empleado}`}
                  acciones={[
                    {
                      etiqueta: 'Editar',
                      icono: PencilIcon,
                      alSeleccionar: () => {
                        setErrorEdicion(null);
                        setEnEdicion(s);
                      },
                    },
                    {
                      etiqueta: 'Eliminar',
                      icono: Trash2Icon,
                      destructiva: true,
                      alSeleccionar: () => {
                        setErrorEdicion(null);
                        setAEliminar(s);
                      },
                    },
                  ]}
                />
              </TableCell>
            </TableRow>
          ))}
        </TablaDatos>
      </div>

      {abierto && (
        <DialogoFormulario
          titulo="Nuevo sueldo base"
          icono={WalletIcon}
          alCerrar={cancelar}
          alEnviar={() => registro.mutate()}
          enviando={guardando}
          error={errorGeneral?.mensaje}
        >
          {empleados.isSuccess && opciones.length === 0 && (
            <Alerta tono="aviso">
              No existen empleados activos registrados. Registre al menos un empleado antes de asignar sueldos.
            </Alerta>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo id="sueldo-empleado" etiqueta="Empleado" error={errorCampo('empleadoId')} className="sm:col-span-2">
              <NativeSelect
                value={datos.empleadoId}
                onChange={(e) => setDatos((d) => ({ ...d, empleadoId: e.target.value }))}
                disabled={guardando}
              >
                <option value="">{empleados.isPending ? 'Cargando…' : 'Seleccione un empleado…'}</option>
                {opciones.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.codigo} · {o.nombreCompleto}
                    {o.tieneSueldoVigente ? ' (ya tiene sueldo vigente)' : ''}
                  </option>
                ))}
              </NativeSelect>
            </Campo>
            <Campo id="sueldo-monto" etiqueta="Monto (S/)" error={errorCampo('monto')}>
              <Input
                type="number"
                min={0}
                step="0.01"
                value={datos.monto}
                onChange={(e) => setDatos((d) => ({ ...d, monto: e.target.value }))}
                disabled={guardando}
              />
            </Campo>
            <Campo id="sueldo-vigencia" etiqueta="Fecha de vigencia" error={errorCampo('fechaVigencia')}>
              <Input
                type="date"
                value={datos.fechaVigencia}
                onChange={(e) => setDatos((d) => ({ ...d, fechaVigencia: e.target.value }))}
                disabled={guardando}
              />
            </Campo>
          </div>
        </DialogoFormulario>
      )}

      {aEliminar && (
        <DialogoConfirmacion
          titulo="Eliminar sueldo base"
          descripcion="¿Está seguro de eliminar el registro de sueldo de este empleado? Esta acción no se puede deshacer."
          procesando={baja.isPending}
          alConfirmar={() => baja.mutate(aEliminar.id)}
          alCerrar={() => setAEliminar(null)}
        >
          <p className="text-sm">
            {aEliminar.codigoEmpleado} · {aEliminar.empleado} — {soles(aEliminar.monto)} desde {fecha(aEliminar.fechaVigencia)}
          </p>
        </DialogoConfirmacion>
      )}

      {enEdicion && (
        <ModalEdicionSueldo
          sueldo={enEdicion}
          alCerrar={() => setEnEdicion(null)}
          alTerminar={(r) => {
            setEnEdicion(null);
            if (r.ok) toast.success(r.mensaje);
            else setErrorEdicion(r.mensaje);
          }}
        />
      )}
    </div>
  );
}

// Edición: el empleado es de solo lectura; monto y fecha de vigencia son editables.
function ModalEdicionSueldo(props: {
  sueldo: FilaSueldo;
  alCerrar: () => void;
  alTerminar: (r: { ok: boolean; mensaje: string }) => void;
}) {
  const { sueldo } = props;
  const [datos, setDatos] = useState({ monto: String(sueldo.monto), fechaVigencia: sueldo.fechaVigencia });
  const consultas = useQueryClient();

  // El backend valida los datos y el conflicto de edición.
  const edicion = useMutation({
    mutationFn: async () => (await api.put<{ mensaje: string }>(`/sueldos/${sueldo.id}`, datos)).data,
    onSuccess: async (r) => {
      await consultas.invalidateQueries({ queryKey: ['sueldos'] });
      props.alTerminar({ ok: true, mensaje: r.mensaje });
    },
    onError: async (e) => {
      const error = leerErrorApi(e);
      if (error.codigo !== 'MSG-115') return;
      // El conflicto cierra el diálogo y refresca la tabla.
      await consultas.invalidateQueries({ queryKey: ['sueldos'] });
      props.alTerminar({ ok: false, mensaje: error.mensaje });
    },
  });
  const guardando = edicion.isPending;
  const error = edicion.error ? leerErrorApi(edicion.error) : null;
  const errorCampo = (campo: string) => (error?.campo === campo ? error.mensaje : undefined);
  // El conflicto se muestra fuera del diálogo; el resto va junto al campo o en un aviso general.
  const errorGeneral =
    error && error.codigo !== 'MSG-115' && !(error.campo && ['monto', 'fechaVigencia'].includes(error.campo)) ? error : null;

  return (
    <DialogoFormulario
      titulo="Editar sueldo base"
      icono={PencilIcon}
      alCerrar={props.alCerrar}
      alEnviar={() => edicion.mutate()}
      enviando={guardando}
      error={errorGeneral?.mensaje}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo id="edicion-empleado" etiqueta="Empleado" className="sm:col-span-2">
          <Input value={`${sueldo.codigoEmpleado} · ${sueldo.empleado}`} disabled readOnly />
        </Campo>
        <Campo id="edicion-monto" etiqueta="Monto (S/)" error={errorCampo('monto')}>
          <Input
            type="number"
            min={0}
            step="0.01"
            value={datos.monto}
            onChange={(e) => setDatos((d) => ({ ...d, monto: e.target.value }))}
            disabled={guardando}
          />
        </Campo>
        <Campo id="edicion-vigencia" etiqueta="Fecha de vigencia" error={errorCampo('fechaVigencia')}>
          <Input
            type="date"
            value={datos.fechaVigencia}
            onChange={(e) => setDatos((d) => ({ ...d, fechaVigencia: e.target.value }))}
            disabled={guardando}
          />
        </Campo>
      </div>
    </DialogoFormulario>
  );
}

// Registro de pago (ILA-0048) e historial con filtros (ILA-0045).
function PagosSueldo({ abierto, alCerrarAlta }: { abierto: boolean; alCerrarAlta: () => void }) {
  const [datos, setDatos] = useState({ empleadoId: '', monto: '', fechaPago: '' });
  // filtro: lo que el Gerente está eligiendo; aplicado: lo último buscado (null = sin búsqueda).
  const [filtro, setFiltro] = useState<FiltroPagos>(SIN_FILTRO);
  const [aplicado, setAplicado] = useState<FiltroPagos | null>(null);
  const [errorFiltro, setErrorFiltro] = useState<string | null>(null);
  const consultas = useQueryClient();

  const lista = useQuery({
    queryKey: ['sueldos', 'pagos', 'historial', aplicado],
    queryFn: async () => {
      const params = Object.fromEntries(Object.entries(aplicado ?? {}).filter(([, v]) => v !== ''));
      return (await api.get<FilaPago[]>('/pagos-sueldo', { params })).data;
    },
    // Conserva las filas anteriores mientras llega la nueva búsqueda (sin parpadeo).
    placeholderData: (anteriores) => anteriores,
  });
  // El filtro lista todos los empleados, tengan o no sueldo vigente.
  const todos = useQuery({
    queryKey: ['sueldos', 'empleados'],
    queryFn: async () => (await api.get<OpcionEmpleado[]>('/sueldos/empleados')).data,
  });
  // El formulario solo ofrece empleados con sueldo vigente.
  const empleados = useQuery({
    queryKey: ['sueldos', 'pagos', 'empleados'],
    queryFn: async () => (await api.get<EmpleadoConSueldo[]>('/pagos-sueldo/empleados')).data,
    enabled: abierto,
  });
  const opciones = empleados.data ?? [];
  // El sueldo base vigente sirve de referencia (no obliga al monto).
  const referencia = opciones.find((o) => String(o.id) === datos.empleadoId);

  // El backend valida los datos del pago.
  const registro = useMutation({
    mutationFn: async () => (await api.post<{ mensaje: string }>('/pagos-sueldo', datos)).data,
    onSuccess: (r) => {
      toast.success(r.mensaje);
      setDatos({ empleadoId: '', monto: '', fechaPago: '' });
      alCerrarAlta();
      return consultas.invalidateQueries({ queryKey: ['sueldos', 'pagos'] });
    },
  });
  const guardando = registro.isPending;
  const error = registro.error ? leerErrorApi(registro.error) : null;
  const errorLista = lista.error ?? empleados.error ?? todos.error;
  // El mensaje va junto al campo que el backend señala; si no hay campo visible, va en un aviso general.
  const errorCampo = (campo: string) => (error?.campo === campo ? error.mensaje : undefined);
  const errorGeneral = error && !(error.campo && ['empleadoId', 'monto', 'fechaPago'].includes(error.campo)) ? error : null;
  const pagos = lista.data ?? [];

  // El período inválido se valida aquí antes de consultar (el backend lo vuelve a validar).
  const buscar = (e: FormEvent) => {
    e.preventDefault();
    if (filtro.desde && filtro.hasta && filtro.desde > filtro.hasta) {
      setErrorFiltro(MSG_113);
      return;
    }
    setErrorFiltro(null);
    setAplicado({ ...filtro });
  };

  // Restaura el listado completo.
  const limpiarFiltros = () => {
    setFiltro(SIN_FILTRO);
    setAplicado(null);
    setErrorFiltro(null);
  };

  const cancelar = () => {
    alCerrarAlta();
    setDatos({ empleadoId: '', monto: '', fechaPago: '' });
    registro.reset();
  };

  return (
    <div className="flex flex-col gap-4">
      {errorLista && <Alerta tono="error">{leerErrorApi(errorLista).mensaje}</Alerta>}

      <div className="flex flex-col gap-3">
        <h2 className="text-base font-semibold">Historial de pagos</h2>
        <form className="flex flex-wrap items-end gap-3" onSubmit={buscar} noValidate>
          <Campo id="filtro-empleado" etiqueta="Empleado" className="min-w-48">
            <NativeSelect value={filtro.empleadoId} onChange={(e) => setFiltro((f) => ({ ...f, empleadoId: e.target.value }))}>
              <option value="">{todos.isPending ? 'Cargando…' : 'Todos los empleados'}</option>
              {(todos.data ?? []).map((o) => (
                <option key={o.id} value={o.id}>
                  {o.codigo} · {o.nombreCompleto}
                </option>
              ))}
            </NativeSelect>
          </Campo>
          <Campo id="filtro-desde" etiqueta="Desde">
            <Input
              type="date"
              value={filtro.desde}
              onChange={(e) => setFiltro((f) => ({ ...f, desde: e.target.value }))}
              aria-invalid={!!errorFiltro}
            />
          </Campo>
          <Campo id="filtro-hasta" etiqueta="Hasta">
            <Input
              type="date"
              value={filtro.hasta}
              onChange={(e) => setFiltro((f) => ({ ...f, hasta: e.target.value }))}
              aria-invalid={!!errorFiltro}
            />
          </Campo>
          <Button type="submit" disabled={lista.isFetching}>
            Buscar
          </Button>
          <Button variant="ghost" onClick={limpiarFiltros}>
            Limpiar filtros
          </Button>
        </form>
        {errorFiltro && <Alerta tono="error">{errorFiltro}</Alerta>}
        <TablaDatos
          columnas={['Código', 'Empleado', 'Monto', 'Fecha de pago']}
          filas={pagos.length}
          cargando={lista.isPending}
          vacio={aplicado ? { titulo: 'Sin resultados', descripcion: MSG_114 } : { titulo: 'Sin pagos', descripcion: 'Aún no hay pagos registrados.' }}
        >
          {pagos.map((p) => (
            <TableRow key={p.id}>
              <TableCell>{p.codigoEmpleado}</TableCell>
              <TableCell className="font-medium">{p.empleado}</TableCell>
              <TableCell>{soles(p.monto)}</TableCell>
              <TableCell>{fecha(p.fechaPago)}</TableCell>
            </TableRow>
          ))}
        </TablaDatos>
      </div>

      {abierto && (
        <DialogoFormulario
          titulo="Registrar pago de sueldo"
          icono={BanknoteIcon}
          alCerrar={cancelar}
          alEnviar={() => registro.mutate()}
          enviando={guardando}
          error={errorGeneral?.mensaje}
        >
          {empleados.isSuccess && opciones.length === 0 && (
            <Alerta tono="aviso">
              No existen empleados con sueldo base vigente registrado. Registre un sueldo base antes de continuar.
            </Alerta>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo
              id="pago-empleado"
              etiqueta="Empleado"
              error={errorCampo('empleadoId')}
              ayuda={`Sueldo base vigente: ${referencia ? soles(referencia.sueldo) : '—'}`}
              className="sm:col-span-2"
            >
              <NativeSelect
                value={datos.empleadoId}
                onChange={(e) => setDatos((d) => ({ ...d, empleadoId: e.target.value }))}
                disabled={guardando}
              >
                <option value="">{empleados.isPending ? 'Cargando…' : 'Seleccione un empleado…'}</option>
                {opciones.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.codigo} · {o.nombreCompleto}
                  </option>
                ))}
              </NativeSelect>
            </Campo>
            <Campo id="pago-monto" etiqueta="Monto del pago (S/)" error={errorCampo('monto')}>
              <Input
                type="number"
                min={0}
                step="0.01"
                value={datos.monto}
                onChange={(e) => setDatos((d) => ({ ...d, monto: e.target.value }))}
                disabled={guardando}
              />
            </Campo>
            <Campo id="pago-fecha" etiqueta="Fecha del pago" error={errorCampo('fechaPago')}>
              <Input
                type="date"
                value={datos.fechaPago}
                onChange={(e) => setDatos((d) => ({ ...d, fechaPago: e.target.value }))}
                disabled={guardando}
              />
            </Campo>
          </div>
        </DialogoFormulario>
      )}
    </div>
  );
}
