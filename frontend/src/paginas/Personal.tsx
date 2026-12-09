import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { EyeIcon, IdCardIcon, PencilIcon, Trash2Icon } from 'lucide-react';
import { api, leerErrorApi } from '../api/cliente';
import { Alerta } from '@/componentes/Alerta';
import { Buscador } from '@/componentes/Buscador';
import { Campo } from '@/componentes/Campo';
import { Dialogo } from '@/componentes/Dialogo';
import { BotonNuevo } from '@/componentes/BotonNuevo';
import { DialogoConfirmacion } from '@/componentes/DialogoConfirmacion';
import { DialogoDetalle } from '@/componentes/DialogoDetalle';
import { DialogoFormulario } from '@/componentes/DialogoFormulario';
import { EncabezadoPagina } from '@/componentes/EncabezadoPagina';
import { MenuAcciones } from '@/componentes/MenuAcciones';
import { TablaDatos } from '@/componentes/TablaDatos';
import { BotonBuscar, BotonLimpiarFiltros } from '@/componentes/BotonesFiltro';
import { Button } from '@/componentes/ui/button';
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

const CAMPOS: Array<{ clave: Exclude<keyof Formulario, 'rol'>; etiqueta: string; tipo?: string }> = [
  { clave: 'nombreCompleto', etiqueta: 'Nombre completo' },
  { clave: 'dni', etiqueta: 'DNI' },
  { clave: 'direccion', etiqueta: 'Dirección' },
  { clave: 'telefono', etiqueta: 'Teléfono' },
  { clave: 'cargo', etiqueta: 'Cargo' },
  { clave: 'sueldo', etiqueta: 'Sueldo (S/)', tipo: 'number' },
];

