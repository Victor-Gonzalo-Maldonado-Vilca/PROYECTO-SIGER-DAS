import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api, leerErrorApi } from '../api/cliente';

// Gestión de Personal: registro (ILA-0027), consulta MOD-08 (ILA-0028), edición MOD-09 (ILA-0029) y baja MOD-10 (ILA-0030).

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
  version: number;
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
  const [edicionId, setEdicionId] = useState<number | null>(null);
  const [aEliminar, setAEliminar] = useState<FilaEmpleado | null>(null);
  const [errorBaja, setErrorBaja] = useState<string | null>(null);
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

  // BTN-45: el backend verifica referencias (RN-PER-05) antes del DELETE.
  const baja = useMutation({
    mutationFn: async (id: number) => (await api.delete<{ mensaje: string }>(`/empleados/${id}`)).data,
    onSuccess: (r) => {
      setExito(r.mensaje); // paso 10: MSG-93
      return consultas.invalidateQueries({ queryKey: ['empleados'] });
    },
    // ESP-0030 paso 4: con referencias, se cierra MOD-10 y se informa.
    onError: (e) => {
      const fallo = leerErrorApi(e);
      setErrorBaja(fallo.mensaje);
      return consultas.invalidateQueries({ queryKey: ['empleados'] });
    },
    onSettled: () => setAEliminar(null),
  });
  const errorLista = lista.error ? leerErrorApi(lista.error) : null;
  const empleados = lista.data ?? [];

  const cambiar = (clave: keyof Formulario, valor: string) => setDatos((d) => ({ ...d, [clave]: valor }));

  // BTN-41
  const nuevo = () => {
    setAbierto(true);
    setExito(null);
    setErrorBaja(null);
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
      {errorBaja && <p className="mensaje error">{errorBaja}</p>}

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
                      <button className="secundario" onClick={() => setDetalleId(e.id)}>
                        Ver detalle
                      </button>
                      <button
                        className="secundario"
                        onClick={() => {
                          setExito(null);
                          setErrorBaja(null);
                          setEdicionId(e.id);
                        }}
                      >
                        Editar
                      </button>
                      <button
                        className="secundario"
                        onClick={() => {
                          setExito(null);
                          setErrorBaja(null);
                          setAEliminar(e);
                        }}
                      >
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

      {aEliminar && (
        <div className="fondo-modal" onClick={() => !baja.isPending && setAEliminar(null)}>
          <div className="modal" role="dialog" aria-label="Eliminar empleado" onClick={(e) => e.stopPropagation()}>
            <h3>
              Eliminar empleado <span className="sutil">(MOD-10)</span>
            </h3>
            <dl className="ficha">
              <dt>Nombre completo</dt>
              <dd>{aEliminar.nombreCompleto}</dd>
              <dt>DNI</dt>
              <dd>{aEliminar.dni}</dd>
            </dl>
            {/* LBL-17 */}
            <p className="mensaje alerta">
              ¿Está seguro de que desea eliminar el registro del empleado {aEliminar.nombreCompleto} con DNI {aEliminar.dni}?
              Esta acción es permanente e irreversible. El registro eliminado no podrá recuperarse y deberá ser creado
              nuevamente si se requiere en el futuro.
            </p>
            <div className="acciones">
              <button type="button" className="secundario" onClick={() => setAEliminar(null)} disabled={baja.isPending}>
                Cancelar
              </button>
              <button type="button" onClick={() => baja.mutate(aEliminar.id)} disabled={baja.isPending}>
                {baja.isPending ? 'Eliminando…' : 'Confirmar eliminación'}
              </button>
            </div>
          </div>
        </div>
      )}

      {edicionId !== null && (
        <ModalEdicion
          empleadoId={edicionId}
          alCerrar={() => setEdicionId(null)}
          alGuardar={(mensaje) => {
            setEdicionId(null);
            setExito(mensaje); // paso 14: MSG-92
          }}
        />
      )}
    </section>
  );
}

