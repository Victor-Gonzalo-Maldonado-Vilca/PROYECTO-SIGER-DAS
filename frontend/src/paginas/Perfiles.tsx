import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Campo, REJILLA } from '@/componentes/Campo';
import { ConfirmDialog } from '@/componentes/ConfirmDialog';
import { DataTable, type Columna } from '@/componentes/DataTable';
import { Mensaje } from '@/componentes/Mensaje';
import { Modal } from '@/componentes/Modal';
import { PageHeader } from '@/componentes/PageHeader';
import { Acciones, Ficha, SUPERFICIE, TituloSeccion } from '@/componentes/Panel';
import { Cargando, Sutil } from '@/componentes/PersonalSutil';
import { StatusBadge } from '@/componentes/StatusBadge';
import { Button } from '@/componentes/ui/button';
import { Checkbox } from '@/componentes/ui/checkbox';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import { Textarea } from '@/componentes/ui/textarea';
import { cn } from '@/lib/utils';
import { api, leerErrorApi } from '../api/cliente';

// Gestión de Permisos (MOD-01, EDU-0008): registro INT-031 (ILA-0031 / CU-SEG-07), consulta INT-032 con MOD-11 (ILA-0032 / CU-SEG-08)
// edición INT-033 con MOD-12 (ILA-0033 / CU-SEG-09) y eliminación INT-034 con MOD-13 (ILA-0034 / CU-SEG-10).

type Rol = 'GERENTE' | 'VENDEDOR' | 'MECANICO';

interface FilaPerfil {
  id: number;
  codigo: string;
  nombre: string;
  rol: Rol;
  descripcion: string | null;
  modulos: string[];
  version: number;
}

interface Modulo {
  codigo: string;
  nombre: string;
  esFinanciero: boolean;
  soloGerente: boolean;
}

const ROLES: Record<Rol, string> = { GERENTE: 'Gerente', VENDEDOR: 'Vendedor', MECANICO: 'Mecánico' };
const VACIO = { nombre: '', rol: '' as Rol | '', descripcion: '', modulos: [] as string[] };
const MSG_98 = 'No se encontraron perfiles de permisos registrados en el sistema. Puede iniciar el registro de un nuevo perfil.';
const MSG_99 = 'No se encontraron perfiles que coincidan con el criterio de búsqueda ingresado. Verifique el dato e intente nuevamente.';
const CRITERIO_VACIO = 'Debe ingresar un criterio de búsqueda válido.';

