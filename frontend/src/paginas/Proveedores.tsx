import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Campo } from '@/componentes/Campo';
import { DataTable, type Columna } from '@/componentes/DataTable';
import { Mensaje } from '@/componentes/Mensaje';
import { Modal } from '@/componentes/Modal';
import { PageHeader } from '@/componentes/PageHeader';
import { Acciones, SUPERFICIE, TituloSeccion } from '@/componentes/Panel';
import { Button } from '@/componentes/ui/button';
import { Input } from '@/componentes/ui/input';
import { api, leerErrorApi } from '../api/cliente';
import { CamposProveedor, type FormularioProveedor } from '../componentes/CamposProveedor';
import { ConfirmarEliminacion, DetalleProveedor } from '../componentes/ModalesProveedor';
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

  const columnas: Columna<Proveedor>[] = [
    { id: 'codigo', header: 'Código', accessorFn: (p) => p.codigo },
    { id: 'nombre', header: 'Nombre', accessorFn: (p) => p.nombre, meta: { clase: 'min-w-48 whitespace-normal' } },
    { id: 'ruc', header: 'RUC', accessorFn: (p) => p.ruc },
    { id: 'rubro', header: 'Rubro', accessorFn: (p) => p.rubro },
    { id: 'contacto', header: 'Contacto', accessorFn: (p) => p.contacto },
    {
      id: 'acciones',
      header: 'Acciones',
      enableSorting: false,
      cell: ({ row: { original: p } }) => (
        <div className="flex gap-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              limpiarAvisos();
              verDetalle.mutate(p.id);
            }}
          >
            Ver Detalle
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              limpiarAvisos();
              abrirEdicion.mutate(p.id);
            }}
          >
            Editar
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-destructive-strong"
            onClick={() => {
              limpiarAvisos();
              verificar.mutate(p.id);
            }}
          >
            Eliminar
          </Button>
        </div>
      ),
    },
  ];

  return (
    <section className="flex flex-col gap-section">
      <PageHeader
        titulo="Proveedores"
        acciones={
          !registro && (
            <Button
              type="button"
              onClick={() => {
                limpiarAvisos();
                setRegistro(VACIO);
              }}
            >
              Nuevo Proveedor
            </Button>
          )
        }
      />

      {exito && <Mensaje tono="exito">{exito}</Mensaje>}
      {errorLectura && <Mensaje tono="error">{leerErrorApi(errorLectura).mensaje}</Mensaje>}

      {registro && (
        <form className={SUPERFICIE} onSubmit={guardarRegistro} noValidate>
          <TituloSeccion>Registrar proveedor</TituloSeccion>
          <CamposProveedor
            form={registro}
            rubros={rubros.data ?? []}
            error={errorRegistro}
            cambiar={(campo, valor) => setRegistro({ ...registro, [campo]: valor })}
          />
          {errorRegistro && <Mensaje tono="error">{errorRegistro.mensaje}</Mensaje>}
          <Acciones>
            <Button
              type="button"
              variant="outline"
              disabled={registrar.isPending}
              onClick={() => {
                limpiarAvisos();
                setRegistro(null);
              }}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={registrar.isPending}>
              {registrar.isPending ? 'Guardando…' : 'Guardar'}
            </Button>
          </Acciones>
        </form>
      )}

      <section className="flex flex-col gap-3">
        <TituloSeccion>Listado de proveedores</TituloSeccion>
        <form className="flex flex-wrap items-end gap-3" onSubmit={buscar}>
          <Campo etiqueta="Búsqueda por nombre o RUC" className="w-full sm:w-72">
            <Input placeholder="Nombre o RUC" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
          </Campo>
          <Button type="submit" variant="outline">
            Buscar
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              limpiarAvisos();
              setBusqueda('');
              setFiltro('');
            }}
          >
            Limpiar Filtro
          </Button>
        </form>
        <DataTable
          columnas={columnas}
          datos={proveedores}
          idDeFila={(p) => String(p.id)}
          cargando={lista.isPending}
          vacio={
            lista.isError
              ? 'No se pudo cargar el listado.'
              : filtro
                ? 'No se encontraron proveedores que coincidan con el criterio de búsqueda ingresado. Verifique el dato e intente nuevamente.'
                : 'No se encontraron proveedores registrados en el sistema. Puede iniciar el registro de un nuevo proveedor.'
          }
        />
      </section>

      {detalle && <DetalleProveedor proveedor={detalle} cerrar={() => setDetalle(null)} />}

      {edicion && (
        <Modal
          amplio
          titulo="Editar proveedor"
          ocupado={actualizar.isPending}
          alCerrar={() => {
            limpiarAvisos();
            setEdicion(null);
          }}
        >
          <form className="flex flex-col gap-4" onSubmit={guardarEdicion} noValidate>
            <CamposProveedor
              edicion
              form={edicion.form}
              rubros={rubros.data ?? []}
              error={errorEdicion}
              cambiar={(campo, valor) => setEdicion({ ...edicion, form: { ...edicion.form, [campo]: valor } })}
            />
            {errorEdicion && <Mensaje tono="error">{errorEdicion.mensaje}</Mensaje>}
            <Acciones>
              <Button
                type="button"
                variant="outline"
                disabled={actualizar.isPending}
                onClick={() => {
                  limpiarAvisos();
                  setEdicion(null);
                }}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={actualizar.isPending}>
                {actualizar.isPending ? 'Guardando…' : 'Guardar'}
              </Button>
            </Acciones>
          </form>
        </Modal>
      )}

      {aEliminar && (
        <ConfirmarEliminacion
          proveedor={aEliminar}
          error={eliminar.error ? leerErrorApi(eliminar.error).mensaje : null}
          eliminando={eliminar.isPending}
          cancelar={() => {
            limpiarAvisos();
            setAEliminar(null);
          }}
          confirmar={() => eliminar.mutate(aEliminar.id)}
        />
      )}
    </section>
  );
}
