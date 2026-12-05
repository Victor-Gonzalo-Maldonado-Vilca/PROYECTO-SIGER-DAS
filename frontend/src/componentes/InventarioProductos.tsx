import { ArrowDownToLine, ArrowUpFromLine, History, PackageSearch } from 'lucide-react';
import type { FormEvent } from 'react';
import { Codigo, DosLineas } from '@/componentes/celdas';
import { DataTable, type Columna } from '@/componentes/DataTable';
import { SEMAFORO } from '@/componentes/InventarioComun';
import { Mensaje } from '@/componentes/Mensaje';
import { RowActions } from '@/componentes/RowActions';
import { StatusBadge } from '@/componentes/StatusBadge';
import { Button } from '@/componentes/ui/button';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import type { Categoria, Producto } from '../tipos';
import { importe } from '@/lib/formato';

interface Props {
  productos: Producto[];
  categorias: Categoria[];
  busqueda: string;
  setBusqueda: (v: string) => void;
  filtroCategoria: string;
  setFiltroCategoria: (v: string) => void;
  buscar: (e: FormEvent) => void;
  limpiar: () => void;
  cargado: boolean;
  errorListado: string | null;
  esAdmin: boolean;
  puedeSacar: boolean;
  panelAbierto: boolean;
  verKardex: (p: Producto) => void;
  abrirEntrada: (id: number) => void;
  abrirSalida: (id: number) => void;
}

// TBL-47: existencias con INP-96, SEL-42 y semáforo LBL-33.
export function ListadoProductos({
  productos, categorias, busqueda, setBusqueda, filtroCategoria, setFiltroCategoria, buscar, limpiar, cargado,
  errorListado, esAdmin, puedeSacar, panelAbierto, verKardex, abrirEntrada, abrirSalida,
}: Props) {
  const columnas: Columna<Producto>[] = [
    { id: 'codigo', header: 'Código', accessorFn: (p) => p.codigo, cell: ({ row }) => <Codigo>{row.original.codigo}</Codigo> },
    {
      id: 'producto',
      header: 'Producto',
      accessorFn: (p) => p.nombre,
      meta: { clase: 'min-w-60' },
      cell: ({ row: { original: p } }) => (
        <DosLineas principal={p.nombre} secundario={p.tipoProducto === 'ACCESORIO' ? 'Accesorio' : 'Repuesto'} />
      ),
    },
    { id: 'categoria', header: 'Categoría', accessorFn: (p) => p.categoria },
    {
      id: 'stock',
      header: 'Stock',
      accessorFn: (p) => p.stockActual,
      sortingFn: 'basic',
      meta: { numerica: true },
      cell: ({ row: { original: p } }) => <span className="font-medium">{p.stockActual}</span>,
    },
    {
      id: 'minimo',
      header: 'Mínimo',
      accessorFn: (p) => p.stockMinimo ?? -1,
      sortingFn: 'basic',
      meta: { numerica: true },
      cell: ({ row: { original: p } }) => p.stockMinimo ?? '—',
    },
    {
      id: 'precio',
      header: 'Precio',
      accessorFn: (p) => p.precioVenta,
      sortingFn: 'basic',
      meta: { numerica: true },
      cell: ({ row: { original: p } }) => `S/ ${importe(p.precioVenta)}`,
    },
    {
      id: 'semaforo',
      header: 'Semáforo',
      accessorFn: (p) => SEMAFORO[p.semaforo],
      cell: ({ row: { original: p } }) => <StatusBadge estado={p.semaforo}>{SEMAFORO[p.semaforo]}</StatusBadge>,
    },
    // D21: el código de barras solo cabe sin desplazamiento en pantallas muy anchas.
    { id: 'codigoBarras', header: 'Cód. barras', accessorFn: (p) => p.codigoBarras ?? '—', meta: { clase: 'hidden 2xl:table-cell' },
      cell: ({ row: { original: p } }) => (p.codigoBarras ? <Codigo>{p.codigoBarras}</Codigo> : '—') },
    {
      id: 'acciones',
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      cell: ({ row: { original: p } }) => (
        <RowActions
          etiqueta={p.nombre}
          acciones={[
            { etiqueta: 'Ver kardex', Icono: History, alSeleccionar: () => verKardex(p) },
            ...(esAdmin
              ? [{ etiqueta: 'Registrar entrada', Icono: ArrowDownToLine, deshabilitada: panelAbierto, alSeleccionar: () => abrirEntrada(p.id) }]
              : []),
            ...(puedeSacar
              ? [{ etiqueta: 'Registrar salida', Icono: ArrowUpFromLine, deshabilitada: panelAbierto || p.stockActual === 0, alSeleccionar: () => abrirSalida(p.id) }]
              : []),
          ]}
        />
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-3">
      {errorListado && <Mensaje tono="error">{errorListado}</Mensaje>}
      <DataTable
        columnas={columnas}
        datos={productos}
        idDeFila={(p) => String(p.id)}
        cargando={!cargado && productos.length === 0}
        IconoVacio={PackageSearch}
        alAbrirFila={verKardex}
        herramientas={
          <form className="flex flex-wrap items-center gap-2" onSubmit={buscar}>
            <Input
              aria-label="Nombre, código o código de barras"
              placeholder="Nombre, código o código de barras"
              className="w-full sm:w-72"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
            <NativeSelect aria-label="Categoría" value={filtroCategoria} onChange={(e) => setFiltroCategoria(e.target.value)}>
              <option value="">Todas las categorías</option>
              {categorias.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                </option>
              ))}
            </NativeSelect>
            <Button type="submit" variant="outline">
              Buscar
            </Button>
            <Button type="button" variant="ghost" onClick={limpiar}>
              Limpiar
            </Button>
          </form>
        }
        vacio={
          busqueda || filtroCategoria
            ? 'No se encontraron productos que coincidan con la búsqueda.' // MSG-171
            : 'No hay productos registrados en el inventario.' // MSG-172
        }
      />
    </div>
  );
}
