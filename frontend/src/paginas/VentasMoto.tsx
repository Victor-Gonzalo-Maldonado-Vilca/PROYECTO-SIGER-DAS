import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { api, leerErrorApi, type ErrorApi } from '../api/cliente';
import { AsociarCliente } from '../componentes/AsociarCliente';
import { ComprobanteVentaMoto } from '../componentes/ComprobanteVentaMoto';
import { ModalDetalleVenta, ModalEliminarVenta } from '../componentes/ModalesVentaMoto';
import type { EstadoVenta, FilaVentaMoto, Usuario } from '../tipos';

/**
 * INT-012 — Gestión de Venta de Motos (EDU-0004).
 * Formulario de ILA-0012 (INP-30 a INP-35, BTN-01 Guardar, BTN-02 Cancelar)
 * y listado de ventas TBL-12.
 */

const VACIO = { marca: '', modelo: '', anio: '', color: '', numeroMotor: '', numeroChasis: '', precio: '', tipoVehiculo: 'MOTO' };
type Formulario = typeof VACIO;

const CAMPOS: Array<{ campo: keyof Formulario; id: string; etiqueta: string; tipo?: string; ayuda?: string }> = [
  { campo: 'marca', id: 'INP-30', etiqueta: 'Marca' },
  { campo: 'modelo', id: 'INP-31', etiqueta: 'Modelo' },
  { campo: 'anio', id: 'INP-32', etiqueta: 'Año', tipo: 'number' },
  { campo: 'color', id: 'INP-33', etiqueta: 'Color' },
  { campo: 'numeroMotor', id: 'INP-34', etiqueta: 'N.° de motor' },
  { campo: 'numeroChasis', id: 'INP-35', etiqueta: 'N.° de chasis' },
  // Adición al catálogo: ILA-0012 no lo pide, pero la boleta (ILA-0018) necesita el monto.
  { campo: 'precio', id: 'nuevo', etiqueta: 'Precio de venta (S/, IGV incluido)', ayuda: 'Ej.: 5490.00' },
];

const FILTROS_VACIOS = { nroVenta: '', numeroMotor: '', numeroChasis: '', cliente: '' };

interface ListadoVentas {
  ventas: FilaVentaMoto[];
  total: number;
  mensaje: { codigo: string; texto: string } | null;
}

