import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent, type ReactNode } from 'react';
import { api, leerErrorApi } from '../api/cliente';
import { EyeIcon, PlusIcon, UserCogIcon, UserXIcon } from 'lucide-react';
import type { Usuario } from '../tipos';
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
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import { TableCell, TableRow } from '@/componentes/ui/table';

// Gestión de Usuarios (MOD-01, EDU-0017): registro y listado INT-067 (ILA-0067 / CU-SEG-03), detalle LBL-40 de INT-068 (ILA-0068), edición de perfil y contraseña INT-069 (ILA-0069) y desactivación INT-070 (ILA-0070).

type Rol = 'GERENTE' | 'VENDEDOR' | 'MECANICO';

interface FilaCuenta {
  id: number;
  usuario: string;
  nombreCompleto: string;
  perfil: string;
  estado: 'ACTIVA' | 'INACTIVA';
  codigoEmpleado: string | null;
  ultimoIngreso: string | null;
  perfilId: number;
  rolEmpleado: Rol | null;
  version: number;
  fechaDesactivacion: string | null;
}

interface Opciones {
  empleados: Array<{ id: number; codigo: string; nombreCompleto: string; rol: Rol }>;
  perfiles: Array<{ id: number; nombre: string; rol: Rol }>;
}

const ROLES: Record<Rol, string> = { GERENTE: 'Gerente', VENDEDOR: 'Vendedor', MECANICO: 'Mecánico' };
const ESTADOS: Record<FilaCuenta['estado'], string> = { ACTIVA: 'Activo', INACTIVA: 'Inactivo' };
// Activo en verde y Inactivo en gris (DESIGN.md §8).
const TONO_ESTADO = { ACTIVA: 'verde', INACTIVA: 'gris' } as const;
const VACIO = { empleadoId: '', usuario: '', contrasena: '', confirmacion: '', perfilId: '' };
const MSG_160 = 'No es posible desactivar esta cuenta: corresponde a su propio usuario o ya se encuentra inactiva.';
const MSG_156 = 'No se encontraron cuentas de usuario que coincidan con el criterio de búsqueda ingresado.';

// Fecha y hora del último acceso en hora de Perú, sin depender de la zona del navegador.
const fechaHora = (iso: string) =>
  new Intl.DateTimeFormat('es-PE', { timeZone: 'America/Lima', dateStyle: 'short', timeStyle: 'short' }).format(new Date(iso));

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

