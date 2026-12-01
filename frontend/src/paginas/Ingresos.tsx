import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api, leerErrorApi } from '../api/cliente';
import { DesgloseMecanicos } from '../componentes/DesgloseMecanicos';
import { TotalesIngresos } from '../componentes/TotalesIngresos';
import type { AreaNegocio, Ingreso, Mecanico } from '../tipos';

// MOD-09 Ingresos (ILA-0056, ILA-0057, ILA-0059): INT-056, INT-057 e INT-059 en una pantalla.

const hoy = () => new Intl.DateTimeFormat('en-CA').format(new Date());
const vacio = () => ({ areaId: '', empleadoId: '', monto: '', concepto: '', fecha: hoy() });
const dia = (fecha: string) => fecha.split('-').reverse().join('/');

export default function Ingresos() {
  const consultas = useQueryClient();
  const [form, setForm] = useState(vacio);
  const [busqueda, setBusqueda] = useState('');
  const [filtro, setFiltro] = useState('');
  const [exito, setExito] = useState<string | null>(null);
  const [aEliminar, setAEliminar] = useState<Ingreso | null>(null);
  const [motivo, setMotivo] = useState('');

  const areas = useQuery({
    queryKey: ['ingresos', 'areas'],
    queryFn: async () => (await api.get<AreaNegocio[]>('/ingresos/areas')).data,
  });
  const esTaller = (areas.data ?? []).some((a) => String(a.id) === form.areaId && a.nombre === 'Servicio de Taller');
  const mecanicos = useQuery({
    queryKey: ['ingresos', 'mecanicos'],
    queryFn: async () => (await api.get<Mecanico[]>('/ingresos/mecanicos')).data,
    enabled: esTaller,
  });
  const lista = useQuery({
    queryKey: ['ingresos', 'lista', filtro],
    queryFn: async () => (await api.get<Ingreso[]>('/ingresos', { params: filtro ? { q: filtro } : {} })).data,
  });
  const refrescar = () => consultas.invalidateQueries({ queryKey: ['ingresos'] });

  const registrar = useMutation({
    mutationFn: async (datos: typeof form) => (await api.post<{ mensaje: string }>('/ingresos', datos)).data,
    onSuccess: (r) => {
      setExito(r.mensaje); // MSG-133
      setForm(vacio());
      return refrescar();
    },
  });
  const eliminar = useMutation({
    mutationFn: async (id: number) => (await api.delete<{ mensaje: string }>(`/ingresos/${id}`, { data: { motivo } })).data,
    onSuccess: (r) => {
      setExito(r.mensaje); // MSG-134
      setAEliminar(null);
      return refrescar();
    },
  });

  const limpiarAvisos = () => {
    setExito(null);
    registrar.reset();
    eliminar.reset();
  };

  const errorRegistro = registrar.error ? leerErrorApi(registrar.error) : null;
  const errorLectura = lista.error ?? areas.error ?? mecanicos.error;
  const ingresos = lista.data ?? [];
  const clase = (campo: string) => (errorRegistro?.campo === campo ? 'invalido' : '');
  const control = (campo: keyof typeof form) => ({
    value: form[campo],
    onChange: (e: { target: { value: string } }) => setForm({ ...form, [campo]: e.target.value }),
    'aria-invalid': errorRegistro?.campo === campo,
  });

  return (
    <section>
      <div className="encabezado">
        <h2>Ingresos</h2>
      </div>

      {exito && <p className="mensaje exito">{exito}</p>}
      {errorLectura && <p className="mensaje error">{leerErrorApi(errorLectura).mensaje}</p>}

      <form
        className="tarjeta"
        noValidate
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          setExito(null);
          registrar.mutate(form);
        }}
      >
        <h3>Registrar ingreso</h3>
        <div className="rejilla">
          <label className={clase('areaId')}>
            Área de Negocio
            <select
                {...control('areaId')}
                // El mecánico elegido no se arrastra a otra área.
                onChange={(e) => setForm({ ...form, areaId: e.target.value, empleadoId: '' })}
              >
              <option value="">Seleccione un área…</option>
              {(areas.data ?? []).map((a) => (
                <option key={a.id} value={a.id} disabled={!a.habilitada}>
                  {a.habilitada ? a.nombre : `${a.nombre} (aún no disponible)`}
                </option>
              ))}
            </select>
          </label>
          <label className={clase('empleadoId')}>
            Mecánico responsable
            <select {...control('empleadoId')} disabled={!esTaller}>
              <option value="">{esTaller ? 'Seleccione un mecánico…' : 'Solo para Servicio de Taller'}</option>
              {(mecanicos.data ?? []).map((m) => (
                <option key={m.id} value={m.id}>
                  {m.nombre}
                </option>
              ))}
            </select>
          </label>
          <label className={clase('monto')}>
            Monto (S/)
            <input inputMode="decimal" {...control('monto')} />
          </label>
          <label className={clase('concepto')}>
            Concepto
            <input maxLength={200} {...control('concepto')} />
          </label>
          <label className={clase('fecha')}>
            Fecha de Registro
            <input type="date" max={hoy()} {...control('fecha')} />
          </label>
        </div>
        {esTaller && mecanicos.data?.length === 0 && (
          <p className="mensaje error">No existen mecánicos activos disponibles para asociar al ingreso.</p>
        )}
        {errorRegistro && <p className="mensaje error">{errorRegistro.mensaje}</p>}
        <div className="acciones">
          <button
            type="button"
            className="secundario"
            disabled={registrar.isPending}
            onClick={() => {
              limpiarAvisos();
              setForm(vacio());
            }}
          >
            Cancelar
          </button>
          <button type="submit" disabled={registrar.isPending}>
            {registrar.isPending ? 'Guardando…' : 'Registrar Ingreso'}
          </button>
        </div>
      </form>

      <div className="tarjeta">
        <div className="encabezado">
          <h3>Ingresos registrados</h3>
          <form
            className="busqueda"
            onSubmit={(e) => {
              e.preventDefault();
              limpiarAvisos();
              setFiltro(busqueda.trim());
              void refrescar();
            }}
          >
            <input
              aria-label="Buscar ingreso por código, fecha o área"
              placeholder="Código, fecha o área"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
            <button type="submit">Buscar</button>
          </form>
        </div>
        <div className="tabla-scroll">
          <table>
            <thead>
              <tr>
                <th>Código</th>
                <th>Fecha</th>
                <th>Área</th>
                <th>Monto</th>
                <th>Concepto</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {ingresos.length === 0 ? (
                <tr>
                  <td colSpan={6} className="sutil">
                    {lista.isPending ? 'Cargando…' : lista.isError ? 'No se pudo cargar el listado.' : 'No hay ingresos para mostrar.'}
                  </td>
                </tr>
              ) : (
                ingresos.map((i) => (
                  <tr key={i.id}>
                    <td>{i.codigo}</td>
                    <td>{dia(i.fecha)}</td>
                    <td>{i.area}</td>
                    <td>S/ {i.monto.toFixed(2)}</td>
                    <td>{i.concepto}</td>
                    <td>
                      <button
                        className="secundario"
                        onClick={() => {
                          limpiarAvisos();
                          setMotivo('');
                          setAEliminar(i);
                        }}
                      >
                        Eliminar Ingreso
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <TotalesIngresos areas={areas.data ?? []} />

      <DesgloseMecanicos />

      {aEliminar && (
        <div className="fondo-modal">
          <form
            className="modal"
            role="dialog"
            aria-label="Confirmar eliminación"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              eliminar.mutate(aEliminar.id);
            }}
          >
            <h3>Eliminar ingreso</h3>
            <p>
              {aEliminar.codigo} — {aEliminar.concepto} (S/ {aEliminar.monto.toFixed(2)})
            </p>
            <p>¿Está seguro de que desea eliminar el ingreso seleccionado? Esta acción es permanente e irreversible.</p>
            <label className={eliminar.error && leerErrorApi(eliminar.error).campo === 'motivo' ? 'invalido' : ''}>
              Motivo de Eliminación
              <input maxLength={300} value={motivo} onChange={(e) => setMotivo(e.target.value)} />
            </label>
            {eliminar.error && <p className="mensaje error">{leerErrorApi(eliminar.error).mensaje}</p>}
            <div className="acciones">
              <button
                type="button"
                className="secundario"
                disabled={eliminar.isPending}
                onClick={() => {
                  limpiarAvisos();
                  setAEliminar(null);
                  void refrescar();
                }}
              >
                Cancelar
              </button>
              <button type="submit" disabled={eliminar.isPending}>
                {eliminar.isPending ? 'Eliminando…' : 'Confirmar Eliminación'}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
