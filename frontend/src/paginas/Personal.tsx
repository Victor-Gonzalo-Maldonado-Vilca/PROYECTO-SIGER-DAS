import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api, leerErrorApi } from '../api/cliente';

// INT-027/INT-028 Gestión de Personal: registro (ILA-0027) y consulta con detalle MOD-08 (ILA-0028).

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
}

const soles = (n: number) => `S/ ${n.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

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
  // INP-55: texto escrito; criterio es el que se aplicó con BTN-13 (undefined = todos).
  const [texto, setTexto] = useState('');
  const [criterio, setCriterio] = useState<string | undefined>(undefined);
  const [detalleId, setDetalleId] = useState<number | null>(null);
  const consultas = useQueryClient();

  const lista = useQuery({
    queryKey: ['empleados', 'lista', criterio],
    queryFn: async () =>
      (await api.get<FilaEmpleado[]>('/empleados', { params: criterio === undefined ? {} : { q: criterio } })).data,
  });

  // BTN-42: MOD-08 en solo lectura.
  const detalle = useQuery({
    queryKey: ['empleados', 'detalle', detalleId],
    queryFn: async () => (await api.get<DetalleEmpleado>(`/empleados/${detalleId}`)).data,
    enabled: detalleId !== null,
    gcTime: 0,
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

  // BTN-13: el backend responde MSG-91 si el criterio está vacío.
  const buscar = (e: FormEvent) => {
    e.preventDefault();
    setCriterio(texto);
  };

  // BTN-16
  const limpiarFiltro = () => {
    setTexto('');
    setCriterio(undefined);
  };

  const errorDetalle = detalle.error ? leerErrorApi(detalle.error) : null;
  const vacio =
    criterio === undefined
      ? 'MSG-90: No se encontraron empleados registrados en el sistema. Puede iniciar el registro de un nuevo empleado.'
      : 'MSG-91: No se encontraron empleados que coincidan con el criterio de búsqueda ingresado. Verifique el dato e intente nuevamente.';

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
        <div className="encabezado">
          <h3>
            Empleados <span className="sutil">(TBL-25)</span>
          </h3>
          <form className="busqueda compacta" onSubmit={buscar}>
            <input
              placeholder="Nombre completo, DNI o cargo"
              aria-label="Buscar empleado (INP-55)"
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
        {errorLista && (
          <p className="mensaje error">
            {errorLista.codigo && <strong>{errorLista.codigo}: </strong>}
            {errorLista.mensaje}
          </p>
        )}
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
                    {lista.isPending ? 'Cargando…' : errorLista ? '—' : vacio}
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
                    <td>
                      <button className="secundario enlinea" onClick={() => setDetalleId(e.id)}>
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

      {detalleId !== null && (
        <div className="fondo-modal" onClick={() => setDetalleId(null)}>
          <div className="modal" role="dialog" aria-label="Detalle del empleado" onClick={(e) => e.stopPropagation()}>
            <h3>
              Detalle del empleado <span className="sutil">(MOD-08)</span>
            </h3>
            {detalle.isPending && <p className="sutil">Cargando…</p>}
            {errorDetalle && <p className="mensaje error">{errorDetalle.mensaje}</p>}
            {detalle.data && (
              <dl className="ficha">
                <dt>Código</dt>
                <dd>{detalle.data.codigo}</dd>
                <dt>Nombre completo</dt>
                <dd>{detalle.data.nombreCompleto}</dd>
                <dt>DNI</dt>
                <dd>{detalle.data.dni}</dd>
                <dt>Dirección</dt>
                <dd>{detalle.data.direccion}</dd>
                <dt>Teléfono</dt>
                <dd>{detalle.data.telefono}</dd>
                <dt>Cargo</dt>
                <dd>{detalle.data.cargo}</dd>
                <dt>Sueldo</dt>
                <dd>{detalle.data.sueldo === null ? 'Sin sueldo vigente' : soles(detalle.data.sueldo)}</dd>
                <dt>Rol asignado</dt>
                <dd>{ROLES[detalle.data.rol] ?? detalle.data.rol}</dd>
              </dl>
            )}
            <div className="acciones">
              <button type="button" className="secundario" onClick={() => setDetalleId(null)}>
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