export default function Usuarios({ usuario }: { usuario?: Usuario }) {
  const [abierto, setAbierto] = useState(false);
  const [datos, setDatos] = useState(VACIO);
  const [exito, setExito] = useState<string | null>(null);
  const [texto, setTexto] = useState('');
  const [criterio, setCriterio] = useState<string | undefined>(undefined);
  // ILA-0068: LBL-40 se alimenta de la fila elegida, sin otra consulta (ESP-0068).
  const [detalle, setDetalle] = useState<FilaCuenta | null>(null);
  // ILA-0069: BTN-88 habilita SEL-39, INP-88 e INP-89 dentro de LBL-40.
  const [editando, setEditando] = useState(false);
  // ILA-0070: cuenta a desactivar (modal LBL-41) y MSG-160 detectado antes del modal.
  const [aDesactivar, setADesactivar] = useState<FilaCuenta | null>(null);
  const [errorBaja, setErrorBaja] = useState<string | null>(null);
  const consultas = useQueryClient();

  // Pasos 3 y 4: TBL-44, filtrada por SEL-41 al pulsar BTN-13.
  const lista = useQuery({
    queryKey: ['cuentas', 'lista', criterio],
    queryFn: async () => (await api.get<FilaCuenta[]>('/cuentas', { params: criterio ? { q: criterio } : {} })).data,
    placeholderData: (anteriores) => anteriores,
  });
  const opciones = useQuery({
    queryKey: ['cuentas', 'opciones'],
    queryFn: async () => (await api.get<Opciones>('/cuentas/opciones')).data,
    enabled: abierto || editando,
  });

  // BTN-85: el backend valida MSG-152, MSG-153, MSG-154, el perfil y que el empleado no tenga cuenta.
  const registro = useMutation({
    mutationFn: async () => (await api.post<{ mensaje: string }>('/cuentas', datos)).data,
    onSuccess: (r) => {
      setExito(r.mensaje); // MSG-155
      setDatos(VACIO);
      return consultas.invalidateQueries({ queryKey: ['cuentas'] });
    },
  });

  // BTN-92: el backend repite la validación de MSG-160 y exige que quede un Gerente activo (RN-SEG-10).
  const baja = useMutation({
    mutationFn: async (id: number) => (await api.patch<{ mensaje: string }>(`/cuentas/${id}/desactivar`)).data,
    onSuccess: async (r, id) => {
      await consultas.invalidateQueries({ queryKey: ['cuentas'] });
      setADesactivar(null);
      if (detalle?.id === id) cerrarDetalle();
      setExito(r.mensaje); // MSG-161
    },
  });

  const guardando = registro.isPending;
  const error = registro.error ? leerErrorApi(registro.error) : null;
  const errorLista = lista.error ?? opciones.error;
  const cuentas = lista.data ?? [];
  const empleados = opciones.data?.empleados ?? [];
  const elegido = empleados.find((e) => String(e.id) === datos.empleadoId);
  // SEL-37 solo ofrece perfiles del rol del empleado elegido.
  const perfiles = elegido ? (opciones.data?.perfiles ?? []).filter((p) => p.rol === elegido.rol) : [];

  const elegirEmpleado = (empleadoId: string) => {
    const empleado = empleados.find((e) => String(e.id) === empleadoId);
    const candidatos = empleado ? (opciones.data?.perfiles ?? []).filter((p) => p.rol === empleado.rol) : [];
    // Con un único perfil para ese rol se preselecciona.
    setDatos((d) => ({ ...d, empleadoId, perfilId: candidatos.length === 1 ? String(candidatos[0].id) : '' }));
  };

  const nuevo = () => {
    setAbierto(true);
    setExito(null);
    registro.reset();
  };

  // BTN-86: limpia el formulario sin INSERT.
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

  const buscar = (e: FormEvent) => {
    e.preventDefault();
    setCriterio(texto.trim() || undefined);
  };

  const limpiarFiltro = () => {
    setTexto('');
    setCriterio(undefined);
  };

  // BTN-87: cierra LBL-40 y vuelve al listado completo, sin escribir en la BD.
  const cerrarDetalle = () => {
    setDetalle(null);
    setEditando(false);
    limpiarFiltro();
  };

  // BTN-91: paso 6 de ILA-0070, antes de abrir LBL-41.
  const pedirDesactivacion = (c: FilaCuenta) => {
    setExito(null);
    baja.reset();
    if (c.id === usuario?.id || c.estado !== 'ACTIVA') {
      setErrorBaja(MSG_160);
      return;
    }
    setErrorBaja(null);
    setADesactivar(c);
  };

  const verDetalle = (c: FilaCuenta) => {
    setExito(null);
    setErrorBaja(null);
    setEditando(false);
    setDetalle(c);
  };

  // El mensaje va junto al campo que el backend señala; si no hay campo visible, va en un aviso general.
  const camposVisibles = ['empleadoId', 'usuario', 'contrasena', 'confirmacion', 'perfilId'];
  const errorCampo = (campo: string) => (error?.campo === campo ? error.mensaje : undefined);
  const errorGeneral = error && !(error.campo && camposVisibles.includes(error.campo)) ? error : null;

  const campoTexto = (clave: 'usuario' | 'contrasena' | 'confirmacion', etiqueta: string, codigo: string, tipo = 'text') => (
    <Campo id={`cuenta-${clave}`} etiqueta={`${etiqueta} (${codigo})`} error={errorCampo(clave)}>
      <Input
        type={tipo}
        autoComplete={tipo === 'password' ? 'new-password' : 'off'}
        maxLength={clave === 'usuario' ? 40 : 72}
        value={datos[clave]}
        onChange={(e) => setDatos((d) => ({ ...d, [clave]: e.target.value }))}
        disabled={guardando}
      />
    </Campo>
  );

  return (
    <section className="flex flex-col gap-6">
      <EncabezadoPagina
        icono={UserCogIcon}
        titulo="Usuarios"
        descripcion="Cuentas de acceso al sistema, su perfil y su estado."
        acciones={
          !abierto && (
            <Button onClick={nuevo}>
              <PlusIcon data-icon="inline-start" />
              Nuevo usuario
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
              <CardTitle>Registrar cuenta de usuario</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {opciones.isSuccess && empleados.length === 0 && (
                <Alerta tono="aviso">Todos los empleados registrados ya tienen cuenta. Registre primero al empleado en Personal.</Alerta>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <Campo id="cuenta-empleado" etiqueta="Empleado" error={errorCampo('empleadoId')}>
                  <NativeSelect value={datos.empleadoId} onChange={(e) => elegirEmpleado(e.target.value)} disabled={guardando}>
                    <option value="">{opciones.isPending ? 'Cargando…' : 'Seleccione un empleado…'}</option>
                    {empleados.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.codigo} · {e.nombreCompleto} ({ROLES[e.rol]})
                      </option>
                    ))}
                  </NativeSelect>
                </Campo>
                {/* INP-84: se toma del empleado (CU-SEG-03), no se escribe. */}
                <Campo id="cuenta-nombre" etiqueta="Nombre completo (INP-84)">
                  <Input value={elegido?.nombreCompleto ?? ''} disabled readOnly />
                </Campo>
                {campoTexto('usuario', 'Usuario', 'INP-85')}
                {campoTexto('contrasena', 'Contraseña', 'INP-86', 'password')}
                {campoTexto('confirmacion', 'Confirmar contraseña', 'INP-87', 'password')}
                <Campo id="cuenta-perfil" etiqueta="Perfil (SEL-37)" error={errorCampo('perfilId')}>
                  <NativeSelect
                    value={datos.perfilId}
                    onChange={(e) => setDatos((d) => ({ ...d, perfilId: e.target.value }))}
                    disabled={guardando || !elegido}
                  >
                    <option value="">{elegido ? 'Seleccione un perfil…' : 'Elija primero el empleado'}</option>
                    {perfiles.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nombre}
                      </option>
                    ))}
                  </NativeSelect>
                </Campo>
              </div>
              <p className="text-sm text-muted-foreground">La contraseña debe tener al menos 8 caracteres.</p>
              {errorGeneral && <Alerta tono="error">{errorGeneral.mensaje}</Alerta>}
            </CardContent>
            <CardFooter>
              <Button variant="secondary" onClick={cancelar} disabled={guardando}>
                Cancelar
              </Button>
              <Button type="submit" disabled={guardando}>
                {guardando ? 'Registrando…' : 'Registrar usuario'}
              </Button>
            </CardFooter>
          </Card>
        </form>
      )}

      {detalle && (
        <Card role="region" aria-label="Detalle de la cuenta">
          <CardHeader>
            <CardTitle>
              Detalle de la cuenta <Codigo>(LBL-40)</Codigo>
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {editando ? (
              <FormularioEdicionCuenta
                cuenta={detalle}
                perfiles={(opciones.data?.perfiles ?? []).filter((p) => !detalle.rolEmpleado || p.rol === detalle.rolEmpleado)}
                cargando={opciones.isPending}
                alCancelar={() => setEditando(false)}
                alGuardar={(mensaje) => {
                  // Paso 7: MSG-159 y vuelta a la vista de consulta con TBL-45 actualizada.
                  setEditando(false);
                  setDetalle(null);
                  setExito(mensaje);
                }}
              />
            ) : (
              <>
                <Ficha>
                  <Dato etiqueta="Nombre completo">{detalle.nombreCompleto}</Dato>
                  <Dato etiqueta="Usuario">{detalle.usuario}</Dato>
                  <Dato etiqueta="Perfil">{detalle.perfil}</Dato>
                  <Dato etiqueta="Estado">
                    <EtiquetaEstado tono={TONO_ESTADO[detalle.estado]} punto>
                      {ESTADOS[detalle.estado]}
                    </EtiquetaEstado>
                  </Dato>
                  <Dato etiqueta="Último acceso">{detalle.ultimoIngreso ? fechaHora(detalle.ultimoIngreso) : 'Nunca ha iniciado sesión'}</Dato>
                  <Dato etiqueta="Empleado">{detalle.codigoEmpleado ?? 'Sin empleado vinculado'}</Dato>
                  {detalle.fechaDesactivacion && <Dato etiqueta="Desactivada el">{fechaHora(detalle.fechaDesactivacion)}</Dato>}
                </Ficha>
                <div className="flex flex-wrap justify-end gap-2">
                  <Button variant="secondary" onClick={cerrarDetalle}>
                    Cerrar detalle
                  </Button>
                  {/* BTN-88 */}
                  <Button
                    onClick={() => {
                      setExito(null);
                      setEditando(true);
                    }}
                  >
                    Editar
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      )}

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold">
            Usuarios registrados <Codigo>(TBL-44 / TBL-45)</Codigo>
          </h2>
          <form className="flex w-full flex-wrap items-center gap-2 sm:w-auto" onSubmit={buscar}>
            <Buscador
              etiqueta="Buscar usuario por nombre o usuario (SEL-41 / SEL-38)"
              placeholder="Nombre o usuario"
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
        {errorLista && <Alerta tono="error">{leerErrorApi(errorLista).mensaje}</Alerta>}
        <TablaDatos
          columnas={['Nombre completo', 'Usuario', 'Perfil', 'Estado', 'Empleado', { contenido: 'Acciones', className: 'text-right' }]}
          filas={cuentas.length}
          cargando={lista.isPending}
          vacio={
            criterio
              ? { titulo: 'Sin resultados', descripcion: MSG_156 }
              : { titulo: 'Sin usuarios', descripcion: 'No existen cuentas de usuario registradas.' }
          }
        >
          {cuentas.map((c) => (
            <TableRow key={c.id} data-state={detalle?.id === c.id ? 'selected' : undefined}>
              <TableCell className="font-medium">{c.nombreCompleto}</TableCell>
              <TableCell>{c.usuario}</TableCell>
              <TableCell>{c.perfil}</TableCell>
              <TableCell>
                <EtiquetaEstado tono={TONO_ESTADO[c.estado]} punto>
                  {ESTADOS[c.estado]}
                </EtiquetaEstado>
              </TableCell>
              <TableCell className={c.codigoEmpleado ? '' : 'text-muted-foreground'}>{c.codigoEmpleado ?? '—'}</TableCell>
              <TableCell className="text-right">
                <MenuAcciones
                  etiqueta={`Acciones de ${c.nombreCompleto}`}
                  acciones={[
                    { etiqueta: 'Ver detalle', icono: EyeIcon, alSeleccionar: () => verDetalle(c) },
                    // BTN-91
                    { etiqueta: 'Desactivar', icono: UserXIcon, destructiva: true, alSeleccionar: () => pedirDesactivacion(c) },
                  ]}
                />
              </TableCell>
            </TableRow>
          ))}
        </TablaDatos>
      </div>

      {aDesactivar && (
        <Dialogo
          titulo={
            <>
              Desactivar cuenta <Codigo>(LBL-41)</Codigo>
            </>
          }
          alCerrar={() => !baja.isPending && setADesactivar(null)}
          pie={
            <>
              {/* BTN-93 */}
              <Button variant="secondary" onClick={() => setADesactivar(null)} disabled={baja.isPending}>
                Cancelar
              </Button>
              {/* BTN-92 */}
              <Button variant="destructive" onClick={() => baja.mutate(aDesactivar.id)} disabled={baja.isPending}>
                {baja.isPending ? 'Desactivando…' : 'Confirmar desactivación'}
              </Button>
            </>
          }
        >
          <Ficha>
            <Dato etiqueta="Nombre completo">{aDesactivar.nombreCompleto}</Dato>
            <Dato etiqueta="Usuario">{aDesactivar.usuario}</Dato>
            <Dato etiqueta="Perfil">{aDesactivar.perfil}</Dato>
          </Ficha>
          <Alerta tono="aviso">¿Confirma que desea desactivar esta cuenta?</Alerta>
          <p className="text-sm text-muted-foreground">La cuenta perderá el acceso al sistema; su registro e historial se conservan.</p>
          {baja.error && <Alerta tono="error">{leerErrorApi(baja.error).mensaje}</Alerta>}
        </Dialogo>
      )}
    </section>
  );
}

