import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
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

  return (
    <section>
      <div className="encabezado">
        <h2>Gestión de Permisos</h2>
        {!abierto && <button onClick={nuevo}>Nuevo perfil</button>}
      </div>

      {exito && <p className="mensaje exito">{exito}</p>}
      {errorBaja && <p className="mensaje error">{errorBaja}</p>}

      {abierto && (
        <form className="tarjeta" onSubmit={guardar} noValidate>
          <h3>Registrar perfil de permisos</h3>
          <div className="rejilla">
            <label className={invalido('nombre') ? 'invalido' : ''}>
              Nombre del perfil <span className="sutil">(INP-56)</span>
              <input
                maxLength={60}
                value={datos.nombre}
                onChange={(e) => setDatos((d) => ({ ...d, nombre: e.target.value }))}
                aria-invalid={invalido('nombre')}
                disabled={guardando}
              />
            </label>
            <label className={invalido('rol') ? 'invalido' : ''}>
              Rol asociado <span className="sutil">(SEL-17)</span>
              <select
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
              </select>
            </label>
            <label className={`completo ${invalido('descripcion') ? 'invalido' : ''}`}>
              Descripción del perfil <span className="sutil">(INP-57)</span>
              <textarea
                rows={2}
                maxLength={200}
                value={datos.descripcion}
                onChange={(e) => setDatos((d) => ({ ...d, descripcion: e.target.value }))}
                aria-invalid={invalido('descripcion')}
                disabled={guardando}
              />
            </label>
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

          {error && <p className="mensaje error">{error.mensaje}</p>}

          <div className="acciones">
            <button type="button" className="secundario" onClick={cancelar} disabled={guardando}>
              Cancelar
            </button>
            <button type="submit" disabled={guardando}>
              {guardando ? 'Guardando…' : 'Guardar'}
            </button>
          </div>
        </form>
      )}

      <div className="tarjeta">
        <div className="encabezado">
          <h3>
            Perfiles registrados <span className="sutil">(TBL-26)</span>
          </h3>
          <form className="busqueda compacta" onSubmit={buscar}>
            <input
              placeholder="Nombre del perfil o rol"
              aria-label="Buscar perfil por nombre o rol (INP-58)"
              maxLength={120}
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
            />
            <button type="submit">Buscar</button>
            <button type="button" className="secundario" onClick={limpiarFiltro}>
              Limpiar filtro
            </button>
          </form>
        </div>
        {avisoBusqueda && <p className="mensaje error">{avisoBusqueda}</p>}
        {(lista.error ?? catalogo.error) && (
          <p className="mensaje error">{leerErrorApi(lista.error ?? catalogo.error).mensaje}</p>
        )}
        <div className="tabla-scroll">
          <table>
            <thead>
              <tr>
                <th>Código</th>
                <th>Nombre del perfil</th>
                <th>Rol asociado</th>
                <th>Módulos habilitados</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {perfiles.length === 0 ? (
                <tr>
                  <td colSpan={5} className="sutil">
                    {lista.isPending ? 'Cargando…' : criterio ? MSG_99 : MSG_98}
                  </td>
                </tr>
              ) : (
                perfiles.map((p) => (
                  <tr key={p.id} className={[detalle, aEditar, aEliminar].some((x) => x?.id === p.id) ? 'seleccionada' : ''}>
                    <td>{p.codigo}</td>
                    <td>{p.nombre}</td>
                    <td>{ROLES[p.rol]}</td>
                    <td>{p.modulos.map(nombreModulo).join(', ')}</td>
                    <td className="acciones-fila">
                      {/* BTN-47 */}
                      <button className="secundario" onClick={() => setDetalle(p)}>
                        Ver detalle
                      </button>{' '}
                      {/* BTN-48 */}
                      <button
                        className="secundario"
                        onClick={() => {
                          setExito(null);
                          setErrorBaja(null);
                          setAEditar(p);
                        }}
                      >
                        Editar
                      </button>{' '}
                      {/* BTN-49 */}
                      <button className="secundario" onClick={() => pedirEliminacion(p)} disabled={verificacion.isPending}>
                        Eliminar
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {detalle && (
        <div className="fondo-modal" onClick={() => setDetalle(null)}>
          <div className="modal" role="dialog" aria-label="Detalle del perfil de permisos" onClick={(e) => e.stopPropagation()}>
            <h3>
              Detalle del perfil de permisos <span className="sutil">(MOD-11)</span>
            </h3>
            <dl className="ficha">
              <dt>Código</dt>
              <dd>{detalle.codigo}</dd>
              <dt>Nombre del perfil</dt>
              <dd>{detalle.nombre}</dd>
              <dt>Rol asociado</dt>
              <dd>{ROLES[detalle.rol]}</dd>
              <dt>Descripción</dt>
              <dd>{detalle.descripcion ?? 'Sin descripción'}</dd>
            </dl>
            <h4>Módulos</h4>
            {/* Pasos 12 y 13 / RN-SEG-13: habilitados con su nombre completo y los restringidos resaltados. */}
            <ul className="modulos-detalle">
              {modulos.map((m) => {
                const habilitado = detalle.modulos.includes(m.codigo);
                const bloqueadoPorRol = m.soloGerente && detalle.rol !== 'GERENTE';
                return (
                  <li key={m.codigo} className={habilitado ? '' : 'sutil'}>
                    <span className={habilitado ? 'estado ACTIVA' : 'estado'}>{habilitado ? 'Habilitado' : 'No habilitado'}</span>{' '}
                    {m.nombre}
                    {m.soloGerente && (
                      <span className="estado SOLO_GERENTE">
                        {m.esFinanciero ? 'Financiero' : 'Seguridad'} · {bloqueadoPorRol ? 'bloqueado para este rol' : 'solo Gerente'}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
            <div className="acciones">
              {/* BTN-15 */}
              <button type="button" className="secundario" onClick={() => setDetalle(null)}>
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {aEliminar && (
        <div className="fondo-modal" onClick={() => !baja.isPending && setAEliminar(null)}>
          <div className="modal" role="dialog" aria-label="Eliminar perfil de permisos" onClick={(e) => e.stopPropagation()}>
            <h3>
              Eliminar perfil de permisos <span className="sutil">(MOD-13)</span>
            </h3>
            <dl className="ficha">
              <dt>Nombre del perfil</dt>
              <dd>{aEliminar.nombre}</dd>
              <dt>Rol asociado</dt>
              <dd>{ROLES[aEliminar.rol]}</dd>
            </dl>
            {/* LBL-18 */}
            <p className="mensaje alerta">
              ¿Está seguro de que desea eliminar el perfil de permisos {aEliminar.nombre} asociado al rol {ROLES[aEliminar.rol]}? Esta
              acción es permanente e irreversible. El perfil eliminado no podrá recuperarse y deberá ser creado nuevamente si se
              requiere en el futuro.
            </p>
            <div className="acciones">
              {/* BTN-02 */}
              <button type="button" className="secundario" onClick={() => setAEliminar(null)} disabled={baja.isPending}>
                Cancelar
              </button>
              {/* BTN-50 */}
              <button type="button" onClick={() => baja.mutate(aEliminar.id)} disabled={baja.isPending}>
                {baja.isPending ? 'Eliminando…' : 'Confirmar eliminación'}
              </button>
            </div>
          </div>
        </div>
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
  deshabilitado: boolean;
  alAlternar: (codigo: string) => void;
}) {
  return (
    <>
      <fieldset className={`modulos-perfil ${props.invalido ? 'invalido' : ''}`} disabled={props.deshabilitado}>
        <legend>
          Módulos habilitados <span className="sutil">(CHK-01)</span>
        </legend>
        {props.cargando && <p className="sutil">Cargando…</p>}
        {props.modulos.map((m) => (
          <label key={m.codigo} className="casilla">
            <input
              type="checkbox"
              checked={props.elegidos.includes(m.codigo)}
              onChange={() => props.alAlternar(m.codigo)}
              disabled={m.soloGerente && props.rol !== 'GERENTE'}
            />
            {m.nombre}
            {m.soloGerente && <span className="estado SOLO_GERENTE">Solo Gerente</span>}
          </label>
        ))}
      </fieldset>
      <p className="sutil">
        Los módulos financieros (Personal / RR.HH. y Financiero) y el de Seguridad y Permisos solo se habilitan para el rol Gerente.
      </p>
    </>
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
    <div className="fondo-modal" onClick={() => !guardando && props.alCerrar()}>
      <form
        className="modal"
        role="dialog"
        aria-label="Editar perfil de permisos"
        onClick={(e) => e.stopPropagation()}
        onSubmit={guardar}
        noValidate
      >
        <h3>
          Editar perfil {perfil.codigo} <span className="sutil">(MOD-12)</span>
        </h3>
        <div className="rejilla">
          <label className={invalido('nombre') ? 'invalido' : ''}>
            Nombre del perfil <span className="sutil">(INP-56)</span>
            <input
              maxLength={60}
              value={datos.nombre}
              onChange={(e) => setDatos((d) => ({ ...d, nombre: e.target.value }))}
              aria-invalid={invalido('nombre')}
              disabled={guardando}
            />
          </label>
          <label>
            Rol asociado <span className="sutil">(SEL-17)</span>
            <input value={ROLES[perfil.rol]} disabled />
          </label>
          <label className={`completo ${invalido('descripcion') ? 'invalido' : ''}`}>
            Descripción del perfil <span className="sutil">(INP-57)</span>
            <textarea
              rows={2}
              maxLength={200}
              value={datos.descripcion}
              onChange={(e) => setDatos((d) => ({ ...d, descripcion: e.target.value }))}
              aria-invalid={invalido('descripcion')}
              disabled={guardando}
            />
          </label>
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
        <p className="sutil">Para cambiar el rol, registre un perfil nuevo. Los cambios se aplican a las cuentas con este perfil.</p>

        {error && <p className="mensaje error">{error.mensaje}</p>}

        <div className="acciones">
          {/* BTN-02 */}
          <button type="button" className="secundario" onClick={props.alCerrar} disabled={guardando}>
            Cancelar
          </button>
          {/* BTN-01 */}
          <button type="submit" disabled={guardando}>
            {guardando ? 'Guardando…' : 'Guardar'}
          </button>
        </div>
      </form>
    </div>
  );
}
