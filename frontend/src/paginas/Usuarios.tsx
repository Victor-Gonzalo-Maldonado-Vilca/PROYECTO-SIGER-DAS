import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api, leerErrorApi } from '../api/cliente';

// Gestión de Usuarios (MOD-01, EDU-0017, INT-067): TBL-44 con SEL-41 y registro de cuentas (ILA-0067 / CU-SEG-03).

type Rol = 'GERENTE' | 'VENDEDOR' | 'MECANICO';

interface FilaCuenta {
  id: number;
  usuario: string;
  nombreCompleto: string;
  perfil: string;
  estado: 'ACTIVA' | 'INACTIVA';
  codigoEmpleado: string | null;
}

interface Opciones {
  empleados: Array<{ id: number; codigo: string; nombreCompleto: string; rol: Rol }>;
  perfiles: Array<{ id: number; nombre: string; rol: Rol }>;
}

const ROLES: Record<Rol, string> = { GERENTE: 'Gerente', VENDEDOR: 'Vendedor', MECANICO: 'Mecánico' };
const ESTADOS: Record<FilaCuenta['estado'], string> = { ACTIVA: 'Activo', INACTIVA: 'Inactivo' };
const VACIO = { empleadoId: '', usuario: '', contrasena: '', confirmacion: '', perfilId: '' };

export default function Usuarios() {
  const [abierto, setAbierto] = useState(false);
  const [datos, setDatos] = useState(VACIO);
  const [exito, setExito] = useState<string | null>(null);
  const [texto, setTexto] = useState('');
  const [criterio, setCriterio] = useState<string | undefined>(undefined);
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
    enabled: abierto,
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

  const campoTexto = (clave: 'usuario' | 'contrasena' | 'confirmacion', etiqueta: string, codigo: string, tipo = 'text') => (
    <label className={invalido(clave) ? 'invalido' : ''}>
      {etiqueta} <span className="sutil">({codigo})</span>
      <input
        type={tipo}
        autoComplete={tipo === 'password' ? 'new-password' : 'off'}
        maxLength={clave === 'usuario' ? 40 : 72}
        value={datos[clave]}
        onChange={(e) => setDatos((d) => ({ ...d, [clave]: e.target.value }))}
        aria-invalid={invalido(clave)}
        disabled={guardando}
      />
    </label>
  );

  return (
    <section>
      <div className="encabezado">
        <h2>Gestión de Usuarios</h2>
        {!abierto && <button onClick={nuevo}>Nuevo usuario</button>}
      </div>

      {exito && <p className="mensaje exito">{exito}</p>}

      {abierto && (
        <form className="tarjeta" onSubmit={guardar} noValidate>
          <h3>Registrar cuenta de usuario</h3>
          {opciones.isSuccess && empleados.length === 0 && (
            <p className="mensaje alerta">Todos los empleados registrados ya tienen cuenta. Registre primero al empleado en Personal.</p>
          )}
          <div className="rejilla">
            <label className={invalido('empleadoId') ? 'invalido' : ''}>
              Empleado
              <select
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
              </select>
            </label>
            {/* INP-84: se toma del empleado (CU-SEG-03), no se escribe. */}
            <label>
              Nombre completo <span className="sutil">(INP-84)</span>
              <input value={elegido?.nombreCompleto ?? ''} disabled />
            </label>
            {campoTexto('usuario', 'Usuario', 'INP-85')}
            {campoTexto('contrasena', 'Contraseña', 'INP-86', 'password')}
            {campoTexto('confirmacion', 'Confirmar contraseña', 'INP-87', 'password')}
            <label className={invalido('perfilId') ? 'invalido' : ''}>
              Perfil <span className="sutil">(SEL-37)</span>
              <select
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
              </select>
            </label>
          </div>
          <p className="sutil">La contraseña debe tener al menos 8 caracteres.</p>

          {error && (
            <p className="mensaje error">
              {error.codigo && <strong>{error.codigo}: </strong>}
              {error.mensaje}
            </p>
          )}

          <div className="acciones">
            <button type="button" className="secundario" onClick={cancelar} disabled={guardando}>
              Cancelar
            </button>
            <button type="submit" disabled={guardando}>
              {guardando ? 'Registrando…' : 'Registrar usuario'}
            </button>
          </div>
        </form>
      )}

      <div className="tarjeta">
        <div className="encabezado">
          <h3>
            Usuarios registrados <span className="sutil">(TBL-44)</span>
          </h3>
          <form className="busqueda compacta" onSubmit={buscar}>
            <input
              placeholder="Nombre o usuario"
              aria-label="Buscar usuario por nombre o usuario (SEL-41)"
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
        {errorLista && <p className="mensaje error">{leerErrorApi(errorLista).mensaje}</p>}
        <div className="tabla-scroll">
          <table>
            <thead>
              <tr>
                <th>Nombre completo</th>
                <th>Usuario</th>
                <th>Perfil</th>
                <th>Estado</th>
                <th>Empleado</th>
              </tr>
            </thead>
            <tbody>
              {cuentas.length === 0 ? (
                <tr>
                  <td colSpan={5} className="sutil">
                    {lista.isPending
                      ? 'Cargando…'
                      : criterio
                        ? 'No se encontraron cuentas que coincidan con la búsqueda.'
                        : 'No hay cuentas de usuario registradas.'}
                  </td>
                </tr>
              ) : (
                cuentas.map((c) => (
                  <tr key={c.id}>
                    <td>{c.nombreCompleto}</td>
                    <td>{c.usuario}</td>
                    <td>{c.perfil}</td>
                    <td>
                      <span className={`estado ${c.estado}`}>{ESTADOS[c.estado]}</span>
                    </td>
                    <td className={c.codigoEmpleado ? '' : 'sutil'}>{c.codigoEmpleado ?? '—'}</td>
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