const soles = (n: number) => `S/ ${n.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const ETIQUETA_ESTADO: Record<EstadoVenta, string> = {
  SIN_CLIENTE: 'Sin cliente',
  CON_CLIENTE: 'Con cliente',
  COMPROBANTE_EMITIDO: 'Comprobante emitido',
};

export default function VentasMoto({ usuario }: { usuario?: Usuario }) {
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  // CU-VEN-08: venta en edición (null = registro nuevo). Solo el Gerente puede editar.
  const [editando, setEditando] = useState<FilaVentaMoto | null>(null);
  const puedeEditar = usuario?.rol === 'GERENTE';
  const [form, setForm] = useState<Formulario>(VACIO);
  const [error, setError] = useState<ErrorApi | null>(null);
  const [exito, setExito] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const [ventas, setVentas] = useState<FilaVentaMoto[]>([]);
  // ILA-0013: INP-36 N.° de venta, INP-37 motor, INP-38 chasis e INP-01 cliente
  const [filtros, setFiltros] = useState(FILTROS_VACIOS);
  const [mensajeVacio, setMensajeVacio] = useState<string | null>(null);
  const [errorListado, setErrorListado] = useState<string | null>(null);
  // ILA-0013 BTN-27 Ver detalle · ILA-0015 BTN-26 Eliminar · ILA-0016 pestaña de comprobantes
  const [verDetalle, setVerDetalle] = useState<FilaVentaMoto | null>(null);
  const [aEliminar, setAEliminar] = useState<{ id: number; advertencia: string } | null>(null);
  const [vista, setVista] = useState<'ventas' | 'comprobante'>('ventas');
  // ILA-0017: filtro de ventas pendientes de asociación y venta seleccionada (BTN-23)
  const [soloSinCliente, setSoloSinCliente] = useState(false);
  const [asociando, setAsociando] = useState<FilaVentaMoto | null>(null);

  const cargarVentas = useCallback(
    async (f: typeof FILTROS_VACIOS = FILTROS_VACIOS) => {
      try {
        const params: Record<string, string> = {};
        for (const [clave, valor] of Object.entries(f)) if (valor.trim()) params[clave] = valor.trim();
        if (soloSinCliente) params.sinCliente = '1';
        const r = await api.get<ListadoVentas>('/ventas-moto/consulta', { params });
        setVentas(r.data.ventas);
        setMensajeVacio(r.data.mensaje ? `${r.data.mensaje.codigo}: ${r.data.mensaje.texto}` : null);
        setErrorListado(null);
      } catch (err) {
        setErrorListado(leerErrorApi(err).mensaje);
      }
    },
    [soloSinCliente],
  );

  useEffect(() => {
    void cargarVentas(filtros);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cargarVentas]);

  // BTN-16 Limpiar filtro
  const limpiarFiltros = () => {
    setFiltros(FILTROS_VACIOS);
    void cargarVentas(FILTROS_VACIOS);
  };

  // BTN-26 Eliminar: pasos 6 a 8 (MSG-51 o LBL-04)
  const pedirEliminacion = async (v: FilaVentaMoto) => {
    setExito(null);
    setErrorListado(null);
    try {
      const r = await api.get<{ advertencia: string }>(`/ventas-moto/${v.id}/eliminacion`);
      setAEliminar({ id: v.id, advertencia: r.data.advertencia });
    } catch (err) {
      setErrorListado(leerErrorApi(err).mensaje); // MSG-51
    }
  };

  const terminarEliminacion = (mensaje: string) => {
    setAEliminar(null);
    setExito(`MSG-53: ${mensaje}`);
    void cargarVentas(filtros);
  };

  const terminarAsociacion = (mensaje?: string) => {
    setAsociando(null);
    if (mensaje) {
      setExito(mensaje); // MSG-58
      void cargarVentas(filtros); // paso 9: refresca TBL-18
    }
  };

  // BTN-02 Cancelar: descarta los datos sin registrar nada.
  const cancelar = () => {
    setForm(VACIO);
    setError(null);
    setEditando(null);
    setMostrarFormulario(false);
  };

  // CU-VEN-08 BTN-25 Editar: precarga INP-30 a INP-35 y el precio.
  const abrirEdicion = (v: FilaVentaMoto) => {
    setAsociando(null);
    setExito(null);
    setError(null);
    setEditando(v);
    setForm({
      marca: v.marca,
      modelo: v.modelo,
      anio: String(v.anio),
      color: v.color,
      numeroMotor: v.numeroMotor,
      numeroChasis: v.numeroChasis,
      precio: v.precio == null ? '' : v.precio.toFixed(2),
      tipoVehiculo: v.tipoVehiculo,
    });
    setMostrarFormulario(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // BTN-01 Guardar (registro) / BTN-40 Guardar cambios (edición)
  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setExito(null);
    setGuardando(true);
    const datos = { ...form, anio: form.anio === '' ? '' : Number(form.anio) };
    try {
      const r = editando
        ? await api.put<{ mensaje: string; nroVenta: string }>(`/ventas-moto/${editando.id}`, {
            ...datos,
            version: editando.version,
          })
        : await api.post<{ mensaje: string; nroVenta: string }>('/ventas-moto', datos);
      setExito(`${r.data.mensaje} (${r.data.nroVenta}).`); // MSG-48 / MSG-52
      setEditando(null);
      setForm(VACIO);
      setMostrarFormulario(false);
      await cargarVentas(filtros); // paso 9: actualiza TBL-12
    } catch (err) {
      setError(leerErrorApi(err)); // MSG-45 / MSG-46 / MSG-47: el usuario corrige y reintenta
    } finally {
      setGuardando(false);
    }
  };

  return (
    <section>
      <div className="encabezado">
        <h2>Venta de motos</h2>
        {!mostrarFormulario && (
          <button
            onClick={() => {
              setExito(null);
              setMostrarFormulario(true);
            }}
          >
            Registrar venta
          </button>
        )}
      </div>

      <div className="pestanas-internas">
        <button className={vista === 'ventas' ? '' : 'secundario'} onClick={() => setVista('ventas')}>
          Ventas
        </button>
        <button className={vista === 'comprobante' ? '' : 'secundario'} onClick={() => setVista('comprobante')}>
          Generar comprobante
        </button>
      </div>

      {exito && <p className="mensaje exito">{exito}</p>}

      {vista === 'comprobante' && (
        <ComprobanteVentaMoto
          alGenerar={() => {
            setExito(null);
            void cargarVentas(filtros);
          }}
        />
      )}

      {vista === 'ventas' && mostrarFormulario && (
        <form className="tarjeta" onSubmit={guardar} noValidate>
          <h3>{editando ? `Editar venta ${editando.nroVenta}` : 'Datos de la moto vendida'}</h3>
          <div className="rejilla">
            <label className={error?.campo === 'tipoVehiculo' ? 'invalido' : ''}>
              Tipo de vehículo
              <select
                value={form.tipoVehiculo}
                onChange={(e) => setForm({ ...form, tipoVehiculo: e.target.value })}
                aria-invalid={error?.campo === 'tipoVehiculo'}
              >
                <option value="MOTO">Moto</option>
                <option value="MOTOCARGUERO">Motocarguero</option>
              </select>
            </label>
            {CAMPOS.map(({ campo, id, etiqueta, tipo, ayuda }) => (
              <label key={campo} className={error?.campo === campo ? 'invalido' : ''}>
                {etiqueta} <span className="sutil">({id})</span>
                <input
                  type={tipo ?? 'text'}
                  placeholder={ayuda}
                  inputMode={campo === 'precio' ? 'decimal' : undefined}
                  value={form[campo]}
                  onChange={(e) => setForm({ ...form, [campo]: e.target.value })}
                  aria-invalid={error?.campo === campo}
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
            <button type="button" className="secundario" onClick={cancelar} disabled={guardando}>
              Cancelar
            </button>
            <button type="submit" disabled={guardando}>
              {guardando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Guardar'}
            </button>
          </div>
        </form>
      )}

      {vista === 'ventas' && asociando && <AsociarCliente key={asociando.id} venta={asociando} alTerminar={terminarAsociacion} />}

      {vista === 'ventas' && (
      <div className="tarjeta">
        <div className="encabezado">
          <h3>
            {soloSinCliente ? 'Ventas pendientes de asociar cliente' : 'Ventas registradas'}{' '}
            <span className="sutil">({ventas.length} registros)</span>
          </h3>
          <form
            className="busqueda"
            onSubmit={(e) => {
              e.preventDefault();
              void cargarVentas(filtros);
            }}
          >
            <input aria-label="N.° de venta" placeholder="N.° de venta" value={filtros.nroVenta} onChange={(e) => setFiltros({ ...filtros, nroVenta: e.target.value })} />
            <input aria-label="N.° de motor" placeholder="N.° de motor" value={filtros.numeroMotor} onChange={(e) => setFiltros({ ...filtros, numeroMotor: e.target.value })} />
            <input aria-label="N.° de chasis" placeholder="N.° de chasis" value={filtros.numeroChasis} onChange={(e) => setFiltros({ ...filtros, numeroChasis: e.target.value })} />
            <input aria-label="Nombre del cliente" placeholder="Cliente" value={filtros.cliente} onChange={(e) => setFiltros({ ...filtros, cliente: e.target.value })} />
            <button type="submit" className="secundario">
              Buscar
            </button>
            <button type="button" className="secundario" onClick={limpiarFiltros}>
              Limpiar filtro
            </button>
            <label className="casilla">
              <input type="checkbox" checked={soloSinCliente} onChange={(e) => setSoloSinCliente(e.target.checked)} />
              Solo sin cliente
            </label>
          </form>
        </div>
        {errorListado && <p className="mensaje error">{errorListado}</p>}
        <div className="tabla-scroll">
          <table>
            <thead>
              <tr>
                <th>N.° venta</th>
                <th>Fecha</th>
                <th>Marca / Modelo</th>
                <th>Año</th>
                <th>Color</th>
                <th>N.° motor</th>
                <th>N.° chasis</th>
                <th>Precio</th>
                <th>Cliente</th>
                <th>Estado</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {ventas.length === 0 ? (
                <tr>
                  <td colSpan={11} className="sutil">
                    {soloSinCliente
                      ? 'MSG-56: No existen ventas pendientes de asociación de cliente en el sistema.'
                      : (mensajeVacio ?? 'Cargando…')}
                  </td>
                </tr>
              ) : (
                ventas.map((v) => (
                  <tr key={v.id}>
                    <td>{v.nroVenta}</td>
                    <td>{new Date(v.fecha).toLocaleString('es-PE')}</td>
                    <td>
                      {v.marca} {v.modelo}
                      {v.tipoVehiculo === 'MOTOCARGUERO' && <span className="sutil"> (Motocarguero)</span>}
                    </td>
                    <td>{v.anio}</td>
                    <td>{v.color}</td>
                    <td>{v.numeroMotor}</td>
                    <td>{v.numeroChasis}</td>
                    <td title={v.precio == null ? 'Venta registrada antes de capturar el precio: no se puede facturar' : ''}>
                      {v.precio == null ? <span className="sutil">Sin precio</span> : soles(v.precio)}
                    </td>
                    <td>{v.cliente ?? '—'}</td>
                    <td>
                      <span className={`estado ${v.estado}`}>{ETIQUETA_ESTADO[v.estado]}</span>
                    </td>
                    <td>
                      {/* ILA-0013 BTN-27 Ver detalle */}
                      <button className="secundario" onClick={() => setVerDetalle(v)}>
                        Ver detalle
                      </button>
                      {/* ILA-0015 BTN-26 Eliminar: solo Gerente; el servidor verifica el comprobante (MSG-51) */}
                      {puedeEditar && (
                        <button
                          className="secundario"
                          disabled={mostrarFormulario || asociando !== null}
                          onClick={() => void pedirEliminacion(v)}
                        >
                          Eliminar
                        </button>
                      )}
                      {/* CU-VEN-08 BTN-25 Editar: solo Gerente y sin comprobante (RN-VEN-12) */}
                      {puedeEditar && v.estado !== 'COMPROBANTE_EMITIDO' && (
                        <button
                          className="secundario"
                          disabled={mostrarFormulario || asociando !== null}
                          onClick={() => abrirEdicion(v)}
                        >
                          Editar
                        </button>
                      )}
                      {/* BTN-23 Asociar cliente */}
                      {v.estado === 'SIN_CLIENTE' && (
                        <button
                          className="secundario"
                          disabled={asociando !== null}
                          onClick={() => {
                            setExito(null);
                            setAsociando(v);
                          }}
                        >
                          Asociar cliente
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
      )}

      {verDetalle && <ModalDetalleVenta venta={verDetalle} cerrar={() => setVerDetalle(null)} />}
      {aEliminar && (
        <ModalEliminarVenta
          ventaId={aEliminar.id}
          advertencia={aEliminar.advertencia}
          alEliminar={terminarEliminacion}
          cancelar={() => {
            setAEliminar(null);
            void cargarVentas(filtros);
          }}
        />
      )}
    </section>
  );
}
