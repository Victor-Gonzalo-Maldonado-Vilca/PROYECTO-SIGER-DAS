import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api, leerErrorApi } from '../api/cliente';

// Gestión de Permisos (MOD-01, EDU-0008): registro de perfiles INT-031 (ILA-0031 / CU-SEG-07) con TBL-26.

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

export default function Perfiles() {
  const [abierto, setAbierto] = useState(false);
  const [datos, setDatos] = useState(VACIO);
  const [exito, setExito] = useState<string | null>(null);
  const consultas = useQueryClient();

  // Pasos 2 y 3: TBL-26.
  const lista = useQuery({
    queryKey: ['perfiles', 'lista'],
    queryFn: async () => (await api.get<FilaPerfil[]>('/perfiles')).data,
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
        <h3>
          Perfiles registrados <span className="sutil">(TBL-26)</span>
        </h3>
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
              </tr>
            </thead>
            <tbody>
              {perfiles.length === 0 ? (
                <tr>
                  <td colSpan={4} className="sutil">
                    {lista.isPending ? 'Cargando…' : 'No existen perfiles de permisos registrados.'}
                  </td>
                </tr>
              ) : (
                perfiles.map((p) => (
                  <tr key={p.id}>
                    <td>{p.codigo}</td>
                    <td>{p.nombre}</td>
                    <td>{ROLES[p.rol]}</td>
                    <td>{p.modulos.map(nombreModulo).join(', ')}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
