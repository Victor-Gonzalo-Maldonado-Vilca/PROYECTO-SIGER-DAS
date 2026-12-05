import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Campo, REJILLA } from '@/componentes/Campo';
import { ConfirmDialog } from '@/componentes/ConfirmDialog';
import { DataTable, type Columna } from '@/componentes/DataTable';
import { Mensaje } from '@/componentes/Mensaje';
import { PageHeader } from '@/componentes/PageHeader';
import { Acciones, Ficha, SUPERFICIE, TituloSeccion } from '@/componentes/Panel';
import { Sutil } from '@/componentes/PersonalSutil';
import { StatusBadge } from '@/componentes/StatusBadge';
import { Button } from '@/componentes/ui/button';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import { api, leerErrorApi } from '../api/cliente';
import type { Usuario } from '../tipos';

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
const VACIO = { empleadoId: '', usuario: '', contrasena: '', confirmacion: '', perfilId: '' };
const MSG_160 = 'No es posible desactivar esta cuenta: corresponde a su propio usuario o ya se encuentra inactiva.';
const MSG_156 = 'No se encontraron cuentas de usuario que coincidan con el criterio de búsqueda ingresado.';

// Fecha y hora del último acceso en hora de Perú, sin depender de la zona del navegador.
const fechaHora = (iso: string) =>
  new Intl.DateTimeFormat('es-PE', { timeZone: 'America/Lima', dateStyle: 'short', timeStyle: 'short' }).format(new Date(iso));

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
  const invalido = (campo: string) => error?.campo === campo;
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

  const campoTexto = (clave: 'usuario' | 'contrasena' | 'confirmacion', etiqueta: string, codigo: string, tipo = 'text') => (
    <Campo etiqueta={<>{etiqueta} <Sutil>({codigo})</Sutil></>}>
      <Input
        type={tipo}
        autoComplete={tipo === 'password' ? 'new-password' : 'off'}
        maxLength={clave === 'usuario' ? 40 : 72}
        value={datos[clave]}
        onChange={(e) => setDatos((d) => ({ ...d, [clave]: e.target.value }))}
        aria-invalid={invalido(clave)}
        disabled={guardando}
      />
    </Campo>
  );

  const estadoCuenta = (estado: FilaCuenta['estado']) => <StatusBadge estado={estado}>{ESTADOS[estado]}</StatusBadge>;

  const columnas: Columna<FilaCuenta>[] = [
    { id: 'nombreCompleto', header: 'Nombre completo', accessorFn: (c) => c.nombreCompleto },
    { id: 'usuario', header: 'Usuario', accessorFn: (c) => c.usuario },
    { id: 'perfil', header: 'Perfil', accessorFn: (c) => c.perfil },
    { id: 'estado', header: 'Estado', accessorFn: (c) => ESTADOS[c.estado], cell: ({ row }) => estadoCuenta(row.original.estado) },
    {
      id: 'empleado',
      header: 'Empleado',
      accessorFn: (c) => c.codigoEmpleado ?? '',
      cell: ({ row: { original: c } }) => c.codigoEmpleado ?? <span className="text-muted-foreground">—</span>,
    },
    {
      id: 'acciones',
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      cell: ({ row: { original: c } }) => (
        <div className="flex justify-end gap-1">
          <Button type="button" variant="ghost" size="sm" onClick={() => verDetalle(c)}>
            Ver detalle
          </Button>
          {/* BTN-91 */}
          <Button type="button" variant="ghost" size="sm" className="text-destructive-strong" onClick={() => pedirDesactivacion(c)}>
            Desactivar
          </Button>
        </div>
      ),
    },
  ];

  return (
    <section className="flex flex-col gap-section">
      <PageHeader
        titulo="Gestión de Usuarios"
        acciones={
          !abierto && (
            <Button type="button" onClick={nuevo}>
              Nuevo usuario
            </Button>
          )
        }
      />

      {exito && <Mensaje tono="exito">{exito}</Mensaje>}
      {errorBaja && <Mensaje tono="error">{errorBaja}</Mensaje>}

      {abierto && (
        <form className={SUPERFICIE} onSubmit={guardar} noValidate>
          <TituloSeccion>Registrar cuenta de usuario</TituloSeccion>
          {opciones.isSuccess && empleados.length === 0 && (
            <Mensaje tono="alerta">Todos los empleados registrados ya tienen cuenta. Registre primero al empleado en Personal.</Mensaje>
          )}
          <div className={REJILLA}>
            <Campo etiqueta="Empleado">
              <NativeSelect
                value={datos.empleadoId}
                onChange={(e) => elegirEmpleado(e.target.value)}
                aria-invalid={invalido('empleadoId')}
                disabled={guardando}
              >
                <option value="">{opciones.isPending ? 'Cargando…' : 'Seleccione un empleado…'}</option>
                {empleados.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.codigo} · {e.nombreCompleto} ({ROLES[e.rol]})
                  </option>
                ))}
              </NativeSelect>
            </Campo>
            {/* INP-84: se toma del empleado (CU-SEG-03), no se escribe. */}
            <Campo etiqueta={<>Nombre completo <Sutil>(INP-84)</Sutil></>}>
              <Input value={elegido?.nombreCompleto ?? ''} disabled />
            </Campo>
            {campoTexto('usuario', 'Usuario', 'INP-85')}
            {campoTexto('contrasena', 'Contraseña', 'INP-86', 'password')}
            {campoTexto('confirmacion', 'Confirmar contraseña', 'INP-87', 'password')}
            <Campo etiqueta={<>Perfil <Sutil>(SEL-37)</Sutil></>}>
              <NativeSelect
                value={datos.perfilId}
                onChange={(e) => setDatos((d) => ({ ...d, perfilId: e.target.value }))}
                aria-invalid={invalido('perfilId')}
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
          <p data-slot="texto" className="text-sm text-muted-foreground">
            La contraseña debe tener al menos 8 caracteres.
          </p>

          {error && <Mensaje tono="error">{error.mensaje}</Mensaje>}

          <Acciones>
            <Button type="button" variant="outline" onClick={cancelar} disabled={guardando}>
              Cancelar
            </Button>
            <Button type="submit" disabled={guardando}>
              {guardando ? 'Registrando…' : 'Registrar usuario'}
            </Button>
          </Acciones>
        </form>
      )}

      {detalle && (
        <section className={SUPERFICIE} aria-label="Detalle de la cuenta">
          <TituloSeccion detalle="(LBL-40)">Detalle de la cuenta</TituloSeccion>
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
              <Ficha
                filas={[
                  ['Nombre completo', detalle.nombreCompleto],
                  ['Usuario', detalle.usuario],
                  ['Perfil', detalle.perfil],
                  ['Estado', estadoCuenta(detalle.estado)],
                  ['Último acceso', detalle.ultimoIngreso ? fechaHora(detalle.ultimoIngreso) : 'Nunca ha iniciado sesión'],
                  ['Empleado', detalle.codigoEmpleado ?? 'Sin empleado vinculado'],
                  ...(detalle.fechaDesactivacion ? [['Desactivada el', fechaHora(detalle.fechaDesactivacion)] as const] : []),
                ]}
              />
              <Acciones>
                <Button type="button" variant="outline" onClick={cerrarDetalle}>
                  Cerrar detalle
                </Button>
                {/* BTN-88 */}
                <Button
                  type="button"
                  onClick={() => {
                    setExito(null);
                    setEditando(true);
                  }}
                >
                  Editar
                </Button>
              </Acciones>
            </>
          )}
        </section>
      )}

      <section className="flex flex-col gap-3">
        <TituloSeccion detalle="(TBL-44 / TBL-45)">Usuarios registrados</TituloSeccion>
        <form className="flex flex-wrap items-end gap-3" onSubmit={buscar}>
          <Campo etiqueta="Buscar usuario" className="w-full sm:w-72">
            <Input
              placeholder="Nombre o usuario"
              aria-label="Buscar usuario por nombre o usuario (SEL-41 / SEL-38)"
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
        {errorLista && <Mensaje tono="error">{leerErrorApi(errorLista).mensaje}</Mensaje>}
        <DataTable
          columnas={columnas}
          datos={cuentas}
          idDeFila={(c) => String(c.id)}
          cargando={lista.isPending}
          vacio={criterio ? MSG_156 : 'No existen cuentas de usuario registradas.'}
          claseDeFila={(c) => (detalle?.id === c.id ? 'bg-secondary' : undefined)}
        />
      </section>

      {/* BTN-92 confirma y BTN-93 cancela (LBL-41). */}
      <ConfirmDialog
        abierto={aDesactivar !== null}
        titulo="Desactivar cuenta (LBL-41)"
        descripcion={
          <>
            <span className="block font-medium">¿Confirma que desea desactivar esta cuenta?</span>
            <span className="block">La cuenta perderá el acceso al sistema; su registro e historial se conservan.</span>
          </>
        }
        textoConfirmar="Confirmar desactivación"
        textoOcupado="Desactivando…"
        ocupado={baja.isPending}
        destructivo
        alConfirmar={() => aDesactivar && baja.mutate(aDesactivar.id)}
        alCancelar={() => setADesactivar(null)}
      >
        {aDesactivar && (
          <Ficha
            filas={[
              ['Nombre completo', aDesactivar.nombreCompleto],
              ['Usuario', aDesactivar.usuario],
              ['Perfil', aDesactivar.perfil],
            ]}
          />
        )}
        {baja.error && <Mensaje tono="error">{leerErrorApi(baja.error).mensaje}</Mensaje>}
      </ConfirmDialog>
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
  const invalido = (campo: string) => error?.campo === campo;

  const guardar = (e: FormEvent) => {
    e.preventDefault();
    edicion.mutate();
  };

  return (
    <form className="flex flex-col gap-4" onSubmit={guardar} noValidate>
      <div className={REJILLA}>
        <Campo etiqueta="Usuario">
          <Input value={cuenta.usuario} disabled />
        </Campo>
        <Campo etiqueta="Nombre completo">
          <Input value={cuenta.nombreCompleto} disabled />
        </Campo>
        <Campo etiqueta={<>Perfil <Sutil>(SEL-39)</Sutil></>}>
          <NativeSelect
            value={datos.perfilId}
            onChange={(e) => setDatos((d) => ({ ...d, perfilId: e.target.value }))}
            aria-invalid={invalido('perfilId')}
            disabled={guardando}
          >
            <option value="">{props.cargando ? 'Cargando…' : 'Seleccione un perfil…'}</option>
            {props.perfiles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre}
              </option>
            ))}
          </NativeSelect>
        </Campo>
        <Campo etiqueta={<>Nueva contraseña <Sutil>(INP-88)</Sutil></>}>
          <Input
            type="password"
            autoComplete="new-password"
            maxLength={72}
            value={datos.contrasena}
            onChange={(e) => setDatos((d) => ({ ...d, contrasena: e.target.value }))}
            aria-invalid={invalido('contrasena')}
            disabled={guardando}
          />
        </Campo>
        <Campo etiqueta={<>Confirmar nueva contraseña <Sutil>(INP-89)</Sutil></>}>
          <Input
            type="password"
            autoComplete="new-password"
            maxLength={72}
            value={datos.confirmacion}
            onChange={(e) => setDatos((d) => ({ ...d, confirmacion: e.target.value }))}
            aria-invalid={invalido('confirmacion')}
            disabled={guardando}
          />
        </Campo>
      </div>
      <p data-slot="texto" className="text-sm text-muted-foreground">
        Deje la contraseña en blanco para conservar la actual. Si la cambia, debe tener al menos 8 caracteres.
      </p>

      {error && <Mensaje tono="error">{error.mensaje}</Mensaje>}

      <Acciones>
        <Button type="button" variant="outline" onClick={props.alCancelar} disabled={guardando}>
          Cancelar edición
        </Button>
        <Button type="submit" disabled={guardando}>
          {guardando ? 'Guardando…' : 'Guardar cambios'}
        </Button>
      </Acciones>
    </form>
  );
}