// MOD-09 (ILA-0029): carga el empleado y muestra el formulario solo cuando hay datos.
function ModalEdicion(props: { empleadoId: number; alCerrar: () => void; alGuardar: (mensaje: string) => void }) {
  const empleado = useQuery({
    queryKey: ['empleados', 'detalle', props.empleadoId],
    queryFn: async () => (await api.get<DetalleEmpleado>(`/empleados/${props.empleadoId}`)).data,
    gcTime: 0,
  });
  const errorCarga = empleado.error ? leerErrorApi(empleado.error) : null;

  return (
    <div className="fondo-modal" onClick={props.alCerrar}>
      <div className="modal" role="dialog" aria-label="Editar empleado" onClick={(e) => e.stopPropagation()}>
        <h3>
          Editar empleado <span className="sutil">(MOD-09)</span>
        </h3>
        {empleado.isPending && <p className="sutil">Cargando…</p>}
        {errorCarga && <p className="mensaje error">{errorCarga.mensaje}</p>}
        {empleado.data ? (
          <FormularioEdicion empleado={empleado.data} alCerrar={props.alCerrar} alGuardar={props.alGuardar} />
        ) : (
          <div className="acciones">
            <button type="button" className="secundario" onClick={props.alCerrar}>
              Cancelar
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function FormularioEdicion(props: { empleado: DetalleEmpleado; alCerrar: () => void; alGuardar: (mensaje: string) => void }) {
  const { empleado } = props;
  const [datos, setDatos] = useState({
    direccion: empleado.direccion,
    telefono: empleado.telefono,
    cargo: empleado.cargo,
    sueldo: empleado.sueldo === null ? '' : String(empleado.sueldo),
  });
  const consultas = useQueryClient();

  // BTN-01: pasos 10 a 14; el backend valida MSG-85 y MSG-87.
  const edicion = useMutation({
    mutationFn: async () =>
      (await api.put<{ mensaje: string }>(`/empleados/${empleado.id}`, { ...datos, version: empleado.version })).data,
    onSuccess: async (r) => {
      await consultas.invalidateQueries({ queryKey: ['empleados'] });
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

  const editables: Array<{ clave: keyof typeof datos; etiqueta: string; codigo: string; tipo?: string }> = [
    { clave: 'direccion', etiqueta: 'Dirección', codigo: 'INP-51' },
    { clave: 'telefono', etiqueta: 'Teléfono', codigo: 'INP-52' },
    { clave: 'cargo', etiqueta: 'Cargo', codigo: 'INP-53' },
    { clave: 'sueldo', etiqueta: 'Sueldo (S/)', codigo: 'INP-54', tipo: 'number' },
  ];

  return (
    <form onSubmit={guardar} noValidate>
      <div className="rejilla">
        {/* INP-49, INP-50 y SEL-16 en solo lectura: el rol se cambia en Gestión de Permisos (EDU-0008). */}
        <label>
          Nombre completo <span className="sutil">(INP-49)</span>
          <input value={empleado.nombreCompleto} disabled />
        </label>
        <label>
          DNI <span className="sutil">(INP-50)</span>
          <input value={empleado.dni} disabled />
        </label>
        <label>
          Rol <span className="sutil">(SEL-16)</span>
          <input value={ROLES[empleado.rol] ?? empleado.rol} disabled />
        </label>
        {editables.map((c) => (
          <label key={c.clave} className={invalido(c.clave) ? 'invalido' : ''}>
            {c.etiqueta} <span className="sutil">({c.codigo})</span>
            <input
              type={c.tipo ?? 'text'}
              inputMode={c.clave === 'telefono' ? 'numeric' : undefined}
              min={c.tipo === 'number' ? 0 : undefined}
              step={c.tipo === 'number' ? '0.01' : undefined}
              value={datos[c.clave]}
              onChange={(e) => setDatos((d) => ({ ...d, [c.clave]: e.target.value }))}
              aria-invalid={invalido(c.clave)}
              disabled={guardando}
            />
          </label>
        ))}
      </div>

      {error && (
        <p className="mensaje error">
          {error.codigo && <strong>{error.codigo}: </strong>}
          {error.mensaje}
        </p>
      )}

      <div className="acciones">
        <button type="button" className="secundario" onClick={props.alCerrar} disabled={guardando}>
          Cancelar
        </button>
        <button type="submit" disabled={guardando}>
          {guardando ? 'Guardando…' : 'Guardar'}
        </button>
      </div>
    </form>
  );
}
