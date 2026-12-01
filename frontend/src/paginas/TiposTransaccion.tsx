import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api, leerErrorApi } from '../api/cliente';
import { CamposTipoTransaccion, type FormularioTipo } from '../componentes/CamposTipoTransaccion';
import { DetalleTipo, EliminarTipo, nombreEstado } from '../componentes/ModalesTipoTransaccion';
import type { TipoTransaccionNegocio } from '../tipos';

// MOD-09 Tipos de transacción (ILA-0008 a ILA-0011): INT-008 a INT-011 en una pantalla.

const VACIO: FormularioTipo = { nombre: '', descripcion: '', estado: '' };
const SIN_FILTRO = { nombre: '', estado: '' };
const RUTA = '/tipos-transaccion';

const obtener = async (id: number) => (await api.get<TipoTransaccionNegocio>(`${RUTA}/${id}`)).data;
const resumida = (texto: string | null) => (!texto ? '—' : texto.length > 60 ? `${texto.slice(0, 60)}…` : texto);

// Sin id es un alta; con id, una edición con la versión leída.
interface Formulario {
  id?: number;
  version?: number;
  form: FormularioTipo;
}

export default function TiposTransaccion() {
  const consultas = useQueryClient();
  const [busqueda, setBusqueda] = useState(SIN_FILTRO);
  const [filtro, setFiltro] = useState(SIN_FILTRO);
  const [exito, setExito] = useState<string | null>(null);
  const [formulario, setFormulario] = useState<Formulario | null>(null);
  const [detalle, setDetalle] = useState<TipoTransaccionNegocio | null>(null);
  const [aEliminar, setAEliminar] = useState<TipoTransaccionNegocio | null>(null);

  const lista = useQuery({
    queryKey: ['tipos-transaccion', filtro],
    queryFn: async () => (await api.get<TipoTransaccionNegocio[]>(RUTA, { params: filtro })).data,
  });
  const refrescar = () => consultas.invalidateQueries({ queryKey: ['tipos-transaccion'] });
  const terminar = (mensaje: string) => {
    setExito(mensaje);
    setFormulario(null);
    setAEliminar(null);
    return refrescar();
  };

  const guardar = useMutation({
    mutationFn: async ({ id, version, form }: Formulario) =>
      id
        ? (await api.put<{ mensaje: string }>(`${RUTA}/${id}`, { ...form, version })).data
        : (await api.post<{ mensaje: string }>(RUTA, form)).data,
    onSuccess: (r) => terminar(r.mensaje), // MSG-20 o MSG-40
  });
  const verDetalle = useMutation({ mutationFn: obtener, onSuccess: setDetalle });
  const abrirEdicion = useMutation({
    mutationFn: obtener,
    onSuccess: (t) =>
      setFormulario({
        id: t.id,
        version: t.version,
        form: { nombre: t.nombre, descripcion: t.descripcion ?? '', estado: t.estado },
      }),
  });
  // BTN-17: con dependencias responde MSG-44 y no abre el modal.
  const verificar = useMutation({
    mutationFn: async (id: number) => (await api.get<TipoTransaccionNegocio>(`${RUTA}/${id}/eliminacion`)).data,
    onSuccess: setAEliminar,
  });
  const eliminar = useMutation({
    mutationFn: async ({ id, ...datos }: { id: number; motivo: string; observaciones: string }) =>
      (await api.delete<{ mensaje: string }>(`${RUTA}/${id}`, { data: datos })).data,
    onSuccess: (r) => terminar(r.mensaje), // MSG-43
  });

  const limpiarAvisos = () => {
    setExito(null);
    guardar.reset();
    verDetalle.reset();
    abrirEdicion.reset();
    verificar.reset();
    eliminar.reset();
  };

  const abrir = (accion: () => void) => () => {
    limpiarAvisos();
    accion();
  };

  const buscar = (e: FormEvent) => {
    e.preventDefault();
    limpiarAvisos();
    setFiltro({ ...busqueda, nombre: busqueda.nombre.trim() });
    void refrescar();
  };

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    setExito(null);
    if (formulario) guardar.mutate(formulario);
  };

  const errorLectura = lista.error ?? verDetalle.error ?? abrirEdicion.error ?? verificar.error;
  const errorGuardado = guardar.error ? leerErrorApi(guardar.error) : null;
  const tipos = lista.data ?? [];
  const filtrado = Boolean(filtro.nombre || filtro.estado);

  return (
    <section>
      <div className="encabezado">
        <h2>Tipos de transacción</h2>
        {!formulario && <button onClick={abrir(() => setFormulario({ form: VACIO }))}>Nuevo Tipo de Transacción</button>}
      </div>

      {exito && <p className="mensaje exito">{exito}</p>}
      {errorLectura && <p className="mensaje error">{leerErrorApi(errorLectura).mensaje}</p>}

      {formulario && (
        <form className="tarjeta" onSubmit={enviar} noValidate>
          <h3>{formulario.id ? 'Editar tipo de transacción' : 'Registrar tipo de transacción'}</h3>
          <CamposTipoTransaccion
            form={formulario.form}
            error={errorGuardado}
            cambiar={(campo, valor) => setFormulario({ ...formulario, form: { ...formulario.form, [campo]: valor } })}
          />
          {errorGuardado && <p className="mensaje error">{errorGuardado.mensaje}</p>}
          <div className="acciones">
            <button
              type="button"
              className="secundario"
              disabled={guardar.isPending}
              onClick={abrir(() => setFormulario(null))}
            >
              Cancelar
            </button>
            <button type="submit" disabled={guardar.isPending}>
              {guardar.isPending ? 'Guardando…' : 'Guardar'}
            </button>
          </div>
        </form>
      )}

      <div className="tarjeta">
        <div className="encabezado">
          <h3>Listado de tipos</h3>
          <form className="busqueda" onSubmit={buscar}>
            <input
              aria-label="Búsqueda por nombre"
              placeholder="Nombre"
              value={busqueda.nombre}
              onChange={(e) => setBusqueda({ ...busqueda, nombre: e.target.value })}
            />
            <select
              aria-label="Filtro por estado"
              value={busqueda.estado}
              onChange={(e) => setBusqueda({ ...busqueda, estado: e.target.value })}
            >
              <option value="">Todos los estados</option>
              <option value="ACTIVO">Activo</option>
              <option value="INACTIVO">Inactivo</option>
            </select>
            <button type="submit">Buscar</button>
            <button
              type="button"
              className="secundario"
              onClick={abrir(() => {
                setBusqueda(SIN_FILTRO);
                setFiltro(SIN_FILTRO);
              })}
            >
              Limpiar Filtro
            </button>
          </form>
        </div>
        <p className="sutil">Total de registros: {tipos.length}</p>
        <div className="tabla-scroll">
          <table>
            <thead>
              <tr>
                <th>Código</th>
                <th>Nombre</th>
                <th>Descripción</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {tipos.length === 0 ? (
                <tr>
                  <td colSpan={5} className="sutil">
                    {lista.isPending
                      ? 'Cargando…'
                      : lista.isError
                        ? 'No se pudo cargar el listado.'
                        : filtrado
                          ? 'No se encontraron tipos de transacción que coincidan con el criterio de búsqueda ingresado. Verifique el dato e intente nuevamente.'
                          : 'No se encontraron tipos de transacción registrados en el sistema. Puede iniciar el registro de un nuevo tipo desde el módulo correspondiente.'}
                  </td>
                </tr>
              ) : (
                tipos.map((t) => (
                  <tr key={t.id}>
                    <td>{t.codigo}</td>
                    <td>{t.nombre}</td>
                    <td>{resumida(t.descripcion)}</td>
                    <td>{nombreEstado(t.estado)}</td>
                    <td>
                      <button className="secundario" onClick={abrir(() => verDetalle.mutate(t.id))}>
                        Ver Detalle
                      </button>
                      <button className="secundario" onClick={abrir(() => abrirEdicion.mutate(t.id))}>
                        Editar
                      </button>
                      <button className="secundario" onClick={abrir(() => verificar.mutate(t.id))}>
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

      {detalle && <DetalleTipo tipo={detalle} cerrar={() => setDetalle(null)} />}

      {aEliminar && (
        <EliminarTipo
          tipo={aEliminar}
          error={eliminar.error ? leerErrorApi(eliminar.error) : null}
          eliminando={eliminar.isPending}
          cancelar={abrir(() => setAEliminar(null))}
          confirmar={(datos) => eliminar.mutate({ id: aEliminar.id, ...datos })}
        />
      )}
    </section>
  );
}