// INT-069 (ILA-0069 / CU-SEG-05): usuario y empleado no se editan (RN-SEG-08); la contraseña es opcional.
function FormularioEdicionCuenta(props: {
  cuenta: FilaCuenta;
  perfiles: Opciones['perfiles'];
  cargando: boolean;
  alCancelar: () => void;
  alGuardar: (mensaje: string) => void;
}) {
  const { cuenta } = props;
  const [datos, setDatos] = useState({ perfilId: String(cuenta.perfilId), contrasena: '', confirmacion: '' });
  const consultas = useQueryClient();

  // BTN-89: el backend valida MSG-157, MSG-158, la versión y que quede un Gerente activo.
  const edicion = useMutation({
    mutationFn: async () =>
      (await api.put<{ mensaje: string }>(`/cuentas/${cuenta.id}`, { ...datos, version: cuenta.version })).data,
    onSuccess: async (r) => {
      await consultas.invalidateQueries({ queryKey: ['cuentas'] });
      props.alGuardar(r.mensaje);
    },
  });
  const guardando = edicion.isPending;
  const error = edicion.error ? leerErrorApi(edicion.error) : null;
  // El mensaje va junto al campo que el backend señala; si no hay campo visible, va en un aviso general.
  const errorCampo = (campo: string) => (error?.campo === campo ? error.mensaje : undefined);
  const errorGeneral = error && !(error.campo && ['perfilId', 'contrasena', 'confirmacion'].includes(error.campo)) ? error : null;

  const guardar = (e: FormEvent) => {
    e.preventDefault();
    edicion.mutate();
  };

  return (
    <form onSubmit={guardar} noValidate className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo id="edicion-usuario" etiqueta="Usuario">
          <Input value={cuenta.usuario} disabled readOnly />
        </Campo>
        <Campo id="edicion-nombre" etiqueta="Nombre completo">
          <Input value={cuenta.nombreCompleto} disabled readOnly />
        </Campo>
        <Campo id="edicion-perfil" etiqueta="Perfil (SEL-39)" error={errorCampo('perfilId')}>
          <NativeSelect value={datos.perfilId} onChange={(e) => setDatos((d) => ({ ...d, perfilId: e.target.value }))} disabled={guardando}>
            <option value="">{props.cargando ? 'Cargando…' : 'Seleccione un perfil…'}</option>
            {props.perfiles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre}
              </option>
            ))}
          </NativeSelect>
        </Campo>
        <Campo id="edicion-contrasena" etiqueta="Nueva contraseña (INP-88)" error={errorCampo('contrasena')}>
          <Input
            type="password"
            autoComplete="new-password"
            maxLength={72}
            value={datos.contrasena}
            onChange={(e) => setDatos((d) => ({ ...d, contrasena: e.target.value }))}
            disabled={guardando}
          />
        </Campo>
        <Campo id="edicion-confirmacion" etiqueta="Confirmar nueva contraseña (INP-89)" error={errorCampo('confirmacion')}>
          <Input
            type="password"
            autoComplete="new-password"
            maxLength={72}
            value={datos.confirmacion}
            onChange={(e) => setDatos((d) => ({ ...d, confirmacion: e.target.value }))}
            disabled={guardando}
          />
        </Campo>
      </div>
      <p className="text-sm text-muted-foreground">Deje la contraseña en blanco para conservar la actual. Si la cambia, debe tener al menos 8 caracteres.</p>

      {errorGeneral && <Alerta tono="error">{errorGeneral.mensaje}</Alerta>}

      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="secondary" onClick={props.alCancelar} disabled={guardando}>
          Cancelar edición
        </Button>
        <Button type="submit" disabled={guardando}>
          {guardando ? 'Guardando…' : 'Guardar cambios'}
        </Button>
      </div>
    </form>
  );
}
