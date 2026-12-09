import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent, type ReactNode } from 'react';
import { EyeIcon, PencilIcon, PlusIcon, ShieldCheckIcon, Trash2Icon } from 'lucide-react';
import { api, leerErrorApi } from '../api/cliente';
import { Alerta } from '@/componentes/Alerta';
import { Buscador } from '@/componentes/Buscador';
import { Campo } from '@/componentes/Campo';
import { Dialogo } from '@/componentes/Dialogo';
import { EncabezadoPagina } from '@/componentes/EncabezadoPagina';
import { EtiquetaEstado } from '@/componentes/EtiquetaEstado';
import { MenuAcciones } from '@/componentes/MenuAcciones';
import { TablaDatos } from '@/componentes/TablaDatos';
import { Button } from '@/componentes/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/componentes/ui/card';
import { Checkbox } from '@/componentes/ui/checkbox';
import { Input } from '@/componentes/ui/input';
import { Label } from '@/componentes/ui/label';
import { NativeSelect } from '@/componentes/ui/native-select';
import { TableCell, TableRow } from '@/componentes/ui/table';
import { Textarea } from '@/componentes/ui/textarea';
import { cn } from '@/lib/utils';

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
  // El mensaje va junto al campo que el backend señala; si no hay campo visible, va en un aviso general.
  const errorGeneral = error && !(error.campo && ['nombre', 'rol', 'descripcion', 'modulos'].includes(error.campo)) ? error : null;
  const errorCampo = (campo: string) => (invalido(campo) ? error?.mensaje : undefined);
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

  const errorTabla = lista.error ?? catalogo.error;

  return (
    <section className="flex flex-col gap-6">
      <EncabezadoPagina
        icono={ShieldCheckIcon}
        titulo="Perfiles"
        descripcion="Gestión de permisos: perfiles por rol y módulos habilitados."
        acciones={
          !abierto && (
            <Button onClick={nuevo}>
              <PlusIcon data-icon="inline-start" />
              Nuevo perfil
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
              <CardTitle>Registrar perfil de permisos</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Campo id="perfil-nombre" etiqueta="Nombre del perfil (INP-56)" error={errorCampo('nombre')}>
                  <Input
                    maxLength={60}
                    value={datos.nombre}
                    onChange={(e) => setDatos((d) => ({ ...d, nombre: e.target.value }))}
                    disabled={guardando}
                  />
                </Campo>
                <Campo id="perfil-rol" etiqueta="Rol asociado (SEL-17)" error={errorCampo('rol')}>
                  <NativeSelect value={datos.rol} onChange={(e) => elegirRol(e.target.value as Rol | '')} disabled={guardando}>
                    <option value="">Seleccione un rol…</option>
                    {(Object.keys(ROLES) as Rol[]).map((r) => (
                      <option key={r} value={r}>
                        {ROLES[r]}
                      </option>
                    ))}
                  </NativeSelect>
                </Campo>
                <Campo id="perfil-descripcion" etiqueta="Descripción del perfil (INP-57)" error={errorCampo('descripcion')} className="sm:col-span-2">
                  <Textarea
                    rows={2}
                    maxLength={200}
                    value={datos.descripcion}
                    onChange={(e) => setDatos((d) => ({ ...d, descripcion: e.target.value }))}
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
                mensaje={errorCampo('modulos')}
                deshabilitado={guardando}
                alAlternar={alternar}
              />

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
            Perfiles registrados <Codigo>(TBL-26)</Codigo>
          </h2>
          <form className="flex w-full flex-wrap items-center gap-2 sm:w-auto" onSubmit={buscar}>
            <Buscador
              etiqueta="Buscar perfil por nombre o rol (INP-58)"
              placeholder="Nombre del perfil o rol"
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
        {avisoBusqueda && <Alerta tono="error">{avisoBusqueda}</Alerta>}
        {errorTabla && <Alerta tono="error">{leerErrorApi(errorTabla).mensaje}</Alerta>}
        <TablaDatos
          columnas={['Código', 'Nombre del perfil', 'Rol asociado', 'Módulos habilitados', { contenido: 'Acciones', className: 'text-right' }]}
          filas={perfiles.length}
          cargando={lista.isPending}
          vacio={criterio ? { titulo: 'Sin resultados', descripcion: MSG_99 } : { titulo: 'Sin perfiles', descripcion: MSG_98 }}
        >
          {perfiles.map((p) => (
            <TableRow key={p.id} data-state={[detalle, aEditar, aEliminar].some((x) => x?.id === p.id) ? 'selected' : undefined}>
              <TableCell>{p.codigo}</TableCell>
              <TableCell className="font-medium">{p.nombre}</TableCell>
              <TableCell>{ROLES[p.rol]}</TableCell>
              <TableCell className="max-w-80 whitespace-normal">{p.modulos.map(nombreModulo).join(', ')}</TableCell>
              <TableCell className="text-right">
                <MenuAcciones
                  etiqueta={`Acciones de ${p.nombre}`}
                  acciones={[
                    // BTN-47
                    { etiqueta: 'Ver detalle', icono: EyeIcon, alSeleccionar: () => setDetalle(p) },
                    // BTN-48
                    {
                      etiqueta: 'Editar',
                      icono: PencilIcon,
                      alSeleccionar: () => {
                        setExito(null);
                        setErrorBaja(null);
                        setAEditar(p);
                      },
                    },
                    // BTN-49
                    { etiqueta: 'Eliminar', icono: Trash2Icon, destructiva: true, deshabilitada: verificacion.isPending, alSeleccionar: () => pedirEliminacion(p) },
                  ]}
                />
              </TableCell>
            </TableRow>
          ))}
        </TablaDatos>
      </div>

      {detalle && (
        <Dialogo
          titulo={
            <>
              Detalle del perfil de permisos <Codigo>(MOD-11)</Codigo>
            </>
          }
          alCerrar={() => setDetalle(null)}
          pie={
            // BTN-15
            <Button variant="secondary" onClick={() => setDetalle(null)}>
              Cerrar
            </Button>
          }
        >
          <Ficha>
            <Dato etiqueta="Código">{detalle.codigo}</Dato>
            <Dato etiqueta="Nombre del perfil">{detalle.nombre}</Dato>
            <Dato etiqueta="Rol asociado">{ROLES[detalle.rol]}</Dato>
            <Dato etiqueta="Descripción">{detalle.descripcion ?? 'Sin descripción'}</Dato>
          </Ficha>
          <h3 className="text-sm font-semibold">Módulos</h3>
          {/* Pasos 12 y 13 / RN-SEG-13: habilitados con su nombre completo y los restringidos resaltados. */}
          <ul className="flex flex-col gap-2">
            {modulos.map((m) => {
              const habilitado = detalle.modulos.includes(m.codigo);
              const bloqueadoPorRol = m.soloGerente && detalle.rol !== 'GERENTE';
              return (
                <li key={m.codigo} className={cn('flex flex-wrap items-center gap-2 text-sm', !habilitado && 'text-muted-foreground')}>
                  <EtiquetaEstado tono={habilitado ? 'verde' : 'gris'}>{habilitado ? 'Habilitado' : 'No habilitado'}</EtiquetaEstado>
                  {m.nombre}
                  {m.soloGerente && (
                    <EtiquetaEstado tono="naranja">
                      {m.esFinanciero ? 'Financiero' : 'Seguridad'} · {bloqueadoPorRol ? 'bloqueado para este rol' : 'solo Gerente'}
                    </EtiquetaEstado>
                  )}
                </li>
              );
            })}
          </ul>
        </Dialogo>
      )}

      {aEliminar && (
        <Dialogo
          titulo={
            <>
              Eliminar perfil de permisos <Codigo>(MOD-13)</Codigo>
            </>
          }
          alCerrar={() => !baja.isPending && setAEliminar(null)}
          pie={
            <>
              {/* BTN-02 */}
              <Button variant="secondary" onClick={() => setAEliminar(null)} disabled={baja.isPending}>
                Cancelar
              </Button>
              {/* BTN-50 */}
              <Button variant="destructive" onClick={() => baja.mutate(aEliminar.id)} disabled={baja.isPending}>
                {baja.isPending ? 'Eliminando…' : 'Confirmar eliminación'}
              </Button>
            </>
          }
        >
          <Ficha>
            <Dato etiqueta="Nombre del perfil">{aEliminar.nombre}</Dato>
            <Dato etiqueta="Rol asociado">{ROLES[aEliminar.rol]}</Dato>
          </Ficha>
          {/* LBL-18 */}
          <Alerta tono="aviso">
            ¿Está seguro de que desea eliminar el perfil de permisos {aEliminar.nombre} asociado al rol {ROLES[aEliminar.rol]}? Esta
            acción es permanente e irreversible. El perfil eliminado no podrá recuperarse y deberá ser creado nuevamente si se
            requiere en el futuro.
          </Alerta>
        </Dialogo>
      )}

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
  mensaje?: string;
  deshabilitado: boolean;
  alAlternar: (codigo: string) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <fieldset
        data-invalid={props.invalido || undefined}
        aria-invalid={props.invalido || undefined}
        className={cn('flex min-w-0 flex-col gap-3 rounded-lg border p-4', props.invalido && 'border-destructive-text')}
        disabled={props.deshabilitado}
      >
        <legend className={cn('px-1 text-sm font-medium', props.invalido && 'text-destructive-text')}>
          Módulos habilitados <span className="font-normal text-muted-foreground">(CHK-01)</span>
        </legend>
        {props.cargando && <p className="text-sm text-muted-foreground">Cargando…</p>}
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {props.modulos.map((m) => {
            const bloqueado = m.soloGerente && props.rol !== 'GERENTE';
            return (
              <div key={m.codigo} className={cn('flex min-w-0 items-center gap-2.5 rounded-md border px-3 py-2', bloqueado && 'bg-muted/50 text-muted-foreground')}>
                <Checkbox
                  id={`modulo-${m.codigo}`}
                  checked={props.elegidos.includes(m.codigo)}
                  onCheckedChange={() => props.alAlternar(m.codigo)}
                  disabled={bloqueado}
                  aria-invalid={props.invalido || undefined}
                />
                <Label htmlFor={`modulo-${m.codigo}`} className={cn('min-w-0 flex-wrap font-normal', bloqueado && 'cursor-not-allowed')}>
                  {m.nombre}
                  {m.soloGerente && <EtiquetaEstado tono="naranja">Solo Gerente</EtiquetaEstado>}
                </Label>
              </div>
            );
          })}
        </div>
      </fieldset>
      {props.mensaje && <p className="text-xs text-destructive-text">{props.mensaje}</p>}
      <p className="text-sm text-muted-foreground">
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
  const errorCampo = (campo: string) => (invalido(campo) ? error?.mensaje : undefined);
  // El mensaje va junto al campo que el backend señala; si no hay campo visible, va en un aviso general.
  const errorGeneral = error && !(error.campo && ['nombre', 'descripcion', 'modulos'].includes(error.campo)) ? error : null;

  const guardar = (e: FormEvent) => {
    e.preventDefault();
    edicion.mutate();
  };

  return (
    <Dialogo
      titulo={
        <>
          Editar perfil {perfil.codigo} <Codigo>(MOD-12)</Codigo>
        </>
      }
      alCerrar={() => !guardando && props.alCerrar()}
      ancho="amplio"
    >
      <form onSubmit={guardar} noValidate className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo id="edicion-nombre" etiqueta="Nombre del perfil (INP-56)" error={errorCampo('nombre')}>
            <Input
              maxLength={60}
              value={datos.nombre}
              onChange={(e) => setDatos((d) => ({ ...d, nombre: e.target.value }))}
              disabled={guardando}
            />
          </Campo>
          <Campo id="edicion-rol" etiqueta="Rol asociado (SEL-17)">
            <Input value={ROLES[perfil.rol]} disabled readOnly />
          </Campo>
          <Campo id="edicion-descripcion" etiqueta="Descripción del perfil (INP-57)" error={errorCampo('descripcion')} className="sm:col-span-2">
            <Textarea
              rows={2}
              maxLength={200}
              value={datos.descripcion}
              onChange={(e) => setDatos((d) => ({ ...d, descripcion: e.target.value }))}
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
          mensaje={errorCampo('modulos')}
          deshabilitado={guardando}
          alAlternar={(codigo) => setDatos((d) => ({ ...d, modulos: alternarModulo(d.modulos, codigo) }))}
        />
        <p className="text-sm text-muted-foreground">
          Para cambiar el rol, registre un perfil nuevo. Los cambios se aplican a las cuentas con este perfil.
        </p>

        {errorGeneral && <Alerta tono="error">{errorGeneral.mensaje}</Alerta>}

        <div className="flex flex-wrap justify-end gap-2">
          {/* BTN-02 */}
          <Button variant="secondary" onClick={props.alCerrar} disabled={guardando}>
            Cancelar
          </Button>
          {/* BTN-01 */}
          <Button type="submit" disabled={guardando}>
            {guardando ? 'Guardando…' : 'Guardar'}
          </Button>
        </div>
      </form>
    </Dialogo>
  );
}
