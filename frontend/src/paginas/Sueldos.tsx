import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent, type ReactNode } from 'react';
import { PencilIcon, PlusIcon, Trash2Icon, WalletIcon } from 'lucide-react';
import { api, leerErrorApi } from '../api/cliente';
import { Alerta } from '@/componentes/Alerta';
import { Campo } from '@/componentes/Campo';
import { Dialogo } from '@/componentes/Dialogo';
import { EncabezadoPagina } from '@/componentes/EncabezadoPagina';
import { MenuAcciones } from '@/componentes/MenuAcciones';
import { TablaDatos } from '@/componentes/TablaDatos';
import { Button } from '@/componentes/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/componentes/ui/card';
import { Input } from '@/componentes/ui/input';
import { Label } from '@/componentes/ui/label';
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

// Ficha de solo lectura: etiqueta gris y valor, en dos columnas.
function Ficha({ children }: { children: ReactNode }) {
  return <dl className="grid grid-cols-[minmax(0,9rem)_1fr] gap-x-4 gap-y-2 text-sm">{children}</dl>;
}

function Dato({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <>
      <dt className="text-muted-foreground">{etiqueta}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </>
  );
}

const Codigo = ({ children }: { children: ReactNode }) => <span className="text-sm font-normal text-muted-foreground">{children}</span>;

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

  return (
    <section className="flex flex-col gap-6">
      <EncabezadoPagina icono={WalletIcon} titulo="Sueldos" descripcion="Gestión de sueldos base y pagos de sueldo del personal." />
      <Tabs value={pestana} onValueChange={(v) => setPestana(v as (typeof PESTANAS)[number]['clave'])}>
        <TabsList>
          {PESTANAS.map((p) => (
            <TabsTrigger key={p.clave} value={p.clave}>
              {p.titulo}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="sueldos">
          <SueldosBase />
        </TabsContent>
        <TabsContent value="pagos">
          <PagosSueldo />
        </TabsContent>
      </Tabs>
    </section>
  );
}

// INT-044: TBL-33 y registro de sueldo base (ILA-0044); BTN-03 abre MOD-20 (ILA-0046) y BTN-04 abre MOD-21 (ILA-0047).
function SueldosBase() {
  const [abierto, setAbierto] = useState(false);
  const [datos, setDatos] = useState(VACIO);
  const [exito, setExito] = useState<string | null>(null);
  const [enEdicion, setEnEdicion] = useState<FilaSueldo | null>(null);
  const [aEliminar, setAEliminar] = useState<FilaSueldo | null>(null);
  // MSG-115 y MSG-127: se muestran fuera del modal, que ya se cerró.
  const [errorEdicion, setErrorEdicion] = useState<string | null>(null);
  const consultas = useQueryClient();

  const lista = useQuery({
    queryKey: ['sueldos', 'lista'],
    queryFn: async () => (await api.get<FilaSueldo[]>('/sueldos')).data,
  });
  // SEL-26: se carga al abrir el formulario (BTN-98).
  const empleados = useQuery({
    queryKey: ['sueldos', 'empleados'],
    queryFn: async () => (await api.get<OpcionEmpleado[]>('/sueldos/empleados')).data,
    enabled: abierto,
  });

  // BTN-01: el backend valida MSG-122, MSG-123 y MSG-124.
  const registro = useMutation({
    mutationFn: async () => (await api.post<{ mensaje: string }>('/sueldos', datos)).data,
    onSuccess: (r) => {
      setExito(r.mensaje); // MSG-125
      setDatos(VACIO);
      return consultas.invalidateQueries({ queryKey: ['sueldos'] });
    },
  });
  // BTN-20: el backend responde MSG-128 o MSG-127; en ambos casos se cierra MOD-21 y se refresca TBL-33.
  const baja = useMutation({
    mutationFn: async (id: number) => (await api.delete<{ mensaje: string }>(`/sueldos/${id}`)).data,
    onSuccess: (r) => setExito(r.mensaje),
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

  // BTN-98
  const nuevo = () => {
    setAbierto(true);
    setExito(null);
    setErrorEdicion(null);
    registro.reset();
  };

  // BTN-03
  const editar = (s: FilaSueldo) => {
    setExito(null);
    setErrorEdicion(null);
    setEnEdicion(s);
  };

  // BTN-04
  const pedirBaja = (s: FilaSueldo) => {
    setExito(null);
    setErrorEdicion(null);
    setAEliminar(s);
  };

  // BTN-02: descarta los datos sin escribir en la BD.
  const cancelar = () => {
    setAbierto(false);
    setDatos(VACIO);
    registro.reset();
  };

  const guardar = (e: FormEvent) => {
    e.preventDefault();
    setExito(null);
    registro.mutate();
  };

  return (
    <div className="flex flex-col gap-4">
      {!abierto && (
        <div className="flex justify-end">
          <Button onClick={nuevo}>
            <PlusIcon data-icon="inline-start" />
            Nuevo sueldo
          </Button>
        </div>
      )}

      {exito && <Alerta tono="exito">{exito}</Alerta>}
      {errorEdicion && <Alerta tono="error">{errorEdicion}</Alerta>}
      {errorLista && <Alerta tono="error">{leerErrorApi(errorLista).mensaje}</Alerta>}

      {abierto && (
        <form onSubmit={guardar} noValidate>
          <Card>
            <CardHeader>
              <CardTitle>Nuevo sueldo base</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {empleados.isSuccess && opciones.length === 0 && (
                <Alerta tono="aviso">
                  No existen empleados activos registrados. Registre al menos un empleado antes de asignar sueldos.
                </Alerta>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <Campo id="sueldo-empleado" etiqueta="Empleado (SEL-26)" error={errorCampo('empleadoId')} className="sm:col-span-2">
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
                <Campo id="sueldo-monto" etiqueta="Monto (S/) (INP-54)" error={errorCampo('monto')}>
                  <Input
                    type="number"
                    min={0}
                    step="0.01"
                    value={datos.monto}
                    onChange={(e) => setDatos((d) => ({ ...d, monto: e.target.value }))}
                    disabled={guardando}
                  />
                </Campo>
                <Campo id="sueldo-vigencia" etiqueta="Fecha de vigencia (INP-71)" error={errorCampo('fechaVigencia')}>
                  <Input
                    type="date"
                    value={datos.fechaVigencia}
                    onChange={(e) => setDatos((d) => ({ ...d, fechaVigencia: e.target.value }))}
                    disabled={guardando}
                  />
                </Campo>
              </div>
              {errorGeneral && <Alerta tono="error">{errorGeneral.mensaje}</Alerta>}
            </CardContent>
            <CardFooter>
              <Button variant="secondary" onClick={cancelar} disabled={guardando}>
                Cancelar
              </Button>
              <Button type="submit" disabled={guardando}>
                {guardando ? 'Guardando…' : 'Guardar'}
              </Button>
            </CardFooter>
          </Card>
        </form>
      )}

      <div className="flex flex-col gap-3">
        <h2 className="text-base font-semibold">
          Sueldos base por empleado <Codigo>(TBL-33)</Codigo>
        </h2>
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
                    // BTN-03
                    { etiqueta: 'Editar', icono: PencilIcon, alSeleccionar: () => editar(s) },
                    // BTN-04
                    { etiqueta: 'Eliminar', icono: Trash2Icon, destructiva: true, alSeleccionar: () => pedirBaja(s) },
                  ]}
                />
              </TableCell>
            </TableRow>
          ))}
        </TablaDatos>
      </div>

      {aEliminar && (
        <Dialogo
          titulo={
            <>
              Eliminar sueldo base <Codigo>(MOD-21)</Codigo>
            </>
          }
          alCerrar={() => !baja.isPending && setAEliminar(null)}
          pie={
            <>
              <Button variant="secondary" onClick={() => setAEliminar(null)} disabled={baja.isPending}>
                Cancelar
              </Button>
              <Button variant="destructive" onClick={() => baja.mutate(aEliminar.id)} disabled={baja.isPending}>
                {baja.isPending ? 'Eliminando…' : 'Confirmar eliminación'}
              </Button>
            </>
          }
        >
          <Ficha>
            <Dato etiqueta="Empleado">
              {aEliminar.codigoEmpleado} · {aEliminar.empleado}
            </Dato>
            <Dato etiqueta="Monto">{soles(aEliminar.monto)}</Dato>
            <Dato etiqueta="Fecha de vigencia">{fecha(aEliminar.fechaVigencia)}</Dato>
          </Ficha>
          <Alerta tono="aviso">¿Está seguro de eliminar el registro de sueldo de este empleado? Esta acción no se puede deshacer.</Alerta>
        </Dialogo>
      )}

      {enEdicion && (
        <ModalEdicionSueldo
          sueldo={enEdicion}
          alCerrar={() => setEnEdicion(null)}
          alTerminar={(r) => {
            setEnEdicion(null);
            if (r.ok) setExito(r.mensaje); // MSG-116
            else setErrorEdicion(r.mensaje); // MSG-115
          }}
        />
      )}
    </div>
  );
}

// MOD-20 (ILA-0046): SEL-26 en solo lectura; monto (INP-54) y fecha de vigencia (INP-71) editables.
function ModalEdicionSueldo(props: {
  sueldo: FilaSueldo;
  alCerrar: () => void;
  alTerminar: (r: { ok: boolean; mensaje: string }) => void;
}) {
  const { sueldo } = props;
  const [datos, setDatos] = useState({ monto: String(sueldo.monto), fechaVigencia: sueldo.fechaVigencia });
  const consultas = useQueryClient();

  // BTN-01: el backend valida MSG-122, MSG-123 y MSG-115.
  const edicion = useMutation({
    mutationFn: async () => (await api.put<{ mensaje: string }>(`/sueldos/${sueldo.id}`, datos)).data,
    onSuccess: async (r) => {
      await consultas.invalidateQueries({ queryKey: ['sueldos'] });
      props.alTerminar({ ok: true, mensaje: r.mensaje });
    },
    onError: async (e) => {
      const error = leerErrorApi(e);
      if (error.codigo !== 'MSG-115') return;
      // Paso 6: cierra MOD-20 y refresca TBL-33.
      await consultas.invalidateQueries({ queryKey: ['sueldos'] });
      props.alTerminar({ ok: false, mensaje: error.mensaje });
    },
  });
  const guardando = edicion.isPending;
  const error = edicion.error ? leerErrorApi(edicion.error) : null;
  const errorCampo = (campo: string) => (error?.campo === campo ? error.mensaje : undefined);
  // MSG-115 se muestra fuera del modal; el resto va junto al campo o en un aviso general.
  const errorGeneral =
    error && error.codigo !== 'MSG-115' && !(error.campo && ['monto', 'fechaVigencia'].includes(error.campo)) ? error : null;

  const guardar = (e: FormEvent) => {
    e.preventDefault();
    edicion.mutate();
  };

  // BTN-02: cierra sin escribir.
  const cerrar = () => !guardando && props.alCerrar();

  return (
    <Dialogo
      titulo={
        <>
          Editar sueldo base <Codigo>(MOD-20)</Codigo>
        </>
      }
      alCerrar={cerrar}
    >
      <form onSubmit={guardar} noValidate className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo id="edicion-empleado" etiqueta="Empleado (SEL-26)" className="sm:col-span-2">
            <Input value={`${sueldo.codigoEmpleado} · ${sueldo.empleado}`} disabled readOnly />
          </Campo>
          <Campo id="edicion-monto" etiqueta="Monto (S/) (INP-54)" error={errorCampo('monto')}>
            <Input
              type="number"
              min={0}
              step="0.01"
              value={datos.monto}
              onChange={(e) => setDatos((d) => ({ ...d, monto: e.target.value }))}
              disabled={guardando}
            />
          </Campo>
          <Campo id="edicion-vigencia" etiqueta="Fecha de vigencia (INP-71)" error={errorCampo('fechaVigencia')}>
            <Input
              type="date"
              value={datos.fechaVigencia}
              onChange={(e) => setDatos((d) => ({ ...d, fechaVigencia: e.target.value }))}
              disabled={guardando}
            />
          </Campo>
        </div>

        {errorGeneral && <Alerta tono="error">{errorGeneral.mensaje}</Alerta>}

        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="secondary" onClick={cerrar} disabled={guardando}>
            Cancelar
          </Button>
          <Button type="submit" disabled={guardando}>
            {guardando ? 'Guardando…' : 'Guardar'}
          </Button>
        </div>
      </form>
    </Dialogo>
  );
}

// INT-048: registro de pago (ILA-0048) e INT-045: historial TBL-34 con filtros (ILA-0045).
function PagosSueldo() {
  const [abierto, setAbierto] = useState(false);
  const [datos, setDatos] = useState({ empleadoId: '', monto: '', fechaPago: '' });
  const [exito, setExito] = useState<string | null>(null);
  // filtro: lo que el Gerente está eligiendo; aplicado: lo último buscado con BTN-13 (null = sin búsqueda).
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
  // SEL-26 del filtro: todos los empleados, tengan o no sueldo vigente.
  const todos = useQuery({
    queryKey: ['sueldos', 'empleados'],
    queryFn: async () => (await api.get<OpcionEmpleado[]>('/sueldos/empleados')).data,
  });
  // SEL-26: solo empleados con sueldo vigente.
  const empleados = useQuery({
    queryKey: ['sueldos', 'pagos', 'empleados'],
    queryFn: async () => (await api.get<EmpleadoConSueldo[]>('/pagos-sueldo/empleados')).data,
    enabled: abierto,
  });
  const opciones = empleados.data ?? [];
  // LBL-32: sueldo base vigente como referencia (no obliga al monto).
  const referencia = opciones.find((o) => String(o.id) === datos.empleadoId);

  // BTN-01: el backend valida MSG-129, MSG-130 y MSG-131.
  const registro = useMutation({
    mutationFn: async () => (await api.post<{ mensaje: string }>('/pagos-sueldo', datos)).data,
    onSuccess: (r) => {
      setExito(r.mensaje); // MSG-132
      setDatos({ empleadoId: '', monto: '', fechaPago: '' });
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

  // BTN-13: MSG-113 se valida aquí antes de consultar (el backend lo vuelve a validar).
  const buscar = (e: FormEvent) => {
    e.preventDefault();
    if (filtro.desde && filtro.hasta && filtro.desde > filtro.hasta) {
      setErrorFiltro(MSG_113);
      return;
    }
    setErrorFiltro(null);
    setAplicado({ ...filtro });
  };

  // BTN-16: restaura el listado completo.
  const limpiarFiltros = () => {
    setFiltro(SIN_FILTRO);
    setAplicado(null);
    setErrorFiltro(null);
  };

  const nuevo = () => {
    setAbierto(true);
    setExito(null);
    registro.reset();
  };

  // BTN-02
  const cancelar = () => {
    setAbierto(false);
    setDatos({ empleadoId: '', monto: '', fechaPago: '' });
    registro.reset();
  };

  const guardar = (e: FormEvent) => {
    e.preventDefault();
    setExito(null);
    registro.mutate();
  };

  return (
    <div className="flex flex-col gap-4">
      {!abierto && (
        <div className="flex justify-end">
          <Button onClick={nuevo}>
            <PlusIcon data-icon="inline-start" />
            Registrar pago
          </Button>
        </div>
      )}

      {exito && <Alerta tono="exito">{exito}</Alerta>}
      {errorLista && <Alerta tono="error">{leerErrorApi(errorLista).mensaje}</Alerta>}

      {abierto && (
        <form onSubmit={guardar} noValidate>
          <Card>
            <CardHeader>
              <CardTitle>Registrar pago de sueldo</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {empleados.isSuccess && opciones.length === 0 && (
                <Alerta tono="aviso">
                  No existen empleados con sueldo base vigente registrado. Registre un sueldo base antes de continuar.
                </Alerta>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <Campo
                  id="pago-empleado"
                  etiqueta="Empleado (SEL-26)"
                  error={errorCampo('empleadoId')}
                  ayuda={`Sueldo base vigente (LBL-32): ${referencia ? soles(referencia.sueldo) : '—'}`}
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
                <Campo id="pago-monto" etiqueta="Monto del pago (S/) (INP-72)" error={errorCampo('monto')}>
                  <Input
                    type="number"
                    min={0}
                    step="0.01"
                    value={datos.monto}
                    onChange={(e) => setDatos((d) => ({ ...d, monto: e.target.value }))}
                    disabled={guardando}
                  />
                </Campo>
                <Campo id="pago-fecha" etiqueta="Fecha del pago (INP-73)" error={errorCampo('fechaPago')}>
                  <Input
                    type="date"
                    value={datos.fechaPago}
                    onChange={(e) => setDatos((d) => ({ ...d, fechaPago: e.target.value }))}
                    disabled={guardando}
                  />
                </Campo>
              </div>
              {errorGeneral && <Alerta tono="error">{errorGeneral.mensaje}</Alerta>}
            </CardContent>
            <CardFooter>
              <Button variant="secondary" onClick={cancelar} disabled={guardando}>
                Cancelar
              </Button>
              <Button type="submit" disabled={guardando}>
                {guardando ? 'Guardando…' : 'Guardar'}
              </Button>
            </CardFooter>
          </Card>
        </form>
      )}

      <div className="flex flex-col gap-3">
        <h2 className="text-base font-semibold">
          Historial de pagos <Codigo>(TBL-34)</Codigo>
        </h2>
        <form className="flex flex-wrap items-end gap-3" onSubmit={buscar} noValidate>
          <div className="flex min-w-48 flex-col gap-1.5">
            <Label htmlFor="filtro-empleado">
              Empleado <Codigo>(SEL-26)</Codigo>
            </Label>
            <NativeSelect id="filtro-empleado" value={filtro.empleadoId} onChange={(e) => setFiltro((f) => ({ ...f, empleadoId: e.target.value }))}>
              <option value="">{todos.isPending ? 'Cargando…' : 'Todos los empleados'}</option>
              {(todos.data ?? []).map((o) => (
                <option key={o.id} value={o.id}>
                  {o.codigo} · {o.nombreCompleto}
                </option>
              ))}
            </NativeSelect>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="filtro-desde">
              Desde <Codigo>(SEL-14)</Codigo>
            </Label>
            <Input
              id="filtro-desde"
              type="date"
              value={filtro.desde}
              onChange={(e) => setFiltro((f) => ({ ...f, desde: e.target.value }))}
              aria-invalid={!!errorFiltro}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="filtro-hasta">
              Hasta <Codigo>(SEL-14)</Codigo>
            </Label>
            <Input
              id="filtro-hasta"
              type="date"
              value={filtro.hasta}
              onChange={(e) => setFiltro((f) => ({ ...f, hasta: e.target.value }))}
              aria-invalid={!!errorFiltro}
            />
          </div>
          <Button type="submit" disabled={lista.isFetching}>
            Buscar
          </Button>
          <Button variant="ghost" onClick={limpiarFiltros}>
            Limpiar filtros
          </Button>
        </form>
        {errorFiltro && <Alerta tono="error">{errorFiltro}</Alerta>}
        <TablaDatos
          columnas={['Código', 'Empleado', 'Monto', 'Fecha de pago', { contenido: 'Acciones', className: 'text-right' }]}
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
              <TableCell className="text-right text-muted-foreground">—</TableCell>
            </TableRow>
          ))}
        </TablaDatos>
      </div>
    </div>
  );
}
