import type { FormEvent } from 'react';
import { Campo } from '@/componentes/Campo';
import { DataTable, type Columna } from '@/componentes/DataTable';
import { SEMAFORO } from '@/componentes/InventarioComun';
import { Mensaje } from '@/componentes/Mensaje';
import { TituloSeccion } from '@/componentes/Panel';
import { StatusBadge } from '@/componentes/StatusBadge';
import { Button } from '@/componentes/ui/button';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import type { Categoria, Producto } from '../tipos';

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
    { id: 'codigo', header: 'Código', accessorFn: (p) => p.codigo },
    {
      id: 'producto',
      header: 'Producto',
      accessorFn: (p) => p.nombre,
      meta: { clase: 'min-w-60 whitespace-normal' },
      cell: ({ row: { original: p } }) => (
        <>
          {p.nombre}
          <span className="block text-xs text-muted-foreground">{p.tipoProducto === 'ACCESORIO' ? 'Accesorio' : 'Repuesto'}</span>
        </>
      ),
    },
    { id: 'categoria', header: 'Categoría', accessorFn: (p) => p.categoria },
    {
      id: 'stock',
      header: 'Stock',
      accessorFn: (p) => p.stockActual,
      sortingFn: 'basic',
      meta: { numerica: true },
      cell: ({ row: { original: p } }) => <strong>{p.stockActual}</strong>,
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
      cell: ({ row: { original: p } }) => `S/ ${p.precioVenta.toFixed(2)}`,
    },
    {
      id: 'semaforo',
      header: 'Semáforo',
      accessorFn: (p) => SEMAFORO[p.semaforo],
      cell: ({ row: { original: p } }) => <StatusBadge estado={p.semaforo}>{SEMAFORO[p.semaforo]}</StatusBadge>,
    },
    { id: 'codigoBarras', header: 'Cód. barras', accessorFn: (p) => p.codigoBarras ?? '—' },
    {
      id: 'acciones',
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      cell: ({ row: { original: p } }) => (
        <div className="flex justify-end gap-1">
          <Button type="button" variant="ghost" size="sm" onClick={() => verKardex(p)}>
            Kardex
          </Button>
          {esAdmin && (
            <Button type="button" variant="ghost" size="sm" disabled={panelAbierto} onClick={() => abrirEntrada(p.id)}>
              Entrada
            </Button>
          )}
          {puedeSacar && (
            <Button type="button" variant="ghost" size="sm" disabled={panelAbierto || p.stockActual === 0} onClick={() => abrirSalida(p.id)}>
              Salida
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <section className="flex flex-col gap-3">
      <TituloSeccion>Existencias</TituloSeccion>
      <form className="flex flex-wrap items-end gap-3" onSubmit={buscar}>
        <Campo etiqueta="Nombre, código o código de barras" className="w-full sm:w-72">
          <Input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
        </Campo>
        <Campo etiqueta="Categoría" className="w-full sm:w-56">
          <NativeSelect value={filtroCategoria} onChange={(e) => setFiltroCategoria(e.target.value)}>
            <option value="">Todas las categorías</option>
            {categorias.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </NativeSelect>
        </Campo>
        <Button type="submit" variant="outline">
          Buscar
        </Button>
        <Button type="button" variant="ghost" onClick={limpiar}>
          Limpiar
        </Button>
      </form>
      {errorListado && <Mensaje tono="error">{errorListado}</Mensaje>}
      <DataTable
        columnas={columnas}
        datos={productos}
        idDeFila={(p) => String(p.id)}
        cargando={!cargado && productos.length === 0}
        vacio={
          busqueda || filtroCategoria
            ? 'MSG-171: No se encontraron productos que coincidan con la búsqueda.'
            : 'MSG-172: No hay productos registrados en el inventario.'
        }
      />
    </section>
  );
}
