import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api, leerErrorApi } from '../api/cliente';

// Gestión de Permisos (MOD-01, EDU-0008): registro INT-031 (ILA-0031 / CU-SEG-07) y consulta INT-032 con MOD-11 (ILA-0032 / CU-SEG-08).

type Rol = 'GERENTE' | 'VENDEDOR' | 'MECANICO';

interface FilaPerfil {
  id: number;
  codigo: string;
  nombre: string;
  rol: Rol;
  descripcion: string | null;
  modulos: string[];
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

  const guardando = registro.isPending;
  const error = registro.error ? leerErrorApi(registro.error) : null;
  const invalido = (campo: string) => error?.campo === campo;
  const modulos = catalogo.data ?? [];
  const perfiles = lista.data ?? [];
  const nombreModulo = (codigo: string) => modulos.find((m) => m.codigo === codigo)?.nombre ?? codigo;
  // Pasos 11 y 12: sin rol Gerente, los módulos restringidos quedan deshabilitados.
  const bloqueado = (m: Modulo) => m.soloGerente && datos.rol !== 'GERENTE';

  const elegirRol = (rol: Rol | '') =>
    setDatos((d) => ({
      ...d,
      rol,
      // Al dejar de ser Gerente se desmarcan los módulos que ya no puede tener.
      modulos: rol === 'GERENTE' ? d.modulos : d.modulos.filter((c) => !modulos.find((m) => m.codigo === c)?.soloGerente),
    }));

  const alternar = (codigo: string) =>
    setDatos((d) => ({
      ...d,
      modulos: d.modulos.includes(codigo) ? d.modulos.filter((c) => c !== codigo) : [...d.modulos, codigo],
    }));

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

          <fieldset className={`modulos-perfil ${invalido('modulos') ? 'invalido' : ''}`} disabled={guardando}>
            <legend>
              Módulos habilitados <span className="sutil">(CHK-01)</span>
            </legend>
            {catalogo.isPending && <p className="sutil">Cargando…</p>}
            {modulos.map((m) => (
              <label key={m.codigo} className="casilla">
                <input
                  type="checkbox"
                  checked={datos.modulos.includes(m.codigo)}
                  onChange={() => alternar(m.codigo)}
                  disabled={bloqueado(m)}
                />
                {m.nombre}
                {m.soloGerente && <span className="estado SOLO_GERENTE">Solo Gerente</span>}
              </label>
            ))}
          </fieldset>
          <p className="sutil">
            Los módulos financieros (Personal / RR.HH. y Financiero) y el de Seguridad y Permisos solo se habilitan para el rol
            Gerente.
          </p>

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
                  <tr key={p.id} className={detalle?.id === p.id ? 'seleccionada' : ''}>
                    <td>{p.codigo}</td>
                    <td>{p.nombre}</td>
                    <td>{ROLES[p.rol]}</td>
                    <td>{p.modulos.map(nombreModulo).join(', ')}</td>
                    <td className="acciones-fila">
                      {/* BTN-47 */}
                      <button className="secundario" onClick={() => setDetalle(p)}>
                        Ver detalle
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
    </section>
  );
}
