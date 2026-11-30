import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api, leerErrorApi } from '../api/cliente';

// Gestión de Sueldos (EDU-0011, solo el Gerente): sueldos base INT-044 (ILA-0044) con edición MOD-20 (ILA-0046) y eliminación MOD-21 (ILA-0047), pagos INT-048 (ILA-0048) e historial INT-045 (ILA-0045).

interface FilaSueldo {
  id: number;
  empleadoId: number;
  codigoEmpleado: string;
  empleado: string;
  monto: number;
  fechaVigencia: string;
}

interface OpcionEmpleado {
  id: number;
  codigo: string;
  nombreCompleto: string;
  tieneSueldoVigente: boolean;
}

const VACIO = { empleadoId: '', monto: '', fechaVigencia: '' };

const soles = (n: number) => `S/ ${n.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
// AAAA-MM-DD -> DD/MM/AAAA sin pasar por Date (evita el desfase de zona horaria).
const fecha = (iso: string) => iso.split('-').reverse().join('/');

interface FilaPago {
  id: number;
  empleadoId: number;
  codigoEmpleado: string;
  empleado: string;
  monto: number;
  fechaPago: string;
}

interface EmpleadoConSueldo {
  id: number;
  codigo: string;
  nombreCompleto: string;
  sueldo: number;
}

// SEL-26 (empleado) y SEL-14 (período) de ILA-0045; vacío = sin ese filtro.
interface FiltroPagos {
  empleadoId: string;
  desde: string;
  hasta: string;
}

const SIN_FILTRO: FiltroPagos = { empleadoId: '', desde: '', hasta: '' };
const MSG_113 = 'El periodo seleccionado no es válido. La fecha inicial no puede ser posterior a la fecha final.';
const MSG_114 = 'No se encontraron pagos registrados para los criterios seleccionados.';

const PESTANAS = [
  { clave: 'sueldos', titulo: 'Sueldos base' },
  { clave: 'pagos', titulo: 'Pagos' },
] as const;

export default function Sueldos() {
  const [pestana, setPestana] = useState<(typeof PESTANAS)[number]['clave']>('sueldos');

  return (
    <section>
      <div className="encabezado">
        <h2>Gestión de Sueldos</h2>
        <div className="pestanas-internas">
          {PESTANAS.map((p) => (
            <button key={p.clave} className={p.clave === pestana ? '' : 'secundario'} onClick={() => setPestana(p.clave)}>
              {p.titulo}
            </button>
          ))}
        </div>
      </div>
      {pestana === 'sueldos' ? <SueldosBase /> : <PagosSueldo />}
    </section>
  );
}

// INT-044: TBL-33 y registro de sueldo base (ILA-0044); BTN-03 abre MOD-20 (ILA-0046) y BTN-04 abre MOD-21 (ILA-0047).
function SueldosBase() {
  const [abierto, setAbierto] = useState(false);
  const [datos, setDatos] = useState(VACIO);
  const [exito, setExito] = useState<string | null>(null);
  const [enEdicion, setEnEdicion] = useState<FilaSueldo | null>(null);
  const [aEliminar, setAEliminar] = useState<FilaSueldo | null>(null);
  // MSG-115 y MSG-127: se muestran fuera del modal, que ya se cerró.
  const [errorEdicion, setErrorEdicion] = useState<string | null>(null);
  const consultas = useQueryClient();

  const lista = useQuery({
    queryKey: ['sueldos', 'lista'],
    queryFn: async () => (await api.get<FilaSueldo[]>('/sueldos')).data,
  });
  // SEL-26: se carga al abrir el formulario (BTN-98).
  const empleados = useQuery({
    queryKey: ['sueldos', 'empleados'],
    queryFn: async () => (await api.get<OpcionEmpleado[]>('/sueldos/empleados')).data,
    enabled: abierto,
  });

  // BTN-01: el backend valida MSG-122, MSG-123 y MSG-124.
  const registro = useMutation({
    mutationFn: async () => (await api.post<{ mensaje: string }>('/sueldos', datos)).data,
    onSuccess: (r) => {
      setExito(r.mensaje); // MSG-125
      setDatos(VACIO);
      return consultas.invalidateQueries({ queryKey: ['sueldos'] });
    },
  });
  // BTN-20: el backend responde MSG-128 o MSG-127; en ambos casos se cierra MOD-21 y se refresca TBL-33.
  const baja = useMutation({
    mutationFn: async (id: number) => (await api.delete<{ mensaje: string }>(`/sueldos/${id}`)).data,
    onSuccess: (r) => setExito(r.mensaje),
    onError: (e) => {
      const fallo = leerErrorApi(e);
      setErrorEdicion(fallo.codigo ? `${fallo.codigo}: ${fallo.mensaje}` : fallo.mensaje);
    },
    onSettled: () => {
      setAEliminar(null);
      return consultas.invalidateQueries({ queryKey: ['sueldos'] });
    },
  });

  const guardando = registro.isPending;
  const error = registro.error ? leerErrorApi(registro.error) : null;
  const errorLista = lista.error ?? empleados.error;
  const invalido = (campo: string) => error?.campo === campo;
  const sueldos = lista.data ?? [];
  const opciones = empleados.data ?? [];

  // BTN-98
  const nuevo = () => {
    setAbierto(true);
    setExito(null);
    setErrorEdicion(null);
    registro.reset();
  };

  // BTN-03
  const editar = (s: FilaSueldo) => {
    setExito(null);
    setErrorEdicion(null);
    setEnEdicion(s);
  };

  // BTN-04
  const pedirBaja = (s: FilaSueldo) => {
    setExito(null);
    setErrorEdicion(null);
    setAEliminar(s);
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
    <>
      {!abierto && (
        <div className="acciones izquierda">
          <button onClick={nuevo}>Nuevo sueldo</button>
        </div>
      )}

      {exito && <p className="mensaje exito">{exito}</p>}
      {errorEdicion && <p className="mensaje error">{errorEdicion}</p>}
      {errorLista && <p className="mensaje error">{leerErrorApi(errorLista).mensaje}</p>}

      {abierto && (
        <form className="tarjeta" onSubmit={guardar} noValidate>
          <h3>Nuevo sueldo base</h3>
          {empleados.isSuccess && opciones.length === 0 && (
            <p className="mensaje alerta">
              No existen empleados activos registrados. Registre al menos un empleado antes de asignar sueldos.
            </p>
          )}
          <div className="rejilla">
            <label className={invalido('empleadoId') ? 'invalido' : ''}>
              Empleado <span className="sutil">(SEL-26)</span>
              <select
                value={datos.empleadoId}
                onChange={(e) => setDatos((d) => ({ ...d, empleadoId: e.target.value }))}
                aria-invalid={invalido('empleadoId')}
                disabled={guardando}
              >
                <option value="">{empleados.isPending ? 'Cargando…' : 'Seleccione un empleado…'}</option>
                {opciones.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.codigo} · {o.nombreCompleto}
                    {o.tieneSueldoVigente ? ' (ya tiene sueldo vigente)' : ''}
                  </option>
                ))}
              </select>
            </label>
            <label className={invalido('monto') ? 'invalido' : ''}>
              Monto (S/) <span className="sutil">(INP-54)</span>
              <input
                type="number"
                min={0}
                step="0.01"
                value={datos.monto}
                onChange={(e) => setDatos((d) => ({ ...d, monto: e.target.value }))}
                aria-invalid={invalido('monto')}
                disabled={guardando}
              />
            </label>
            <label className={invalido('fechaVigencia') ? 'invalido' : ''}>
              Fecha de vigencia <span className="sutil">(INP-71)</span>
              <input
                type="date"
                value={datos.fechaVigencia}
                onChange={(e) => setDatos((d) => ({ ...d, fechaVigencia: e.target.value }))}
                aria-invalid={invalido('fechaVigencia')}
                disabled={guardando}
              />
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
          Sueldos base por empleado <span className="sutil">(TBL-33)</span>
        </h3>
        <div className="tabla-scroll">
          <table>
            <thead>
              <tr>
                <th>Código</th>
                <th>Empleado</th>
                <th>Monto</th>
                <th>Fecha de vigencia</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {sueldos.length === 0 ? (
                <tr>
                  <td colSpan={5} className="sutil">
                    {lista.isPending ? 'Cargando…' : 'Aún no hay sueldos base registrados.'}
                  </td>
                </tr>
              ) : (
                sueldos.map((s) => (
                  <tr key={s.id}>
                    <td>{s.codigoEmpleado}</td>
                    <td>{s.empleado}</td>
                    <td>{soles(s.monto)}</td>
                    <td>{fecha(s.fechaVigencia)}</td>
                    <td className="acciones-fila">
                      <button className="secundario" onClick={() => editar(s)}>
                        Editar
                      </button>
                      <button className="secundario" onClick={() => pedirBaja(s)}>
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

      {aEliminar && (
        <div className="fondo-modal" onClick={() => !baja.isPending && setAEliminar(null)}>
          <div className="modal" role="dialog" aria-label="Eliminar sueldo base" onClick={(e) => e.stopPropagation()}>
            <h3>
              Eliminar sueldo base <span className="sutil">(MOD-21)</span>
            </h3>
            <dl className="ficha">
              <dt>Empleado</dt>
              <dd>
                {aEliminar.codigoEmpleado} · {aEliminar.empleado}
              </dd>
              <dt>Monto</dt>
              <dd>{soles(aEliminar.monto)}</dd>
              <dt>Fecha de vigencia</dt>
              <dd>{fecha(aEliminar.fechaVigencia)}</dd>
            </dl>
            <p className="mensaje alerta">
              <strong>MSG-126: </strong>
              ¿Está seguro de eliminar el registro de sueldo de este empleado? Esta acción no se puede deshacer.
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

      {enEdicion && (
        <ModalEdicionSueldo
          sueldo={enEdicion}
          alCerrar={() => setEnEdicion(null)}
          alTerminar={(r) => {
            setEnEdicion(null);
            if (r.ok) setExito(r.mensaje); // MSG-116
            else setErrorEdicion(r.mensaje); // MSG-115
          }}
        />
      )}
    </>
  );
}

// MOD-20 (ILA-0046): SEL-26 en solo lectura; monto (INP-54) y fecha de vigencia (INP-71) editables.
function ModalEdicionSueldo(props: {
  sueldo: FilaSueldo;
  alCerrar: () => void;
  alTerminar: (r: { ok: boolean; mensaje: string }) => void;
}) {
  const { sueldo } = props;
  const [datos, setDatos] = useState({ monto: String(sueldo.monto), fechaVigencia: sueldo.fechaVigencia });
  const consultas = useQueryClient();

  // BTN-01: el backend valida MSG-122, MSG-123 y MSG-115.
  const edicion = useMutation({
    mutationFn: async () => (await api.put<{ mensaje: string }>(`/sueldos/${sueldo.id}`, datos)).data,
    onSuccess: async (r) => {
      await consultas.invalidateQueries({ queryKey: ['sueldos'] });
      props.alTerminar({ ok: true, mensaje: r.mensaje });
    },
    onError: async (e) => {
      const error = leerErrorApi(e);
      if (error.codigo !== 'MSG-115') return;
      // Paso 6: cierra MOD-20 y refresca TBL-33.
      await consultas.invalidateQueries({ queryKey: ['sueldos'] });
      props.alTerminar({ ok: false, mensaje: `MSG-115: ${error.mensaje}` });
    },
  });
  const guardando = edicion.isPending;
  const error = edicion.error ? leerErrorApi(edicion.error) : null;
  const invalido = (campo: string) => error?.campo === campo;

  const guardar = (e: FormEvent) => {
    e.preventDefault();
    edicion.mutate();
  };

  // BTN-02: cierra sin escribir.
  const cerrar = () => !guardando && props.alCerrar();

  return (
    <div className="fondo-modal" onClick={cerrar}>
      <div className="modal" role="dialog" aria-label="Editar sueldo base" onClick={(e) => e.stopPropagation()}>
        <h3>
          Editar sueldo base <span className="sutil">(MOD-20)</span>
        </h3>
        <form onSubmit={guardar} noValidate>
          <div className="rejilla">
            <label>
              Empleado <span className="sutil">(SEL-26)</span>
              <input value={`${sueldo.codigoEmpleado} · ${sueldo.empleado}`} disabled />
            </label>
            <label className={invalido('monto') ? 'invalido' : ''}>
              Monto (S/) <span className="sutil">(INP-54)</span>
              <input
                type="number"
                min={0}
                step="0.01"
                value={datos.monto}
                onChange={(e) => setDatos((d) => ({ ...d, monto: e.target.value }))}
                aria-invalid={invalido('monto')}
                disabled={guardando}
              />
            </label>
            <label className={invalido('fechaVigencia') ? 'invalido' : ''}>
              Fecha de vigencia <span className="sutil">(INP-71)</span>
              <input
                type="date"
                value={datos.fechaVigencia}
                onChange={(e) => setDatos((d) => ({ ...d, fechaVigencia: e.target.value }))}
                aria-invalid={invalido('fechaVigencia')}
                disabled={guardando}
              />
            </label>
          </div>

          {error && error.codigo !== 'MSG-115' && (
            <p className="mensaje error">
              {error.codigo && <strong>{error.codigo}: </strong>}
              {error.mensaje}
            </p>
          )}

          <div className="acciones">
            <button type="button" className="secundario" onClick={cerrar} disabled={guardando}>
              Cancelar
            </button>
            <button type="submit" disabled={guardando}>
              {guardando ? 'Guardando…' : 'Guardar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// INT-048: registro de pago (ILA-0048) e INT-045: historial TBL-34 con filtros (ILA-0045).
function PagosSueldo() {
  const [abierto, setAbierto] = useState(false);
  const [datos, setDatos] = useState({ empleadoId: '', monto: '', fechaPago: '' });
  const [exito, setExito] = useState<string | null>(null);
  // filtro: lo que el Gerente está eligiendo; aplicado: lo último buscado con BTN-13 (null = sin búsqueda).
  const [filtro, setFiltro] = useState<FiltroPagos>(SIN_FILTRO);
  const [aplicado, setAplicado] = useState<FiltroPagos | null>(null);
  const [errorFiltro, setErrorFiltro] = useState<string | null>(null);
  const consultas = useQueryClient();

  const lista = useQuery({
    queryKey: ['sueldos', 'pagos', 'historial', aplicado],
    queryFn: async () => {
      const params = Object.fromEntries(Object.entries(aplicado ?? {}).filter(([, v]) => v !== ''));
      return (await api.get<FilaPago[]>('/pagos-sueldo', { params })).data;
    },
    // Conserva las filas anteriores mientras llega la nueva búsqueda (sin parpadeo).
    placeholderData: (anteriores) => anteriores,
  });
  // SEL-26 del filtro: todos los empleados, tengan o no sueldo vigente.
  const todos = useQuery({
    queryKey: ['sueldos', 'empleados'],
    queryFn: async () => (await api.get<OpcionEmpleado[]>('/sueldos/empleados')).data,
  });
  // SEL-26: solo empleados con sueldo vigente.
  const empleados = useQuery({
    queryKey: ['sueldos', 'pagos', 'empleados'],
    queryFn: async () => (await api.get<EmpleadoConSueldo[]>('/pagos-sueldo/empleados')).data,
    enabled: abierto,
  });
  const opciones = empleados.data ?? [];
  // LBL-32: sueldo base vigente como referencia (no obliga al monto).
  const referencia = opciones.find((o) => String(o.id) === datos.empleadoId);

  // BTN-01: el backend valida MSG-129, MSG-130 y MSG-131.
  const registro = useMutation({
    mutationFn: async () => (await api.post<{ mensaje: string }>('/pagos-sueldo', datos)).data,
    onSuccess: (r) => {
      setExito(r.mensaje); // MSG-132
      setDatos({ empleadoId: '', monto: '', fechaPago: '' });
      return consultas.invalidateQueries({ queryKey: ['sueldos', 'pagos'] });
    },
  });
  const guardando = registro.isPending;
  const error = registro.error ? leerErrorApi(registro.error) : null;
  const errorLista = lista.error ?? empleados.error ?? todos.error;
  const invalido = (campo: string) => error?.campo === campo;
  const pagos = lista.data ?? [];

  // BTN-13: MSG-113 se valida aquí antes de consultar (el backend lo vuelve a validar).
  const buscar = (e: FormEvent) => {
    e.preventDefault();
    if (filtro.desde && filtro.hasta && filtro.desde > filtro.hasta) {
      setErrorFiltro(MSG_113);
      return;
    }
    setErrorFiltro(null);
    setAplicado({ ...filtro });
  };

  // BTN-16: restaura el listado completo.
  const limpiarFiltros = () => {
    setFiltro(SIN_FILTRO);
    setAplicado(null);
    setErrorFiltro(null);
  };

  const nuevo = () => {
    setAbierto(true);
    setExito(null);
    registro.reset();
  };

  // BTN-02
  const cancelar = () => {
    setAbierto(false);
    setDatos({ empleadoId: '', monto: '', fechaPago: '' });
    registro.reset();
  };

  const guardar = (e: FormEvent) => {
    e.preventDefault();
    setExito(null);
    registro.mutate();
  };

  return (
    <>
      {!abierto && (
        <div className="acciones izquierda">
          <button onClick={nuevo}>Registrar pago</button>
        </div>
      )}

      {exito && <p className="mensaje exito">{exito}</p>}
      {errorLista && <p className="mensaje error">{leerErrorApi(errorLista).mensaje}</p>}

      {abierto && (
        <form className="tarjeta" onSubmit={guardar} noValidate>
          <h3>Registrar pago de sueldo</h3>
          {empleados.isSuccess && opciones.length === 0 && (
            <p className="mensaje alerta">
              No existen empleados con sueldo base vigente registrado. Registre un sueldo base antes de continuar.
            </p>
          )}
          <div className="rejilla">
            <label className={invalido('empleadoId') ? 'invalido' : ''}>
              Empleado <span className="sutil">(SEL-26)</span>
              <select
                value={datos.empleadoId}
                onChange={(e) => setDatos((d) => ({ ...d, empleadoId: e.target.value }))}
                aria-invalid={invalido('empleadoId')}
                disabled={guardando}
              >
                <option value="">{empleados.isPending ? 'Cargando…' : 'Seleccione un empleado…'}</option>
                {opciones.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.codigo} · {o.nombreCompleto}
                  </option>
                ))}
              </select>
              <span className="sutil">
                Sueldo base vigente <span>(LBL-32)</span>: {referencia ? soles(referencia.sueldo) : '—'}
              </span>
            </label>
            <label className={invalido('monto') ? 'invalido' : ''}>
              Monto del pago (S/) <span className="sutil">(INP-72)</span>
              <input
                type="number"
                min={0}
                step="0.01"
                value={datos.monto}
                onChange={(e) => setDatos((d) => ({ ...d, monto: e.target.value }))}
                aria-invalid={invalido('monto')}
                disabled={guardando}
              />
            </label>
            <label className={invalido('fechaPago') ? 'invalido' : ''}>
              Fecha del pago <span className="sutil">(INP-73)</span>
              <input
                type="date"
                value={datos.fechaPago}
                onChange={(e) => setDatos((d) => ({ ...d, fechaPago: e.target.value }))}
                aria-invalid={invalido('fechaPago')}
                disabled={guardando}
              />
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
          Historial de pagos <span className="sutil">(TBL-34)</span>
        </h3>
        <form className="filtros filtros-pagos" onSubmit={buscar} noValidate>
          <label>
            <span>
              Empleado <span className="sutil">(SEL-26)</span>
            </span>
            <select value={filtro.empleadoId} onChange={(e) => setFiltro((f) => ({ ...f, empleadoId: e.target.value }))}>
              <option value="">{todos.isPending ? 'Cargando…' : 'Todos los empleados'}</option>
              {(todos.data ?? []).map((o) => (
                <option key={o.id} value={o.id}>
                  {o.codigo} · {o.nombreCompleto}
                </option>
              ))}
            </select>
          </label>
          <label className={errorFiltro ? 'invalido' : ''}>
            <span>
              Desde <span className="sutil">(SEL-14)</span>
            </span>
            <input
              type="date"
              value={filtro.desde}
              onChange={(e) => setFiltro((f) => ({ ...f, desde: e.target.value }))}
              aria-invalid={!!errorFiltro}
            />
          </label>
          <label className={errorFiltro ? 'invalido' : ''}>
            <span>
              Hasta <span className="sutil">(SEL-14)</span>
            </span>
            <input
              type="date"
              value={filtro.hasta}
              onChange={(e) => setFiltro((f) => ({ ...f, hasta: e.target.value }))}
              aria-invalid={!!errorFiltro}
            />
          </label>
          <button type="submit" disabled={lista.isFetching}>
            Buscar
          </button>
          <button type="button" className="secundario" onClick={limpiarFiltros}>
            Limpiar filtros
          </button>
        </form>
        {errorFiltro && (
          <p className="mensaje error">
            <strong>MSG-113: </strong>
            {errorFiltro}
          </p>
        )}
        <div className="tabla-scroll">
          <table>
            <thead>
              <tr>
                <th>Código</th>
                <th>Empleado</th>
                <th>Monto</th>
                <th>Fecha de pago</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {pagos.length === 0 ? (
                <tr>
                  <td colSpan={5} className="sutil">
                    {lista.isPending ? 'Cargando…' : aplicado ? `MSG-114: ${MSG_114}` : 'Aún no hay pagos registrados.'}
                  </td>
                </tr>
              ) : (
                pagos.map((p) => (
                  <tr key={p.id}>
                    <td>{p.codigoEmpleado}</td>
                    <td>{p.empleado}</td>
                    <td>{soles(p.monto)}</td>
                    <td>{fecha(p.fechaPago)}</td>
                    <td className="sutil">—</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
