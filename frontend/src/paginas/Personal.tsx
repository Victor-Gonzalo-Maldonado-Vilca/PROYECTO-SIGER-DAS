import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api, leerErrorApi } from '../api/cliente';

// INT-027 Gestión de Personal (ILA-0027): TBL-25, BTN-41, INP-49 a INP-54, SEL-16, BTN-01, BTN-02.

interface FilaEmpleado {
  id: number;
  codigo: string;
  nombreCompleto: string;
  dni: string;
  cargo: string;
  rol: string;
}

const ROLES: Record<string, string> = { GERENTE: 'Gerente', VENDEDOR: 'Vendedor', MECANICO: 'Mecánico' };

const VACIO = { nombreCompleto: '', dni: '', direccion: '', telefono: '', cargo: '', sueldo: '', rol: '' };
type Formulario = typeof VACIO;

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
  const consultas = useQueryClient();

  const lista = useQuery({
    queryKey: ['empleados'],
    queryFn: async () => (await api.get<FilaEmpleado[]>('/empleados')).data,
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
  const errorLista = lista.error ? leerErrorApi(lista.error) : null;
  const empleados = lista.data ?? [];

  const cambiar = (clave: keyof Formulario, valor: string) => setDatos((d) => ({ ...d, [clave]: valor }));

  // BTN-41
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
    registro.mutate(datos);
  };

  const invalido = (campo: string) => error?.campo === campo;

  return (
    <section>
      <div className="encabezado">
        <h2>Gestión de Personal</h2>
        {!abierto && <button onClick={nuevo}>Nuevo empleado</button>}
      </div>

      {exito && <p className="mensaje exito">{exito}</p>}

      {abierto && (
        <form className="tarjeta" onSubmit={guardar} noValidate>
          <h3>Nuevo empleado</h3>
          <div className="rejilla">
            {CAMPOS.map((c) => (
              <label key={c.clave} className={invalido(c.clave) ? 'invalido' : ''}>
                {c.etiqueta} <span className="sutil">({c.codigo})</span>
                <input
                  type={c.tipo ?? 'text'}
                  inputMode={c.clave === 'dni' || c.clave === 'telefono' ? 'numeric' : undefined}
                  min={c.tipo === 'number' ? 0 : undefined}
                  step={c.tipo === 'number' ? '0.01' : undefined}
                  maxLength={c.clave === 'dni' ? 8 : undefined}
                  value={datos[c.clave]}
                  onChange={(e) => cambiar(c.clave, e.target.value)}
                  aria-invalid={invalido(c.clave)}
                  disabled={guardando}
                />
              </label>
            ))}
            <label className={invalido('rol') ? 'invalido' : ''}>
              Rol <span className="sutil">(SEL-16)</span>
              <select
                value={datos.rol}
                onChange={(e) => cambiar('rol', e.target.value)}
                aria-invalid={invalido('rol')}
                disabled={guardando}
              >
                <option value="">Seleccione un rol…</option>
                {Object.entries(ROLES).map(([valor, nombre]) => (
                  <option key={valor} value={valor}>
                    {nombre}
                  </option>
                ))}
              </select>
            </label>
          </div>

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
              {guardando ? 'Guardando…' : 'Guardar'}
            </button>
          </div>
        </form>
      )}

      <div className="tarjeta">
        <h3>
          Empleados <span className="sutil">(TBL-25)</span>
        </h3>
        {errorLista && <p className="mensaje error">{errorLista.mensaje}</p>}
        <div className="tabla-scroll">
          <table>
            <thead>
              <tr>
                <th>Código</th>
                <th>Nombre completo</th>
                <th>DNI</th>
                <th>Cargo</th>
                <th>Rol</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {empleados.length === 0 ? (
                <tr>
                  <td colSpan={6} className="sutil">
                    {lista.isPending ? 'Cargando…' : 'No se encontraron empleados registrados en el sistema.'}
                  </td>
                </tr>
              ) : (
                empleados.map((e) => (
                  <tr key={e.id}>
                    <td>{e.codigo}</td>
                    <td>{e.nombreCompleto}</td>
                    <td>{e.dni}</td>
                    <td>{e.cargo}</td>
                    <td>{ROLES[e.rol] ?? e.rol}</td>
                    <td className="sutil">—</td>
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