export default function Personal() {
  const [abierto, setAbierto] = useState(false);
  const [datos, setDatos] = useState<Formulario>(VACIO);
  // El criterio es el que se aplicó al buscar (undefined = todos).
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

  // MOD-08 en solo lectura.
  const detalle = useQuery({
    queryKey: ['empleados', 'detalle', detalleId],
    queryFn: async () => (await api.get<DetalleEmpleado>(`/empleados/${detalleId}`)).data,
    enabled: detalleId !== null,
    gcTime: 0,
  });

  // El backend valida y responde los mensajes de registro.
  const registro = useMutation({
    mutationFn: async (d: Formulario) =>
      (await api.post<{ mensaje: string; codigoEmpleado: string }>('/empleados', d)).data,
    onSuccess: (r) => {
      toast.success(`${r.mensaje} Código: ${r.codigoEmpleado}.`);
      setAbierto(false);
      setDatos(VACIO);
      return consultas.invalidateQueries({ queryKey: ['empleados'] });
    },
  });
  const guardando = registro.isPending;
  const error = registro.error ? leerErrorApi(registro.error) : null;

  // El backend verifica referencias (RN-PER-05) antes del DELETE.
  const baja = useMutation({
    mutationFn: async (id: number) => (await api.delete<{ mensaje: string }>(`/empleados/${id}`)).data,
    onSuccess: (r) => {
      toast.success(r.mensaje);
      return consultas.invalidateQueries({ queryKey: ['empleados'] });
    },
    // Con referencias, se cierra el diálogo y se informa en la página.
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

  const nuevo = () => {
    setAbierto(true);
    setErrorBaja(null);
    registro.reset();
  };

  // Cancelar descarta los datos sin escribir en la BD.
  const cancelar = () => {
    setAbierto(false);
    setDatos(VACIO);
    registro.reset();
  };

  // El backend responde el mensaje de criterio vacío.
  const buscar = (e: FormEvent) => {
    e.preventDefault();
    setCriterio(texto);
  };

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
        acciones={<BotonNuevo entidad="empleado" onClick={nuevo} />}
      />

      {errorBaja && <Alerta tono="error">{errorBaja}</Alerta>}

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold">Empleados</h2>
          <form className="flex w-full flex-wrap items-center gap-2 sm:w-auto" onSubmit={buscar}>
            <Buscador
              etiqueta="Buscar empleado"
              placeholder="Nombre completo, DNI o cargo"
              valor={texto}
              alCambiar={setTexto}
              className="sm:w-72"
            />
            <BotonBuscar />
            <BotonLimpiarFiltros onClick={limpiarFiltro} />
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
                        setErrorBaja(null);
                        setEdicionId(e.id);
                      },
                    },
                    {
                      etiqueta: 'Eliminar',
                      icono: Trash2Icon,
                      destructiva: true,
                      alSeleccionar: () => {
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

      {abierto && (
        <DialogoFormulario
          titulo="Nuevo empleado"
          icono={IdCardIcon}
          ancho="amplio"
          alCerrar={cancelar}
          alEnviar={() => registro.mutate(datos)}
          enviando={guardando}
          error={errorGeneral?.mensaje}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            {CAMPOS.map((c) => (
              <Campo key={c.clave} id={`empleado-${c.clave}`} etiqueta={c.etiqueta} error={errorCampo(c.clave)}>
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
            <Campo id="empleado-rol" etiqueta="Rol" error={errorCampo('rol')}>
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
        </DialogoFormulario>
      )}

      {detalleId !== null && (
        <DialogoDetalle
          icono={IdCardIcon}
          titulo="Detalle del empleado"
          subtitulo={detalle.data?.nombreCompleto}
          ancho="normal"
          alCerrar={() => setDetalleId(null)}
          secciones={
            detalle.data
              ? [
                  {
                    campos: [
                      { etiqueta: 'Código', valor: detalle.data.codigo },
                      { etiqueta: 'Nombre completo', valor: detalle.data.nombreCompleto },
                      { etiqueta: 'DNI', valor: detalle.data.dni },
                      { etiqueta: 'Rol asignado', valor: ROLES[detalle.data.rol] ?? detalle.data.rol },
                      { etiqueta: 'Cargo', valor: detalle.data.cargo },
                      { etiqueta: 'Sueldo', valor: detalle.data.sueldo === null ? 'Sin sueldo vigente' : soles(detalle.data.sueldo) },
                      { etiqueta: 'Dirección', valor: detalle.data.direccion, completo: true },
                      { etiqueta: 'Teléfono', valor: detalle.data.telefono },
                    ],
                  },
                ]
              : []
          }
        >
          {detalle.isPending && <p className="text-sm text-muted-foreground">Cargando…</p>}
          {errorDetalle && <Alerta tono="error">{errorDetalle.mensaje}</Alerta>}
        </DialogoDetalle>
      )}

      {aEliminar && (
        <DialogoConfirmacion
          titulo="Eliminar empleado"
          descripcion={`¿Está seguro de que desea eliminar el registro del empleado ${aEliminar.nombreCompleto} con DNI ${aEliminar.dni}? Esta acción es permanente e irreversible. El registro eliminado no podrá recuperarse y deberá ser creado nuevamente si se requiere en el futuro.`}
          procesando={baja.isPending}
          alConfirmar={() => baja.mutate(aEliminar.id)}
          alCerrar={() => setAEliminar(null)}
        />
      )}

      {edicionId !== null && (
        <ModalEdicion
          empleadoId={edicionId}
          alCerrar={() => setEdicionId(null)}
          alGuardar={(mensaje) => {
            setEdicionId(null);
            toast.success(mensaje);
          }}
        />
      )}
    </section>
  );
}

// Carga el empleado y muestra el formulario solo cuando hay datos.
function ModalEdicion(props: { empleadoId: number; alCerrar: () => void; alGuardar: (mensaje: string) => void }) {
  const empleado = useQuery({
    queryKey: ['empleados', 'detalle', props.empleadoId],
    queryFn: async () => (await api.get<DetalleEmpleado>(`/empleados/${props.empleadoId}`)).data,
    gcTime: 0,
  });
  const errorCarga = empleado.error ? leerErrorApi(empleado.error) : null;

  if (empleado.data) return <FormularioEdicion empleado={empleado.data} alCerrar={props.alCerrar} alGuardar={props.alGuardar} />;
  return (
    <Dialogo
      titulo="Editar empleado"
      icono={PencilIcon}
      ancho="amplio"
      alCerrar={props.alCerrar}
      pie={
        <Button variant="secondary" onClick={props.alCerrar}>
          Cancelar
        </Button>
      }
    >
      {empleado.isPending && <p className="text-sm text-muted-foreground">Cargando…</p>}
      {errorCarga && <Alerta tono="error">{errorCarga.mensaje}</Alerta>}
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

  // El backend valida los datos y la versión.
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

  const editables: Array<{ clave: keyof typeof datos; etiqueta: string; tipo?: string }> = [
    { clave: 'direccion', etiqueta: 'Dirección' },
    { clave: 'telefono', etiqueta: 'Teléfono' },
    { clave: 'cargo', etiqueta: 'Cargo' },
    { clave: 'sueldo', etiqueta: 'Sueldo (S/)', tipo: 'number' },
  ];
  // El mensaje va junto al campo que el backend señala; si no hay campo visible, va en un aviso general.
  const errorCampo = (campo: string) => (error?.campo === campo ? error.mensaje : undefined);
  const errorGeneral = error && !(error.campo && editables.some((c) => c.clave === error.campo)) ? error : null;

  return (
    <DialogoFormulario
      titulo="Editar empleado"
      icono={PencilIcon}
      ancho="amplio"
      alCerrar={props.alCerrar}
      alEnviar={() => edicion.mutate()}
      enviando={guardando}
      error={errorGeneral?.mensaje}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {/* Nombre, DNI y rol son de solo lectura: el rol se cambia en Gestión de Permisos. */}
        <Campo id="edicion-nombre" etiqueta="Nombre completo">
          <Input value={empleado.nombreCompleto} disabled readOnly />
        </Campo>
        <Campo id="edicion-dni" etiqueta="DNI">
          <Input value={empleado.dni} disabled readOnly />
        </Campo>
        <Campo id="edicion-rol" etiqueta="Rol">
          <Input value={ROLES[empleado.rol] ?? empleado.rol} disabled readOnly />
        </Campo>
        {editables.map((c) => (
          <Campo key={c.clave} id={`edicion-${c.clave}`} etiqueta={c.etiqueta} error={errorCampo(c.clave)}>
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
    </DialogoFormulario>
  );
}
