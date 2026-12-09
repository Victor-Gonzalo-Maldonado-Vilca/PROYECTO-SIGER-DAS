import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent, type ReactNode } from 'react';
import { EyeIcon, IdCardIcon, PencilIcon, PlusIcon, Trash2Icon } from 'lucide-react';
import { api, leerErrorApi } from '../api/cliente';
import { Alerta } from '@/componentes/Alerta';
import { Buscador } from '@/componentes/Buscador';
import { Campo } from '@/componentes/Campo';
import { Dialogo } from '@/componentes/Dialogo';
import { EncabezadoPagina } from '@/componentes/EncabezadoPagina';
import { MenuAcciones } from '@/componentes/MenuAcciones';
import { TablaDatos } from '@/componentes/TablaDatos';
import { Button } from '@/componentes/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/componentes/ui/card';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import { TableCell, TableRow } from '@/componentes/ui/table';

// Gestión de Personal: registro (ILA-0027), consulta MOD-08 (ILA-0028), edición MOD-09 (ILA-0029) y baja MOD-10 (ILA-0030).

interface FilaEmpleado {
  id: number;
  codigo: string;
  nombreCompleto: string;
  dni: string;
  cargo: string;
  rol: string;
}

interface DetalleEmpleado extends FilaEmpleado {
  direccion: string;
  telefono: string;
  sueldo: number | null;
  version: number;
}