export default function Perfiles() {
  const [abierto, setAbierto] = useState(false);
  const [datos, setDatos] = useState(VACIO);
  const [exito, setExito] = useState<string | null>(null);
  // ILA-0032: INP-58 (texto escrito), criterio aplicado con BTN-13 y perfil abierto en MOD-11.
  const [texto, setTexto] = useState('');
  const [criterio, setCriterio] = useState<string | undefined>(undefined);
  const [avisoBusqueda, setAvisoBusqueda] = useState<string | null>(null);
  const [detalle, setDetalle] = useState<FilaPerfil | null>(null);
  // ILA-0033: perfil abierto en MOD-12.
  const [aEditar, setAEditar] = useState<FilaPerfil | null>(null);
  // ILA-0034: perfil validado por BTN-49 y abierto en MOD-13, y el error que impide eliminar.
  const [aEliminar, setAEliminar] = useState<FilaPerfil | null>(null);
  const [errorBaja, setErrorBaja] = useState<string | null>(null);
  const consultas = useQueryClient();

  // ILA-0032 pasos 2 a 9: TBL-26 por código, filtrada por INP-58.
  const lista = useQuery({
    queryKey: ['perfiles', 'lista', criterio],
    queryFn: async () => (await api.get<FilaPerfil[]>('/perfiles', { params: criterio ? { q: criterio } : {} })).data,
    placeholderData: (anteriores) => anteriores,
  });
  // Paso 6: CHK-01 con los módulos de Tab_modulo.
  const catalogo = useQuery({
    queryKey: ['perfiles', 'modulos'],
    queryFn: async () => (await api.get<Modulo[]>('/perfiles/modulos')).data,
  });

  // BTN-01: el backend valida MSG-94, MSG-95, MSG-96 y la restricción de los módulos solo para Gerente.
  const registro = useMutation({
    mutationFn: async () => (await api.post<{ mensaje: string }>('/perfiles', datos)).data,
    onSuccess: async (r) => {
      setExito(r.mensaje); // MSG-97
      setDatos(VACIO);
      // Paso 18: también refresca SEL-37 de la pantalla Usuarios.
      await consultas.invalidateQueries({ queryKey: ['perfiles'] });
      await consultas.invalidateQueries({ queryKey: ['cuentas', 'opciones'] });
    },
  });

  // BTN-49 (pasos 5 a 7): el backend verifica las cuentas del perfil antes de abrir MOD-13; si las hay, MSG-101.
  const verificacion = useMutation({
    mutationFn: async (p: FilaPerfil) => (await api.get(`/perfiles/${p.id}/eliminacion`)).data,
    onSuccess: (_r, p) => setAEliminar(p),
    onError: (e) => setErrorBaja(leerErrorApi(e).mensaje),
  });

  // BTN-50: el backend vuelve a contar las cuentas (ESP-0034 paso 5).
  const baja = useMutation({
    mutationFn: async (id: number) => (await api.delete<{ mensaje: string }>(`/perfiles/${id}`)).data,
    onSuccess: (r) => setExito(r.mensaje), // MSG-102
    onError: (e) => setErrorBaja(leerErrorApi(e).mensaje),
    // En ambos casos se cierra MOD-13 y se refresca TBL-26.
    onSettled: async () => {
      setAEliminar(null);
      await consultas.invalidateQueries({ queryKey: ['perfiles'] });
      await consultas.invalidateQueries({ queryKey: ['cuentas', 'opciones'] });
    },
  });

  const pedirEliminacion = (p: FilaPerfil) => {
    setExito(null);
    setErrorBaja(null);
    verificacion.mutate(p);
  };

  const guardando = registro.isPending;
  const error = registro.error ? leerErrorApi(registro.error) : null;
  const invalido = (campo: string) => error?.campo === campo;
  const modulos = catalogo.data ?? [];
  const perfiles = lista.data ?? [];
  const nombreModulo = (codigo: string) => modulos.find((m) => m.codigo === codigo)?.nombre ?? codigo;

  const elegirRol = (rol: Rol | '') =>
    setDatos((d) => ({
      ...d,
      rol,
      // Al dejar de ser Gerente se desmarcan los módulos que ya no puede tener.
      modulos: rol === 'GERENTE' ? d.modulos : d.modulos.filter((c) => !modulos.find((m) => m.codigo === c)?.soloGerente),
    }));

  const alternar = (codigo: string) => setDatos((d) => ({ ...d, modulos: alternarModulo(d.modulos, codigo) }));

  // BTN-46
  const nuevo = () => {
    setAbierto(true);
    setExito(null);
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
    registro.mutate();
  };

  // BTN-13: con INP-58 vacío no se consulta (ESP-0032 paso 2).
  const buscar = (e: FormEvent) => {
    e.preventDefault();
    const valor = texto.trim();
    if (!valor) {
      setAvisoBusqueda(CRITERIO_VACIO);
      return;
    }
    setAvisoBusqueda(null);
    setCriterio(valor);
  };

  // BTN-16: limpia INP-58 y recarga todos los perfiles.
  const limpiarFiltro = () => {
    setTexto('');
    setAvisoBusqueda(null);
    setCriterio(undefined);
  };

  const columnas: Columna<FilaPerfil>[] = [
    { id: 'codigo', header: 'Código', accessorFn: (p) => p.codigo },
    { id: 'nombre', header: 'Nombre del perfil', accessorFn: (p) => p.nombre },
    { id: 'rol', header: 'Rol asociado', accessorFn: (p) => ROLES[p.rol] },
    {
      id: 'modulos',
      header: 'Módulos habilitados',
      accessorFn: (p) => p.modulos.map(nombreModulo).join(', '),
      meta: { clase: 'min-w-64 whitespace-normal' },
    },
    {
      id: 'acciones',
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      cell: ({ row: { original: p } }) => (
        <div className="flex justify-end gap-1">
          {/* BTN-47 */}
          <Button type="button" variant="ghost" size="sm" onClick={() => setDetalle(p)}>
            Ver detalle
          </Button>
          {/* BTN-48 */}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setExito(null);
              setErrorBaja(null);
              setAEditar(p);
            }}
          >
            Editar
          </Button>
          {/* BTN-49 */}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-destructive-strong"
            onClick={() => pedirEliminacion(p)}
            disabled={verificacion.isPending}
          >
            Eliminar
          </Button>
        </div>
      ),
    },
  ];

  return (
    <section className="flex flex-col gap-section">
      <PageHeader
        titulo="Gestión de Permisos"
        acciones={
          !abierto && (
            <Button type="button" onClick={nuevo}>
              Nuevo perfil
            </Button>
          )
        }
      />

      {exito && <Mensaje tono="exito">{exito}</Mensaje>}
      {errorBaja && <Mensaje tono="error">{errorBaja}</Mensaje>}

      {abierto && (
        <form className={SUPERFICIE} onSubmit={guardar} noValidate>
          <TituloSeccion>Registrar perfil de permisos</TituloSeccion>
          <div className={REJILLA}>
            <Campo etiqueta={<>Nombre del perfil <Sutil>(INP-56)</Sutil></>}>
              <Input
                maxLength={60}
                value={datos.nombre}
                onChange={(e) => setDatos((d) => ({ ...d, nombre: e.target.value }))}
                aria-invalid={invalido('nombre')}
                disabled={guardando}
              />
            </Campo>
            <Campo etiqueta={<>Rol asociado <Sutil>(SEL-17)</Sutil></>}>
              <NativeSelect
                value={datos.rol}
                onChange={(e) => elegirRol(e.target.value as Rol | '')}
                aria-invalid={invalido('rol')}
                disabled={guardando}
              >
                <option value="">Seleccione un rol…</option>
                {(Object.keys(ROLES) as Rol[]).map((r) => (
                  <option key={r} value={r}>
                    {ROLES[r]}
                  </option>
                ))}
              </NativeSelect>
            </Campo>
            <Campo className="col-span-full" etiqueta={<>Descripción del perfil <Sutil>(INP-57)</Sutil></>}>
              <Textarea
                rows={2}
                maxLength={200}
                value={datos.descripcion}
                onChange={(e) => setDatos((d) => ({ ...d, descripcion: e.target.value }))}
                aria-invalid={invalido('descripcion')}
                disabled={guardando}
              />
            </Campo>
          </div>

          <CasillasModulos
            modulos={modulos}
            cargando={catalogo.isPending}
            elegidos={datos.modulos}
            rol={datos.rol}
            invalido={invalido('modulos')}
            deshabilitado={guardando}
            alAlternar={alternar}
          />

          {error && <Mensaje tono="error">{error.mensaje}</Mensaje>}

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
        <TituloSeccion detalle="(TBL-26)">Perfiles registrados</TituloSeccion>
        <form className="flex flex-wrap items-end gap-3" onSubmit={buscar}>
          <Campo etiqueta="Buscar perfil" className="w-full sm:w-72">
            <Input
              placeholder="Nombre del perfil o rol"
              aria-label="Buscar perfil por nombre o rol (INP-58)"
              maxLength={120}
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
            />
          </Campo>
          <Button type="submit" variant="outline">
            Buscar
          </Button>
          <Button type="button" variant="ghost" onClick={limpiarFiltro}>
            Limpiar filtro
          </Button>
        </form>
        {avisoBusqueda && <Mensaje tono="error">{avisoBusqueda}</Mensaje>}
        {(lista.error ?? catalogo.error) && <Mensaje tono="error">{leerErrorApi(lista.error ?? catalogo.error).mensaje}</Mensaje>}
        <DataTable
          columnas={columnas}
          datos={perfiles}
          idDeFila={(p) => String(p.id)}
          cargando={lista.isPending}
          vacio={criterio ? MSG_99 : MSG_98}
          claseDeFila={(p) => ([detalle, aEditar, aEliminar].some((x) => x?.id === p.id) ? 'bg-secondary' : undefined)}
        />
      </section>

      {detalle && (
        <Modal titulo={<>Detalle del perfil de permisos <Sutil>(MOD-11)</Sutil></>} alCerrar={() => setDetalle(null)} soloLectura>
          <Ficha
            filas={[
              ['Código', detalle.codigo],
              ['Nombre del perfil', detalle.nombre],
              ['Rol asociado', ROLES[detalle.rol]],
              ['Descripción', detalle.descripcion ?? 'Sin descripción'],
            ]}
          />
          <h3 data-slot="titulo-bloque" className="text-base font-semibold">
            Módulos
          </h3>
          {/* Pasos 12 y 13 / RN-SEG-13: habilitados con su nombre completo y los restringidos resaltados. */}
          <ul data-slot="lista" className="flex flex-col gap-2 text-sm">
            {modulos.map((m) => {
              const habilitado = detalle.modulos.includes(m.codigo);
              const bloqueadoPorRol = m.soloGerente && detalle.rol !== 'GERENTE';
              return (
                <li key={m.codigo} className={cn('flex flex-wrap items-center gap-2', !habilitado && 'text-muted-foreground')}>
                  <StatusBadge estado={habilitado ? 'ACTIVA' : 'NO_HABILITADO'}>{habilitado ? 'Habilitado' : 'No habilitado'}</StatusBadge>
                  {m.nombre}
                  {m.soloGerente && (
                    <StatusBadge estado="SOLO_GERENTE">
                      {m.esFinanciero ? 'Financiero' : 'Seguridad'} · {bloqueadoPorRol ? 'bloqueado para este rol' : 'solo Gerente'}
                    </StatusBadge>
                  )}
                </li>
              );
            })}
          </ul>
          <Acciones>
            {/* BTN-15 */}
            <Button type="button" variant="outline" onClick={() => setDetalle(null)}>
              Cerrar
            </Button>
          </Acciones>
        </Modal>
      )}

      {/* MOD-13: LBL-18, BTN-02 cancela y BTN-50 confirma. */}
      <ConfirmDialog
        abierto={aEliminar !== null}
        titulo="Eliminar perfil de permisos (MOD-13)"
        descripcion={
          aEliminar && (
            <>
              ¿Está seguro de que desea eliminar el perfil de permisos {aEliminar.nombre} asociado al rol {ROLES[aEliminar.rol]}? Esta
              acción es permanente e irreversible. El perfil eliminado no podrá recuperarse y deberá ser creado nuevamente si se
              requiere en el futuro.
            </>
          )
        }
        textoConfirmar="Confirmar eliminación"
        textoOcupado="Eliminando…"
        ocupado={baja.isPending}
        destructivo
        alConfirmar={() => aEliminar && baja.mutate(aEliminar.id)}
        alCancelar={() => setAEliminar(null)}
      >
        {aEliminar && (
          <Ficha
            filas={[
              ['Nombre del perfil', aEliminar.nombre],
              ['Rol asociado', ROLES[aEliminar.rol]],
            ]}
          />
        )}
      </ConfirmDialog>

      {aEditar && (
        <ModalEdicionPerfil
          perfil={aEditar}
          modulos={modulos}
          alCerrar={() => setAEditar(null)}
          alGuardar={(mensaje) => {
            // Paso 17: cierra MOD-12, TBL-26 ya se refrescó y se muestra MSG-100.
            setAEditar(null);
            setExito(mensaje);
          }}
        />
      )}
    </section>
  );
}

const alternarModulo = (elegidos: string[], codigo: string) =>
  elegidos.includes(codigo) ? elegidos.filter((c) => c !== codigo) : [...elegidos, codigo];

// CHK-01 (ILA-0031 e ILA-0033): sin rol Gerente, los módulos restringidos quedan deshabilitados.
function CasillasModulos(props: {
  modulos: Modulo[];
  cargando: boolean;
  elegidos: string[];
  rol: Rol | '';
  invalido: boolean;
  deshabilitado: boolean;
  alAlternar: (codigo: string) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <fieldset
        className={cn('rounded-md border p-4', props.invalido && 'border-destructive bg-destructive-soft')}
        aria-invalid={props.invalido}
        disabled={props.deshabilitado}
      >
        <legend className="px-1 text-sm font-semibold">
          Módulos habilitados <Sutil>(CHK-01)</Sutil>
        </legend>
        <div className="grid gap-x-4 gap-y-2 sm:grid-cols-2">
          {props.cargando && <Cargando />}
          {props.modulos.map((m) => {
            const bloqueado = m.soloGerente && props.rol !== 'GERENTE';
            return (
              <label key={m.codigo} data-slot="casilla-modulo" className={cn('flex items-center gap-2 text-sm', bloqueado && 'text-muted-foreground')}>
                <Checkbox
                  checked={props.elegidos.includes(m.codigo)}
                  onCheckedChange={() => props.alAlternar(m.codigo)}
                  disabled={bloqueado}
                  aria-invalid={props.invalido}
                />
                {m.nombre}
                {m.soloGerente && <StatusBadge estado="SOLO_GERENTE">Solo Gerente</StatusBadge>}
              </label>
            );
          })}
        </div>
      </fieldset>
      <p data-slot="texto" className="text-sm text-muted-foreground">
        Los módulos financieros (Personal / RR.HH. y Financiero) y el de Seguridad y Permisos solo se habilitan para el rol Gerente.
      </p>
    </div>
  );
}

// MOD-12 (ILA-0033 / CU-SEG-09): el rol SEL-17 es de solo lectura (RN-SEG-14).
function ModalEdicionPerfil(props: {
  perfil: FilaPerfil;
  modulos: Modulo[];
  alCerrar: () => void;
  alGuardar: (mensaje: string) => void;
}) {
  const { perfil } = props;
  const [datos, setDatos] = useState({
    nombre: perfil.nombre,
    descripcion: perfil.descripcion ?? '',
    modulos: perfil.modulos,
  });
  const consultas = useQueryClient();

  // BTN-01: el backend valida MSG-94, MSG-95, MSG-96, la versión, los módulos restringidos y el acceso a Seguridad.
  const edicion = useMutation({
    mutationFn: async () =>
      (await api.put<{ mensaje: string }>(`/perfiles/${perfil.id}`, { ...datos, version: perfil.version })).data,
    onSuccess: async (r) => {
      await consultas.invalidateQueries({ queryKey: ['perfiles'] });
      await consultas.invalidateQueries({ queryKey: ['cuentas', 'opciones'] });
      props.alGuardar(r.mensaje); // MSG-100
    },
  });
  const guardando = edicion.isPending;
  const error = edicion.error ? leerErrorApi(edicion.error) : null;
  const invalido = (campo: string) => error?.campo === campo;

  const guardar = (e: FormEvent) => {
    e.preventDefault();
    edicion.mutate();
  };

  return (
    <Modal
      titulo={<>Editar perfil {perfil.codigo} <Sutil>(MOD-12)</Sutil></>}
      alCerrar={props.alCerrar}
      ocupado={guardando}
      amplio
    >
      <form className="flex flex-col gap-4" onSubmit={guardar} noValidate>
        <div className="grid items-start gap-field sm:grid-cols-2">
          <Campo etiqueta={<>Nombre del perfil <Sutil>(INP-56)</Sutil></>}>
            <Input
              maxLength={60}
              value={datos.nombre}
              onChange={(e) => setDatos((d) => ({ ...d, nombre: e.target.value }))}
              aria-invalid={invalido('nombre')}
              disabled={guardando}
            />
          </Campo>
          <Campo etiqueta={<>Rol asociado <Sutil>(SEL-17)</Sutil></>}>
            <Input value={ROLES[perfil.rol]} disabled />
          </Campo>
          <Campo className="col-span-full" etiqueta={<>Descripción del perfil <Sutil>(INP-57)</Sutil></>}>
            <Textarea
              rows={2}
              maxLength={200}
              value={datos.descripcion}
              onChange={(e) => setDatos((d) => ({ ...d, descripcion: e.target.value }))}
              aria-invalid={invalido('descripcion')}
              disabled={guardando}
            />
          </Campo>
        </div>
        <CasillasModulos
          modulos={props.modulos}
          cargando={false}
          elegidos={datos.modulos}
          rol={perfil.rol}
          invalido={invalido('modulos')}
          deshabilitado={guardando}
          alAlternar={(codigo) => setDatos((d) => ({ ...d, modulos: alternarModulo(d.modulos, codigo) }))}
        />
        <p data-slot="texto" className="text-sm text-muted-foreground">
          Para cambiar el rol, registre un perfil nuevo. Los cambios se aplican a las cuentas con este perfil.
        </p>

        {error && <Mensaje tono="error">{error.mensaje}</Mensaje>}

        <Acciones>
          {/* BTN-02 */}
          <Button type="button" variant="outline" onClick={props.alCerrar} disabled={guardando}>
            Cancelar
          </Button>
          {/* BTN-01 */}
          <Button type="submit" disabled={guardando}>
            {guardando ? 'Guardando…' : 'Guardar'}
          </Button>
        </Acciones>
      </form>
    </Modal>
  );
}
