import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api, leerErrorApi, type ErrorApi } from '../api/cliente';
import { CamposProveedor, type FormularioProveedor } from '../componentes/CamposProveedor';
import type { Proveedor, Rubro } from '../tipos';

/**
 * MOD-06 Proveedores (ILA-0023 a ILA-0026): INT-023 a INT-026 en una pantalla.
 * TBL-24, búsqueda, registro, MOD-05 (detalle), MOD-06 (edición) y MOD-07 (confirmación).
 */

const VACIO: FormularioProveedor = {
  nombre: '',
  ruc: '',
  direccion: '',
  rubroId: '',
  contacto: '',
  telefono: '',
  correo: '',
  precioCosto: '',
  precioVenta: '',
};

const aFormulario = (p: Proveedor): FormularioProveedor => ({
  nombre: p.nombre,
  ruc: p.ruc,
  direccion: p.direccion,
  rubroId: String(p.rubroId),
  contacto: p.contacto,
  telefono: p.telefono ?? '',
  correo: p.correo ?? '',
  precioCosto: p.precioCosto?.toFixed(2) ?? '',
  precioVenta: p.precioVenta?.toFixed(2) ?? '',
});

const soles = (n: number | null) => (n === null ? '—' : `S/ ${n.toFixed(2)}`);
const conCodigo = (e: ErrorApi) => (e.codigo?.startsWith('MSG') ? `${e.codigo}: ${e.mensaje}` : e.mensaje);
const obtener = async (id: number) => (await api.get<Proveedor>(`/proveedores/${id}`)).data;