const soles = (n: number) => `S/ ${n.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const ROLES: Record<string, string> = { GERENTE: 'Gerente', VENDEDOR: 'Vendedor', MECANICO: 'Mecánico' };

const VACIO = { nombreCompleto: '', dni: '', direccion: '', telefono: '', cargo: '', sueldo: '', rol: '' };
type Formulario = typeof VACIO;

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

const CAMPOS: Array<{ clave: Exclude<keyof Formulario, 'rol'>; etiqueta: string; codigo: string; tipo?: string }> = [
  { clave: 'nombreCompleto', etiqueta: 'Nombre completo', codigo: 'INP-49' },
  { clave: 'dni', etiqueta: 'DNI', codigo: 'INP-50' },
  { clave: 'direccion', etiqueta: 'Dirección', codigo: 'INP-51' },
  { clave: 'telefono', etiqueta: 'Teléfono', codigo: 'INP-52' },
  { clave: 'cargo', etiqueta: 'Cargo', codigo: 'INP-53' },
  { clave: 'sueldo', etiqueta: 'Sueldo (S/)', codigo: 'INP-54', tipo: 'number' },
];

export default function Personal() {
  const [abierto, setAbierto] = useState(false);
  const [datos, setDatos] = useState<Formulario>(VACIO);
  const [exito, setExito] = useState<string | null>(null);
  // INP-55: texto escrito; criterio es el que se aplicó con BTN-13 (undefined = todos).
  const [texto, setTexto] = useState('');
  const [criterio, setCriterio] = useState<string | undefined>(undefined);
  const [detalleId, setDetalleId] = useState<number | null>(null);
  const [edicionId, setEdicionId] = useState<number | null>(null);
  const [aEliminar, setAEliminar] = useState<FilaEmpleado | null>(null);
  const [errorBaja, setErrorBaja] = useState<string | null>(null);
  const consultas = useQueryClient();

  const lista = useQuery({
    queryKey: ['empleados', 'lista', criterio],
    queryFn: async () =>
      (await api.get<FilaEmpleado[]>('/empleados', { params: criterio === undefined ? {} : { q: criterio } })).data,
  });

  // BTN-42: MOD-08 en solo lectura.
  const detalle = useQuery({
    queryKey: ['empleados', 'detalle', detalleId],
    queryFn: async () => (await api.get<DetalleEmpleado>(`/empleados/${detalleId}`)).data,
    enabled: detalleId !== null,
    gcTime: 0,
  });

  // BTN-01: pasos 6 a 11; el backend valida y responde MSG-85 a MSG-89.
  const registro = useMutation({
    mutationFn: async (d: Formulario) =>
      (await api.post<{ mensaje: string; codigoEmpleado: string }>('/empleados', d)).data,
    onSuccess: (r) => {
      setExito(`${r.mensaje} Código: ${r.codigoEmpleado}.`);
      setDatos(VACIO);
      return consultas.invalidateQueries({ queryKey: ['empleados'] });
    },
  });
  const guardando = registro.isPending;
  const error = registro.error ? leerErrorApi(registro.error) : null;

  // BTN-45: el backend verifica referencias (RN-PER-05) antes del DELETE.
  const baja = useMutation({
    mutationFn: async (id: number) => (await api.delete<{ mensaje: string }>(`/empleados/${id}`)).data,
    onSuccess: (r) => {
      setExito(r.mensaje); // paso 10: MSG-93
      return consultas.invalidateQueries({ queryKey: ['empleados'] });
    },
    // ESP-0030 paso 4: con referencias, se cierra MOD-10 y se informa.
    onError: (e) => {
      const fallo = leerErrorApi(e);
      setErrorBaja(fallo.mensaje);
      return consultas.invalidateQueries({ queryKey: ['empleados'] });
    },
    onSettled: () => setAEliminar(null),
  });
  const errorLista = lista.error ? leerErrorApi(lista.error) : null;
  const empleados = lista.data ?? [];

  const cambiar = (clave: keyof Formulario, valor: string) => setDatos((d) => ({ ...d, [clave]: valor }));

  // BTN-41
  const nuevo = () => {
    setAbierto(true);
    setExito(null);
    setErrorBaja(null);
    registro.reset();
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
    registro.mutate(datos);
  };

  // BTN-13: el backend responde MSG-91 si el criterio está vacío.
  const buscar = (e: FormEvent) => {
    e.preventDefault();
    setCriterio(texto);
  };

  // BTN-16
  const limpiarFiltro = () => {
    setTexto('');
    setCriterio(undefined);
  };

  const errorDetalle = detalle.error ? leerErrorApi(detalle.error) : null;
  const vacio =
    criterio === undefined
      ? 'No se encontraron empleados registrados en el sistema. Puede iniciar el registro de un nuevo empleado.'
      : 'No se encontraron empleados que coincidan con el criterio de búsqueda ingresado. Verifique el dato e intente nuevamente.';

  // El mensaje va junto al campo que el backend señala; si no hay campo visible, va en un aviso general.
  const camposVisibles: string[] = [...CAMPOS.map((c) => c.clave), 'rol'];
  const errorCampo = (campo: string) => (error?.campo === campo ? error.mensaje : undefined);
  const errorGeneral = error && !(error.campo && camposVisibles.includes(error.campo)) ? error : null;

  return (
    <section className="flex flex-col gap-6">
      <EncabezadoPagina
        icono={IdCardIcon}
        titulo="Personal"
        descripcion="Registro, consulta, edición y baja de empleados."
        acciones={
          !abierto && (
            <Button onClick={nuevo}>
              <PlusIcon data-icon="inline-start" />
              Nuevo empleado
            </Button>
          )
        }
      />

      {exito && <Alerta tono="exito">{exito}</Alerta>}
      {errorBaja && <Alerta tono="error">{errorBaja}</Alerta>}

      {abierto && (
        <form onSubmit={guardar} noValidate>
          <Card>
            <CardHeader>
              <CardTitle>Nuevo empleado</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                {CAMPOS.map((c) => (
                  <Campo key={c.clave} id={`empleado-${c.clave}`} etiqueta={`${c.etiqueta} (${c.codigo})`} error={errorCampo(c.clave)}>
                    <Input
                      type={c.tipo ?? 'text'}
                      inputMode={c.clave === 'dni' || c.clave === 'telefono' ? 'numeric' : undefined}
                      min={c.tipo === 'number' ? 0 : undefined}
                      step={c.tipo === 'number' ? '0.01' : undefined}
                      maxLength={c.clave === 'dni' ? 8 : undefined}
                      value={datos[c.clave]}
                      onChange={(e) => cambiar(c.clave, e.target.value)}
                      disabled={guardando}
                    />
                  </Campo>
                ))}
                <Campo id="empleado-rol" etiqueta="Rol (SEL-16)" error={errorCampo('rol')}>
                  <NativeSelect value={datos.rol} onChange={(e) => cambiar('rol', e.target.value)} disabled={guardando}>
                    <option value="">Seleccione un rol…</option>
                    {Object.entries(ROLES).map(([valor, nombre]) => (
                      <option key={valor} value={valor}>
                        {nombre}
                      </option>
                    ))}
                  </NativeSelect>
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
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold">
            Empleados <span className="text-sm font-normal text-muted-foreground">(TBL-25)</span>
          </h2>
          <form className="flex w-full flex-wrap items-center gap-2 sm:w-auto" onSubmit={buscar}>
            <Buscador
              etiqueta="Buscar empleado (INP-55)"
              placeholder="Nombre completo, DNI o cargo"
              valor={texto}
              alCambiar={setTexto}
              className="sm:w-72"
            />
            <Button type="submit">Buscar</Button>
            <Button variant="ghost" onClick={limpiarFiltro}>
              Limpiar filtro
            </Button>
          </form>
        </div>
        {errorLista && <Alerta tono="error">{errorLista.mensaje}</Alerta>}
        <TablaDatos
          columnas={['Código', 'Nombre completo', 'DNI', 'Cargo', 'Rol', { contenido: 'Acciones', className: 'text-right' }]}
          filas={empleados.length}
          cargando={lista.isPending}
          vacio={errorLista ? { titulo: '—' } : { titulo: criterio === undefined ? 'Sin empleados' : 'Sin resultados', descripcion: vacio }}
        >
          {empleados.map((e) => (
            <TableRow key={e.id}>
              <TableCell>{e.codigo}</TableCell>
              <TableCell className="font-medium">{e.nombreCompleto}</TableCell>
              <TableCell>{e.dni}</TableCell>
              <TableCell>{e.cargo}</TableCell>
              <TableCell>{ROLES[e.rol] ?? e.rol}</TableCell>
              <TableCell className="text-right">
                <MenuAcciones
                  etiqueta={`Acciones de ${e.nombreCompleto}`}
                  acciones={[
                    { etiqueta: 'Ver detalle', icono: EyeIcon, alSeleccionar: () => setDetalleId(e.id) },
                    {
                      etiqueta: 'Editar',
                      icono: PencilIcon,
                      alSeleccionar: () => {
                        setExito(null);
                        setErrorBaja(null);
                        setEdicionId(e.id);
                      },
                    },
                    {
                      etiqueta: 'Eliminar',
                      icono: Trash2Icon,
                      destructiva: true,
                      alSeleccionar: () => {
                        setExito(null);
                        setErrorBaja(null);
                        setAEliminar(e);
                      },
                    },
                  ]}
                />
              </TableCell>
            </TableRow>
          ))}
        </TablaDatos>
      </div>

      {detalleId !== null && (
        <Dialogo
          titulo={
            <>
              Detalle del empleado <span className="text-sm font-normal text-muted-foreground">(MOD-08)</span>
            </>
          }
          alCerrar={() => setDetalleId(null)}
          pie={
            <Button variant="secondary" onClick={() => setDetalleId(null)}>
              Cerrar
            </Button>
          }
        >
          {detalle.isPending && <p className="text-sm text-muted-foreground">Cargando…</p>}
          {errorDetalle && <Alerta tono="error">{errorDetalle.mensaje}</Alerta>}
          {detalle.data && (
            <Ficha>
              <Dato etiqueta="Código">{detalle.data.codigo}</Dato>
              <Dato etiqueta="Nombre completo">{detalle.data.nombreCompleto}</Dato>
              <Dato etiqueta="DNI">{detalle.data.dni}</Dato>
              <Dato etiqueta="Dirección">{detalle.data.direccion}</Dato>
              <Dato etiqueta="Teléfono">{detalle.data.telefono}</Dato>
              <Dato etiqueta="Cargo">{detalle.data.cargo}</Dato>
              <Dato etiqueta="Sueldo">{detalle.data.sueldo === null ? 'Sin sueldo vigente' : soles(detalle.data.sueldo)}</Dato>
              <Dato etiqueta="Rol asignado">{ROLES[detalle.data.rol] ?? detalle.data.rol}</Dato>
            </Ficha>
          )}
        </Dialogo>
      )}

      {aEliminar && (
        <Dialogo
          titulo={
            <>
              Eliminar empleado <span className="text-sm font-normal text-muted-foreground">(MOD-10)</span>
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
            <Dato etiqueta="Nombre completo">{aEliminar.nombreCompleto}</Dato>
            <Dato etiqueta="DNI">{aEliminar.dni}</Dato>
          </Ficha>
          {/* LBL-17 */}
          <Alerta tono="aviso">
            ¿Está seguro de que desea eliminar el registro del empleado {aEliminar.nombreCompleto} con DNI {aEliminar.dni}?
            Esta acción es permanente e irreversible. El registro eliminado no podrá recuperarse y deberá ser creado
            nuevamente si se requiere en el futuro.
          </Alerta>
        </Dialogo>
      )}

      {edicionId !== null && (
        <ModalEdicion
          empleadoId={edicionId}
          alCerrar={() => setEdicionId(null)}
          alGuardar={(mensaje) => {
            setEdicionId(null);
            setExito(mensaje); // paso 14: MSG-92
          }}
        />
      )}
    </section>
  );
}

// MOD-09 (ILA-0029): carga el empleado y muestra el formulario solo cuando hay datos.
function ModalEdicion(props: { empleadoId: number; alCerrar: () => void; alGuardar: (mensaje: string) => void }) {
  const empleado = useQuery({
    queryKey: ['empleados', 'detalle', props.empleadoId],
    queryFn: async () => (await api.get<DetalleEmpleado>(`/empleados/${props.empleadoId}`)).data,
    gcTime: 0,
  });
  const errorCarga = empleado.error ? leerErrorApi(empleado.error) : null;

  return (
    <Dialogo
      titulo={
        <>
          Editar empleado <span className="text-sm font-normal text-muted-foreground">(MOD-09)</span>
        </>
      }
      alCerrar={props.alCerrar}
      ancho="amplio"
    >
      {empleado.isPending && <p className="text-sm text-muted-foreground">Cargando…</p>}
      {errorCarga && <Alerta tono="error">{errorCarga.mensaje}</Alerta>}
      {empleado.data ? (
        <FormularioEdicion empleado={empleado.data} alCerrar={props.alCerrar} alGuardar={props.alGuardar} />
      ) : (
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="secondary" onClick={props.alCerrar}>
            Cancelar
          </Button>
        </div>
      )}
    </Dialogo>
  );
}

function FormularioEdicion(props: { empleado: DetalleEmpleado; alCerrar: () => void; alGuardar: (mensaje: string) => void }) {
  const { empleado } = props;
  const [datos, setDatos] = useState({
    direccion: empleado.direccion,
    telefono: empleado.telefono,
    cargo: empleado.cargo,
    sueldo: empleado.sueldo === null ? '' : String(empleado.sueldo),
  });
  const consultas = useQueryClient();

  // BTN-01: pasos 10 a 14; el backend valida MSG-85 y MSG-87.
  const edicion = useMutation({
    mutationFn: async () =>
      (await api.put<{ mensaje: string }>(`/empleados/${empleado.id}`, { ...datos, version: empleado.version })).data,
    onSuccess: async (r) => {
      await consultas.invalidateQueries({ queryKey: ['empleados'] });
      props.alGuardar(r.mensaje);
    },
  });
  const guardando = edicion.isPending;
  const error = edicion.error ? leerErrorApi(edicion.error) : null;

  const guardar = (e: FormEvent) => {
    e.preventDefault();
    edicion.mutate();
  };

  const editables: Array<{ clave: keyof typeof datos; etiqueta: string; codigo: string; tipo?: string }> = [
    { clave: 'direccion', etiqueta: 'Dirección', codigo: 'INP-51' },
    { clave: 'telefono', etiqueta: 'Teléfono', codigo: 'INP-52' },
    { clave: 'cargo', etiqueta: 'Cargo', codigo: 'INP-53' },
    { clave: 'sueldo', etiqueta: 'Sueldo (S/)', codigo: 'INP-54', tipo: 'number' },
  ];
  // El mensaje va junto al campo que el backend señala; si no hay campo visible, va en un aviso general.
  const errorCampo = (campo: string) => (error?.campo === campo ? error.mensaje : undefined);
  const errorGeneral = error && !(error.campo && editables.some((c) => c.clave === error.campo)) ? error : null;

  return (
    <form onSubmit={guardar} noValidate className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {/* INP-49, INP-50 y SEL-16 en solo lectura: el rol se cambia en Gestión de Permisos (EDU-0008). */}
        <Campo id="edicion-nombre" etiqueta="Nombre completo (INP-49)">
          <Input value={empleado.nombreCompleto} disabled readOnly />
        </Campo>
        <Campo id="edicion-dni" etiqueta="DNI (INP-50)">
          <Input value={empleado.dni} disabled readOnly />
        </Campo>
        <Campo id="edicion-rol" etiqueta="Rol (SEL-16)">
          <Input value={ROLES[empleado.rol] ?? empleado.rol} disabled readOnly />
        </Campo>
        {editables.map((c) => (
          <Campo key={c.clave} id={`edicion-${c.clave}`} etiqueta={`${c.etiqueta} (${c.codigo})`} error={errorCampo(c.clave)}>
            <Input
              type={c.tipo ?? 'text'}
              inputMode={c.clave === 'telefono' ? 'numeric' : undefined}
              min={c.tipo === 'number' ? 0 : undefined}
              step={c.tipo === 'number' ? '0.01' : undefined}
              value={datos[c.clave]}
              onChange={(e) => setDatos((d) => ({ ...d, [c.clave]: e.target.value }))}
              disabled={guardando}
            />
          </Campo>
        ))}
      </div>

      {errorGeneral && <Alerta tono="error">{errorGeneral.mensaje}</Alerta>}

      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="secondary" onClick={props.alCerrar} disabled={guardando}>
          Cancelar
        </Button>
        <Button type="submit" disabled={guardando}>
          {guardando ? 'Guardando…' : 'Guardar'}
        </Button>
      </div>
    </form>
  );
}
