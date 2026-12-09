import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api, leerErrorApi } from '../api/cliente';
import { CamposProveedor, type FormularioProveedor } from '../componentes/CamposProveedor';
import { ConfirmarEliminacion, DetalleProveedor } from '../componentes/ModalesProveedor';
import { EyeIcon, PencilIcon, SearchIcon, Trash2Icon, TruckIcon } from 'lucide-react';
import { toast } from 'sonner';
import { Alerta } from '@/componentes/Alerta';
import { BotonNuevo } from '@/componentes/BotonNuevo';
import { DialogoFormulario } from '@/componentes/DialogoFormulario';
import { EncabezadoPagina } from '@/componentes/EncabezadoPagina';
import { MenuAcciones } from '@/componentes/MenuAcciones';
import { TablaDatos } from '@/componentes/TablaDatos';
import { Button } from '@/componentes/ui/button';
import { Input } from '@/componentes/ui/input';
import { TableCell, TableRow } from '@/componentes/ui/table';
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

// Campos de CamposProveedor: su error ya se muestra junto al campo y no se repite en el aviso.
const CAMPOS_PROVEEDOR: readonly string[] = ['nombre', 'ruc', 'direccion', 'rubroId', 'contacto', 'telefono', 'correo', 'precioCosto', 'precioVenta'];

export default function Proveedores() {
  const consultas = useQueryClient();
  const [busqueda, setBusqueda] = useState('');
  const [filtro, setFiltro] = useState('');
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
      toast.success(r.mensaje);
      setRegistro(null);
      return refrescar();
    },
  });

  const actualizar = useMutation({
    mutationFn: async ({ id, version, form }: NonNullable<typeof edicion>) =>
      (await api.put<{ mensaje: string }>(`/proveedores/${id}`, { ...form, version })).data,
    onSuccess: (r) => {
      toast.success(r.mensaje);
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
      toast.success(r.mensaje);
      setAEliminar(null);
      return refrescar();
    },
  });

  const limpiarAvisos = () => {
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

  return (
    <section className="flex flex-col gap-6">
      <EncabezadoPagina
        icono={TruckIcon}
        titulo="Proveedores"
        acciones={
          <BotonNuevo
            entidad="proveedor"
            onClick={() => {
              limpiarAvisos();
              setRegistro(VACIO);
            }}
          />
        }
      />

      {errorLectura && <Alerta tono="error">{leerErrorApi(errorLectura).mensaje}</Alerta>}

      <div className="flex flex-col gap-3">
        <h2 className="text-base font-semibold">Listado de proveedores</h2>
        <form className="flex flex-wrap items-center gap-2" onSubmit={buscar}>
          <Input
            type="search"
            className="w-full sm:max-w-64"
            aria-label="Búsqueda por nombre o RUC"
            placeholder="Nombre o RUC"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
          <Button type="submit">
            <SearchIcon data-icon="inline-start" />
            Buscar
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              limpiarAvisos();
              setBusqueda('');
              setFiltro('');
            }}
          >
            Limpiar Filtro
          </Button>
        </form>
        <TablaDatos
          columnas={['Código', 'Nombre', 'RUC', 'Rubro', 'Contacto', { contenido: <span className="sr-only">Acciones</span>, className: 'w-12' }]}
          filas={proveedores.length}
          cargando={lista.isPending}
          vacio={{
            titulo: lista.isError
              ? 'No se pudo cargar el listado.'
              : filtro
                ? 'No se encontraron proveedores que coincidan con el criterio de búsqueda ingresado. Verifique el dato e intente nuevamente.'
                : 'No se encontraron proveedores registrados en el sistema. Puede iniciar el registro de un nuevo proveedor.',
            icono: TruckIcon,
          }}
        >
          {proveedores.map((p) => (
            <TableRow key={p.id}>
              <TableCell>{p.codigo}</TableCell>
              <TableCell className="font-medium">{p.nombre}</TableCell>
              <TableCell className="tabular-nums">{p.ruc}</TableCell>
              <TableCell>{p.rubro}</TableCell>
              <TableCell>{p.contacto}</TableCell>
              <TableCell>
                <div className="flex justify-end">
                  <MenuAcciones
                    etiqueta={`Acciones de ${p.nombre}`}
                    acciones={[
                      {
                        etiqueta: 'Ver detalle',
                        icono: EyeIcon,
                        alSeleccionar: () => {
                          limpiarAvisos();
                          verDetalle.mutate(p.id);
                        },
                      },
                      {
                        etiqueta: 'Editar',
                        icono: PencilIcon,
                        alSeleccionar: () => {
                          limpiarAvisos();
                          abrirEdicion.mutate(p.id);
                        },
                      },
                      {
                        etiqueta: 'Eliminar',
                        icono: Trash2Icon,
                        destructiva: true,
                        alSeleccionar: () => {
                          limpiarAvisos();
                          verificar.mutate(p.id);
                        },
                      },
                    ]}
                  />
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TablaDatos>
      </div>

      {detalle && <DetalleProveedor proveedor={detalle} cerrar={() => setDetalle(null)} />}

      {registro && (
        <DialogoFormulario
          titulo="Registrar proveedor"
          icono={TruckIcon}
          ancho="amplio"
          enviando={registrar.isPending}
          error={errorRegistro && !CAMPOS_PROVEEDOR.includes(errorRegistro.campo ?? '') ? errorRegistro.mensaje : null}
          alEnviar={() => registrar.mutate(registro)}
          alCerrar={() => {
            limpiarAvisos();
            setRegistro(null);
          }}
        >
          <CamposProveedor
            form={registro}
            rubros={rubros.data ?? []}
            error={errorRegistro}
            cambiar={(campo, valor) => setRegistro({ ...registro, [campo]: valor })}
          />
        </DialogoFormulario>
      )}

      {edicion && (
        <DialogoFormulario
          titulo="Editar proveedor"
          icono={PencilIcon}
          ancho="amplio"
          enviando={actualizar.isPending}
          error={errorEdicion && !CAMPOS_PROVEEDOR.includes(errorEdicion.campo ?? '') ? errorEdicion.mensaje : null}
          alEnviar={() => actualizar.mutate(edicion)}
          alCerrar={() => {
            limpiarAvisos();
            setEdicion(null);
          }}
        >
          <CamposProveedor
            edicion
            form={edicion.form}
            rubros={rubros.data ?? []}
            error={errorEdicion}
            cambiar={(campo, valor) => setEdicion({ ...edicion, form: { ...edicion.form, [campo]: valor } })}
          />
        </DialogoFormulario>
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