export default function Proveedores() {
  const consultas = useQueryClient();
  const [busqueda, setBusqueda] = useState('');
  const [filtro, setFiltro] = useState('');
  const [exito, setExito] = useState<string | null>(null);
  const [registro, setRegistro] = useState<FormularioProveedor | null>(null);
  const [edicion, setEdicion] = useState<{ id: number; version: number; form: FormularioProveedor } | null>(null);
  const [detalle, setDetalle] = useState<Proveedor | null>(null);
  const [aEliminar, setAEliminar] = useState<Pick<Proveedor, 'id' | 'nombre' | 'ruc'> | null>(null);

  const lista = useQuery({
    queryKey: ['proveedores', 'lista', filtro],
    queryFn: async () => (await api.get<Proveedor[]>('/proveedores', { params: filtro ? { q: filtro } : {} })).data,
  });
  const rubros = useQuery({
    queryKey: ['proveedores', 'rubros'],
    queryFn: async () => (await api.get<Rubro[]>('/proveedores/rubros')).data,
  });

  const refrescar = () => consultas.invalidateQueries({ queryKey: ['proveedores'] });

  const registrar = useMutation({
    mutationFn: async (datos: FormularioProveedor) => (await api.post<{ mensaje: string }>('/proveedores', datos)).data,
    onSuccess: (r) => {
      setExito(r.mensaje); // MSG-77
      setRegistro(null);
      return refrescar();
    },
  });

  const actualizar = useMutation({
    mutationFn: async ({ id, version, form }: NonNullable<typeof edicion>) =>
      (await api.put<{ mensaje: string }>(`/proveedores/${id}`, { ...form, version })).data,
    onSuccess: (r) => {
      setExito(r.mensaje); // MSG-82
      setEdicion(null);
      return refrescar();
    },
  });

  // BTN-36 y BTN-37: lectura fresca antes de abrir el modal.
  const verDetalle = useMutation({ mutationFn: obtener, onSuccess: setDetalle });
  const abrirEdicion = useMutation({
    mutationFn: obtener,
    onSuccess: (p) => setEdicion({ id: p.id, version: p.version, form: aFormulario(p) }),
  });
  // BTN-38: con dependencias responde MSG-83 y no abre MOD-07.
  const verificar = useMutation({
    mutationFn: async (id: number) =>
      (await api.get<Pick<Proveedor, 'id' | 'nombre' | 'ruc'>>(`/proveedores/${id}/eliminacion`)).data,
    onSuccess: setAEliminar,
  });
  const eliminar = useMutation({
    mutationFn: async (id: number) => (await api.delete<{ mensaje: string }>(`/proveedores/${id}`)).data,
    onSuccess: (r) => {
      setExito(r.mensaje); // MSG-84
      setAEliminar(null);
      return refrescar();
    },
  });

  const limpiarAvisos = () => {
    setExito(null);
    registrar.reset();
    actualizar.reset();
    verDetalle.reset();
    abrirEdicion.reset();
    verificar.reset();
    eliminar.reset();
  };

  const buscar = (e: FormEvent) => {
    e.preventDefault();
    limpiarAvisos();
    const criterio = busqueda.trim();
    if (criterio === filtro) void lista.refetch();
    else setFiltro(criterio);
  };

  const errorLectura = lista.error ?? rubros.error ?? verDetalle.error ?? abrirEdicion.error ?? verificar.error;
  const errorRegistro = registrar.error ? leerErrorApi(registrar.error) : null;
  const errorEdicion = actualizar.error ? leerErrorApi(actualizar.error) : null;
  const proveedores = lista.data ?? [];

  const guardarRegistro = (e: FormEvent) => {
    e.preventDefault();
    setExito(null);
    if (registro) registrar.mutate(registro);
  };

  const guardarEdicion = (e: FormEvent) => {
    e.preventDefault();
    if (edicion) actualizar.mutate(edicion);
  };

  return (
    <section>
      <div className="encabezado">
        <h2>Proveedores</h2>
        {!registro && (
          <button
            onClick={() => {
              limpiarAvisos();
              setRegistro(VACIO);
            }}
          >
            Nuevo Proveedor
          </button>
        )}
      </div>

      {exito && <p className="mensaje exito">{exito}</p>}
      {errorLectura && <p className="mensaje error">{conCodigo(leerErrorApi(errorLectura))}</p>}

      {registro && (
        <form className="tarjeta" onSubmit={guardarRegistro} noValidate>
          <h3>Registrar proveedor</h3>
          <CamposProveedor
            form={registro}
            rubros={rubros.data ?? []}
            error={errorRegistro}
            cambiar={(campo, valor) => setRegistro({ ...registro, [campo]: valor })}
          />
          {errorRegistro && <p className="mensaje error">{conCodigo(errorRegistro)}</p>}
          <div className="acciones">
            <button
              type="button"
              className="secundario"
              disabled={registrar.isPending}
              onClick={() => {
                limpiarAvisos();
                setRegistro(null);
              }}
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
        <div className="encabezado">
          <h3>Listado de proveedores</h3>
          <form className="busqueda" onSubmit={buscar}>
            <input
              aria-label="Búsqueda por nombre o RUC"
              placeholder="Nombre o RUC"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
            <button type="submit">Buscar</button>
            <button
              type="button"
              className="secundario"
              onClick={() => {
                limpiarAvisos();
                setBusqueda('');
                setFiltro('');
              }}
            >
              Limpiar Filtro
            </button>
          </form>
        </div>
        <div className="tabla-scroll">
          <table>
            <thead>
              <tr>
                <th>Código</th>
                <th>Nombre</th>
                <th>RUC</th>
                <th>Rubro</th>
                <th>Contacto</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {proveedores.length === 0 ? (
                <tr>
                  <td colSpan={6} className="sutil">
                    {lista.isPending
                      ? 'Cargando…'
                      : lista.isError
                        ? 'No se pudo cargar el listado.'
                        : filtro
                          ? 'MSG-79: No se encontraron proveedores que coincidan con el criterio de búsqueda ingresado. Verifique el dato e intente nuevamente.'
                          : 'MSG-78: No se encontraron proveedores registrados en el sistema. Puede iniciar el registro de un nuevo proveedor.'}
                  </td>
                </tr>
              ) : (
                proveedores.map((p) => (
                  <tr key={p.id}>
                    <td>{p.codigo}</td>
                    <td>{p.nombre}</td>
                    <td>{p.ruc}</td>
                    <td>{p.rubro}</td>
                    <td>{p.contacto}</td>
                    <td>
                      <button
                        className="secundario"
                        onClick={() => {
                          limpiarAvisos();
                          verDetalle.mutate(p.id);
                        }}
                      >
                        Ver Detalle
                      </button>
                      <button
                        className="secundario"
                        onClick={() => {
                          limpiarAvisos();
                          abrirEdicion.mutate(p.id);
                        }}
                      >
                        Editar
                      </button>
                      <button
                        className="secundario"
                        onClick={() => {
                          limpiarAvisos();
                          verificar.mutate(p.id);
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

      {detalle && (
        <div className="fondo-modal" onClick={() => setDetalle(null)}>
          <div className="modal" role="dialog" aria-label="Detalle del proveedor" onClick={(e) => e.stopPropagation()}>
            <h3>Detalle del proveedor</h3>
            <dl className="ficha">
              <dt>Código</dt>
              <dd>{detalle.codigo}</dd>
              <dt>Nombre</dt>
              <dd>{detalle.nombre}</dd>
              <dt>RUC</dt>
              <dd>{detalle.ruc}</dd>
              <dt>Dirección</dt>
              <dd>{detalle.direccion}</dd>
              <dt>Rubro</dt>
              <dd>{detalle.rubro}</dd>
              <dt>Nombre de Contacto</dt>
              <dd>{detalle.contacto}</dd>
              <dt>Teléfono</dt>
              <dd>{detalle.telefono ?? '—'}</dd>
              <dt>Correo Electrónico</dt>
              <dd>{detalle.correo ?? '—'}</dd>
              <dt>Precio de Costo</dt>
              <dd>{soles(detalle.precioCosto)}</dd>
              <dt>Precio de Venta</dt>
              <dd>{soles(detalle.precioVenta)}</dd>
            </dl>
            <div className="acciones">
              <button onClick={() => setDetalle(null)}>Cerrar</button>
            </div>
          </div>
        </div>
      )}

      {edicion && (
        <div className="fondo-modal">
          <form
            className="modal amplio"
            role="dialog"
            aria-label="Edición del proveedor"
            onSubmit={guardarEdicion}
            noValidate
          >
            <h3>Editar proveedor</h3>
            <CamposProveedor
              edicion
              form={edicion.form}
              rubros={rubros.data ?? []}
              error={errorEdicion}
              cambiar={(campo, valor) => setEdicion({ ...edicion, form: { ...edicion.form, [campo]: valor } })}
            />
            {errorEdicion && <p className="mensaje error">{conCodigo(errorEdicion)}</p>}
            <div className="acciones">
              <button
                type="button"
                className="secundario"
                disabled={actualizar.isPending}
                onClick={() => {
                  limpiarAvisos();
                  setEdicion(null);
                }}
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
            <h3>Eliminar proveedor</h3>
            {/* LBL-16 */}
            <p>
              ¿Está seguro de que desea eliminar al proveedor {aEliminar.nombre} con RUC {aEliminar.ruc}? Esta acción es
              permanente e irreversible y no podrá deshacerse una vez confirmada.
            </p>
            {eliminar.error && <p className="mensaje error">{conCodigo(leerErrorApi(eliminar.error))}</p>}
            <div className="acciones">
              <button
                className="secundario"
                disabled={eliminar.isPending}
                onClick={() => {
                  limpiarAvisos();
                  setAEliminar(null);
                }}
              >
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
