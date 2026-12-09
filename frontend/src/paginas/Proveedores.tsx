import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api, leerErrorApi } from '../api/cliente';
import { CamposProveedor, type FormularioProveedor } from '../componentes/CamposProveedor';
import { ConfirmarEliminacion, DetalleProveedor } from '../componentes/ModalesProveedor';
import { PlusIcon, SearchIcon, TruckIcon } from 'lucide-react';
import { Alerta } from '@/componentes/Alerta';
import { Dialogo } from '@/componentes/Dialogo';
import { EncabezadoPagina } from '@/componentes/EncabezadoPagina';
import { TablaDatos } from '@/componentes/TablaDatos';
import { Button } from '@/componentes/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/componentes/ui/card';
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
    <section className="flex flex-col gap-6">
      <EncabezadoPagina
        icono={TruckIcon}
        titulo="Proveedores"
        acciones={
          !registro && (
            <Button
              onClick={() => {
                limpiarAvisos();
                setRegistro(VACIO);
              }}
            >
              <PlusIcon data-icon="inline-start" />
              Nuevo Proveedor
            </Button>
          )
        }
      />

      {exito && <Alerta tono="exito">{exito}</Alerta>}
      {errorLectura && <Alerta tono="error">{leerErrorApi(errorLectura).mensaje}</Alerta>}

      {registro && (
        <Card>
          <CardHeader>
            <CardTitle>Registrar proveedor</CardTitle>
          </CardHeader>
          <CardContent>
            <form className="flex flex-col gap-4" onSubmit={guardarRegistro} noValidate>
              <CamposProveedor
                form={registro}
                rubros={rubros.data ?? []}
                error={errorRegistro}
                cambiar={(campo, valor) => setRegistro({ ...registro, [campo]: valor })}
              />
              {errorRegistro && !CAMPOS_PROVEEDOR.includes(errorRegistro.campo ?? '') && <Alerta tono="error">{errorRegistro.mensaje}</Alerta>}
              <div className="flex flex-wrap justify-end gap-2">
                <Button
                  type="button"
                  variant="secondary"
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
              </div>
            </form>
          </CardContent>
        </Card>
      )}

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
          columnas={['Código', 'Nombre', 'RUC', 'Rubro', 'Contacto', { contenido: 'Acciones', className: 'text-right' }]}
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
                <div className="flex flex-wrap justify-end gap-1">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      limpiarAvisos();
                      verDetalle.mutate(p.id);
                    }}
                  >
                    Ver Detalle
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      limpiarAvisos();
                      abrirEdicion.mutate(p.id);
                    }}
                  >
                    Editar
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      limpiarAvisos();
                      verificar.mutate(p.id);
                    }}
                  >
                    Eliminar
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TablaDatos>
      </div>

      {detalle && <DetalleProveedor proveedor={detalle} cerrar={() => setDetalle(null)} />}

      {edicion && (
        <Dialogo
          titulo="Editar proveedor"
          ancho="amplio"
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
            {errorEdicion && !CAMPOS_PROVEEDOR.includes(errorEdicion.campo ?? '') && <Alerta tono="error">{errorEdicion.mensaje}</Alerta>}
            <div className="flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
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
            </div>
          </form>
        </Dialogo>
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
