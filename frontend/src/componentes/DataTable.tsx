import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type PaginationState,
  type RowData,
  type RowSelectionState,
  type SortingState,
} from '@tanstack/react-table';
import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { EmptyState } from '@/componentes/EmptyState';
import { Button } from '@/componentes/ui/button';
import { Checkbox } from '@/componentes/ui/checkbox';
import { Skeleton } from '@/componentes/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/componentes/ui/table';
import { cn } from '@/lib/utils';

declare module '@tanstack/react-table' {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData extends RowData, TValue> {
    numerica?: boolean;
    clase?: string;
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Columna<T> = ColumnDef<T, any>;

interface Props<T> {
  columnas: Columna<T>[];
  datos: T[];
  idDeFila: (fila: T) => string;
  porPagina?: number;
  cargando?: boolean;
  vacio?: ReactNode;
  filtro?: string;
  claseDeFila?: (fila: T) => string | undefined;
  seleccion?: RowSelectionState;
  alSeleccionar?: (seleccion: RowSelectionState) => void;
}

// Desde md las acciones quedan a la vista; en móvil taparían los datos.
const FIJA = 'bg-card md:sticky md:right-0 md:border-l';

export function DataTable<T>({
  columnas, datos, idDeFila, porPagina = 10, cargando = false, vacio = 'No hay registros.', filtro = '', claseDeFila,
  seleccion, alSeleccionar,
}: Props<T>) {
  const [orden, setOrden] = useState<SortingState>([]);
  const [pagina, setPagina] = useState<PaginationState>({ pageIndex: 0, pageSize: porPagina });
  const seleccionable = alSeleccionar !== undefined;

  const columnaSeleccion: Columna<T> = {
    id: 'seleccion',
    enableSorting: false,
    meta: { clase: 'w-10' },
    header: ({ table }) => (
      <Checkbox
        aria-label="Seleccionar la página"
        checked={table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && 'indeterminate')}
        onCheckedChange={(v) => table.toggleAllPageRowsSelected(v === true)}
      />
    ),
    cell: ({ row }) => (
      <Checkbox aria-label="Seleccionar fila" checked={row.getIsSelected()} onCheckedChange={(v) => row.toggleSelected(v === true)} />
    ),
  };

  const tabla = useReactTable({
    columns: seleccionable ? [columnaSeleccion, ...columnas] : columnas,
    data: datos,
    getRowId: idDeFila,
    state: {
      sorting: orden,
      pagination: pagina,
      globalFilter: filtro,
      rowSelection: seleccion ?? {},
    },
    autoResetPageIndex: false,
    sortDescFirst: false,
    // Texto ordenado con las reglas del español (tildes y ñ); los números, por valor.
    defaultColumn: {
      sortingFn: (a, b, id) => {
        const [x, y] = [a.getValue(id), b.getValue(id)];
        if (typeof x === 'number' && typeof y === 'number') return x - y;
        return String(x ?? '').localeCompare(String(y ?? ''), 'es', { numeric: true });
      },
    },
    onSortingChange: setOrden,
    onPaginationChange: setPagina,
    onRowSelectionChange: (cambio) => alSeleccionar?.(typeof cambio === 'function' ? cambio(seleccion ?? {}) : cambio),
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  const filas = tabla.getRowModel().rows;
  const columnasVisibles = tabla.getAllLeafColumns().length;
  const total = tabla.getFilteredRowModel().rows.length;
  const paginas = tabla.getPageCount();
  // Si los datos o el filtro dejan la página fuera de rango, se ajusta antes de pintar.
  const ultima = Math.max(0, paginas - 1);
  if (pagina.pageIndex > ultima) setPagina({ ...pagina, pageIndex: ultima });

  return (
    <div data-slot="data-table" className="flex flex-col gap-2">
      <div className="overflow-hidden rounded-lg border bg-card">
        <Table>
          <TableHeader>
            {tabla.getHeaderGroups().map((grupo) => (
              <TableRow key={grupo.id}>
                {grupo.headers.map((h) => {
                  const direccion = h.column.getIsSorted();
                  const Icono = direccion === 'asc' ? ArrowUp : direccion === 'desc' ? ArrowDown : ChevronsUpDown;
                  const meta = h.column.columnDef.meta;
                  const contenido = flexRender(h.column.columnDef.header, h.getContext());
                  return (
                    <TableHead
                      key={h.id}
                      className={cn(meta?.numerica && 'text-right', h.column.id === 'acciones' && 'bg-muted md:sticky md:right-0', meta?.clase)}
                      aria-sort={direccion ? (direccion === 'asc' ? 'ascending' : 'descending') : undefined}
                    >
                      {h.column.getCanSort() ? (
                        <button
                          type="button"
                          data-slot="data-table-sort"
                          onClick={h.column.getToggleSortingHandler()}
                          className={cn('inline-flex cursor-pointer items-center gap-1 rounded-sm hover:text-foreground', meta?.numerica && 'flex-row-reverse')}
                        >
                          {contenido}
                          <Icono aria-hidden="true" className={cn('size-3', !direccion && 'opacity-50')} />
                        </button>
                      ) : (
                        contenido
                      )}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {cargando ? (
              <TableRow>
                <TableCell colSpan={columnasVisibles}>
                  <div role="status" className="flex flex-col gap-2">
                    <span className="sr-only">Cargando…</span>
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-2/3" />
                  </div>
                </TableCell>
              </TableRow>
            ) : filas.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columnasVisibles} className="whitespace-normal">
                  <EmptyState titulo={vacio} />
                </TableCell>
              </TableRow>
            ) : (
              filas.map((fila) => (
                <TableRow key={fila.id} data-state={fila.getIsSelected() ? 'selected' : undefined} className={claseDeFila?.(fila.original)}>
                  {fila.getVisibleCells().map((celda) => {
                    const meta = celda.column.columnDef.meta;
                    return (
                      <TableCell key={celda.id} className={cn(meta?.numerica && 'text-right', celda.column.id === 'acciones' && FIJA, meta?.clase)}>
                        {flexRender(celda.column.columnDef.cell, celda.getContext())}
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      {!cargando && paginas > 1 && (
        <nav aria-label="Paginación de la tabla" className="flex flex-wrap items-center justify-between gap-2 text-aux text-muted-foreground">
          <span>{total} registros</span>
          <div className="flex items-center gap-2">
            <span>
              Página {tabla.getState().pagination.pageIndex + 1} de {paginas}
            </span>
            <Button type="button" variant="outline" size="sm" onClick={() => tabla.previousPage()} disabled={!tabla.getCanPreviousPage()}>
              Anterior
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => tabla.nextPage()} disabled={!tabla.getCanNextPage()}>
              Siguiente
            </Button>
          </div>
        </nav>
      )}
    </div>
  );
}
