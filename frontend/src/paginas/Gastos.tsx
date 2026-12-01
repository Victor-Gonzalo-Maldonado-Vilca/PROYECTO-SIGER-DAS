import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api, leerErrorApi } from '../api/cliente';
import { CamposGasto, type FormularioGasto } from '../componentes/CamposGasto';
import { UtilidadPeriodo } from '../componentes/UtilidadPeriodo';
import type { AreaNegocio, CategoriaGasto, Gasto } from '../tipos';

// MOD-09 Gastos operativos (ILA-0039 a ILA-0042): INT-039 a INT-042 en una pantalla.

const VACIO: FormularioGasto = { concepto: '', monto: '', fecha: '', categoriaId: '', areaId: '' };
const SIN_FILTRO = { categoriaId: '', desde: '', hasta: '' };

const soles = (n: number) => `S/ ${n.toFixed(2)}`;
const dia = (fecha: string) => fecha.split('-').reverse().join('/');

interface Edicion {
  id: number;
  version: number;
  form: FormularioGasto;
}

export default function Gastos() {
  const consultas = useQueryClient();
  const [criterios, setCriterios] = useState(SIN_FILTRO);
  const [filtro, setFiltro] = useState(SIN_FILTRO);
  const [exito, setExito] = useState<string | null>(null);
  const [registro, setRegistro] = useState<FormularioGasto | null>(null);
  const [edicion, setEdicion] = useState<Edicion | null>(null);
  const [aEliminar, setAEliminar] = useState<Gasto | null>(null);

  const lista = useQuery({
    queryKey: ['gastos', 'lista', filtro],
    queryFn: async () => (await api.get<Gasto[]>('/gastos', { params: filtro })).data,
  });
  const categorias = useQuery({
    queryKey: ['gastos', 'categorias'],
    queryFn: async () => (await api.get<CategoriaGasto[]>('/gastos/categorias')).data,
  });
  const areas = useQuery({
    queryKey: ['ingresos', 'areas'],
    queryFn: async () => (await api.get<AreaNegocio[]>('/ingresos/areas')).data,
  });
  const refrescar = () => consultas.invalidateQueries({ queryKey: ['gastos'] });

  const registrar = useMutation({
    mutationFn: async (datos: FormularioGasto) => (await api.post<{ mensaje: string }>('/gastos', datos)).data,
    onSuccess: (r) => {
      setExito(r.mensaje); // LBL-01
      setRegistro(null);
      return refrescar();
    },
  });
  const actualizar = useMutation({
    mutationFn: async ({ id, version, form }: Edicion) =>
      (await api.put<{ mensaje: string }>(`/gastos/${id}`, { ...form, version })).data,
    onSuccess: (r) => {
      setExito(r.mensaje); // MSG-116
      setEdicion(null);
      return refrescar();
    },
    // MSG-115: el gasto ya no existe, se cierra MOD-18 y se recarga TBL-32.
    onError: (e) => {
      if (leerErrorApi(e).codigo !== 'MSG-115') return;
      setEdicion(null);
      return refrescar();
    },
  });
  // BTN-03: lectura fresca antes de abrir MOD-18.
  const abrirEdicion = useMutation({
    mutationFn: async (id: number) => (await api.get<Gasto>(`/gastos/${id}`)).data,
    onSuccess: (g) =>
      setEdicion({
        id: g.id,
        version: g.version,
        form: {
          concepto: g.concepto, monto: g.monto.toFixed(2), fecha: g.fecha, categoriaId: String(g.categoriaId),
          areaId: g.areaId ? String(g.areaId) : '',
        },
      }),
  });
  const eliminar = useMutation({
    mutationFn: async (id: number) => (await api.delete<{ mensaje: string }>(`/gastos/${id}`)).data,
    onSuccess: (r) => setExito(r.mensaje), // MSG-119
    onSettled: () => {
      setAEliminar(null);
      return refrescar();
    },
  });

  const limpiarAvisos = () => {
    setExito(null);
    registrar.reset();
    actualizar.reset();
    abrirEdicion.reset();
    eliminar.reset();
  };
  const abrir = (accion: () => void) => () => {
    limpiarAvisos();
    accion();
  };

  const buscar = (e: FormEvent) => {
    e.preventDefault();
    limpiarAvisos();
    setFiltro(criterios);
    void refrescar();
  };

  const errorRegistro = registrar.error ? leerErrorApi(registrar.error) : null;
  const errorEdicion = actualizar.error ? leerErrorApi(actualizar.error) : null;
  // MSG-115 y MSG-118 se muestran sobre el listado porque el modal ya se cerró.
  const errorPagina =
    lista.error ??
    categorias.error ??
    areas.error ??
    abrirEdicion.error ??
    eliminar.error ??
    (errorEdicion?.codigo === 'MSG-115' ? actualizar.error : null);
  const gastos = lista.data ?? [];

  return (
    <section>
      <div className="encabezado">
        <h2>Gastos operativos</h2>
        {!registro && <button onClick={abrir(() => setRegistro(VACIO))}>Nuevo Gasto</button>}
      </div>

      {exito && <p className="mensaje exito">{exito}</p>}
      {errorPagina && <p className="mensaje error">{leerErrorApi(errorPagina).mensaje}</p>}

      {registro && (
        <form
          className="tarjeta"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            setExito(null);
            registrar.mutate(registro);
          }}
        >
          <h3>Registrar gasto</h3>
          <CamposGasto
            form={registro}
            categorias={categorias.data ?? []}
            areas={areas.data ?? []}
            error={errorRegistro}
            cambiar={(campo, valor) => setRegistro({ ...registro, [campo]: valor })}
          />
          {errorRegistro && <p className="mensaje error">{errorRegistro.mensaje}</p>}
          <div className="acciones">
            <button
              type="button"
              className="secundario"
              disabled={registrar.isPending}
              onClick={abrir(() => setRegistro(null))}
            >
              Cancelar
            </button>
            <button type="submit" disabled={registrar.isPending}>
              {registrar.isPending ? 'Guardando…' : 'Guardar'}
            </button>
          </div>
        </form>
      )}

      <div className="tarjeta">
        <h3>Historial de gastos</h3>
        <form className="busqueda" onSubmit={buscar} noValidate>
          <select
            aria-label="Filtro por categoría"
            value={criterios.categoriaId}
            onChange={(e) => setCriterios({ ...criterios, categoriaId: e.target.value })}
          >
            <option value="">Todas las categorías</option>
            {(categorias.data ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </select>
          <input
            type="date"
            aria-label="Fecha inicial"
            value={criterios.desde}
            onChange={(e) => setCriterios({ ...criterios, desde: e.target.value })}
          />
          <input
            type="date"
            aria-label="Fecha final"
            value={criterios.hasta}
            onChange={(e) => setCriterios({ ...criterios, hasta: e.target.value })}
          />
          <button type="submit">Buscar</button>
          <button
            type="button"
            className="secundario"
            onClick={abrir(() => {
              setCriterios(SIN_FILTRO);
              setFiltro(SIN_FILTRO);
            })}
          >
            Limpiar filtros
          </button>
        </form>
        <div className="tabla-scroll">
          <table>
            <thead>
              <tr>
                <th>Concepto</th>
                <th>Monto</th>
                <th>Fecha</th>
                <th>Categoría</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {gastos.length === 0 ? (
                <tr>
                  <td colSpan={5} className="sutil">
                    {lista.isPending
                      ? 'Cargando…'
                      : lista.isError
                        ? 'No se pudo cargar el listado.'
                        : 'No se encontraron gastos registrados para los criterios seleccionados.'}
                  </td>
                </tr>
              ) : (
                gastos.map((g) => (
                  <tr key={g.id}>
                    <td>{g.concepto}</td>
                    <td>{soles(g.monto)}</td>
                    <td>{dia(g.fecha)}</td>
                    <td>{g.categoria}</td>
                    <td>
                      <button className="secundario" onClick={abrir(() => abrirEdicion.mutate(g.id))}>
                        Editar
                      </button>
                      <button className="secundario" onClick={abrir(() => setAEliminar(g))}>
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

      <UtilidadPeriodo />

      {edicion && (
        <div className="fondo-modal">
          <form
            className="modal amplio"
            role="dialog"
            aria-label="Edición del gasto"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              actualizar.mutate(edicion);
            }}
          >
            <h3>Editar gasto</h3>
            <CamposGasto
              form={edicion.form}
              categorias={categorias.data ?? []}
              areas={areas.data ?? []}
              error={errorEdicion}
              cambiar={(campo, valor) => setEdicion({ ...edicion, form: { ...edicion.form, [campo]: valor } })}
            />
            {errorEdicion && <p className="mensaje error">{errorEdicion.mensaje}</p>}
            <div className="acciones">
              <button
                type="button"
                className="secundario"
                disabled={actualizar.isPending}
                onClick={abrir(() => setEdicion(null))}
              >
                Cancelar
              </button>
              <button type="submit" disabled={actualizar.isPending}>
                {actualizar.isPending ? 'Guardando…' : 'Guardar'}
              </button>
            </div>
          </form>
        </div>
      )}

      {aEliminar && (
        <div className="fondo-modal">
          <div className="modal" role="dialog" aria-label="Confirmar eliminación">
            <h3>Eliminar gasto</h3>
            <p>
              {aEliminar.concepto} — {soles(aEliminar.monto)} ({dia(aEliminar.fecha)})
            </p>
            <p>¿Está seguro de eliminar este gasto operativo? Esta acción no se puede deshacer.</p>
            <div className="acciones">
              <button className="secundario" disabled={eliminar.isPending} onClick={abrir(() => setAEliminar(null))}>
                Cancelar
              </button>
              <button disabled={eliminar.isPending} onClick={() => eliminar.mutate(aEliminar.id)}>
                {eliminar.isPending ? 'Eliminando…' : 'Confirmar Eliminación'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
