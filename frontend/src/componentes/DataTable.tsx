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
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, ChevronsUpDown, Search, type LucideIcon } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { EmptyState } from '@/componentes/EmptyState';
import { Button } from '@/componentes/ui/button';
import { Checkbox } from '@/componentes/ui/checkbox';
import { Input } from '@/componentes/ui/input';
import { NativeSelect, NativeSelectOption } from '@/componentes/ui/native-select';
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
  // D13: búsqueda propia de la tabla; el texto es su etiqueta accesible.
  buscar?: string;
  // Filtros de la pantalla, en la misma barra que la búsqueda.
  herramientas?: ReactNode;
  // D12: clic en la fila abre el detalle; las acciones siguen en el menú «⋯».
  alAbrirFila?: (fila: T) => void;
  IconoVacio?: LucideIcon;
  accionVacia?: ReactNode;
}

// Se invoca como función: montarla como componente la remontaría cuando cambian las columnas.
const pintar = <P,>(def: ((contexto: P) => ReactNode) | ReactNode, contexto: P) => (typeof def === 'function' ? def(contexto) : def);
const TAMANOS = [10, 25, 50];
// Clics en controles de la fila no abren el detalle.
const INTERACTIVO = 'button, a, input, select, textarea, label, [role="menuitem"], [role="checkbox"]';
const plural = (n: number) => `${n} ${n === 1 ? 'resultado' : 'resultados'}`;

// Desde md las acciones quedan a la vista; en móvil taparían los datos.
const FIJA = 'bg-card md:sticky md:right-0';

export function DataTable<T>({
  columnas, datos, idDeFila, porPagina = 10, cargando = false, vacio = 'No hay registros.', filtro = '', claseDeFila,
  seleccion, alSeleccionar, buscar, herramientas, alAbrirFila, IconoVacio, accionVacia,
}: Props<T>) {
  const [orden, setOrden] = useState<SortingState>([]);
  const [busqueda, setBusqueda] = useState('');
  const [pagina, setPagina] = useState<PaginationState>({ pageIndex: 0, pageSize: porPagina });
  const seleccionable = alSeleccionar !== undefined;
  // Una carga rápida (cambio de pestaña) no debe parpadear: el esqueleto espera 300 ms.
  const [esqueleto, setEsqueleto] = useState(false);
  useEffect(() => {
    if (!cargando) return setEsqueleto(false);
    const espera = setTimeout(() => setEsqueleto(true), 300);
    return () => clearTimeout(espera);
  }, [cargando]);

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
      globalFilter: busqueda || filtro,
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
  const tamanos = [...new Set([porPagina, ...TAMANOS])].sort((a, b) => a - b);
  const desde = total === 0 ? 0 : pagina.pageIndex * pagina.pageSize + 1;
  const hasta = Math.min(total, (pagina.pageIndex + 1) * pagina.pageSize);

  return (
    <div data-slot="data-table" className="flex flex-col gap-3">
      {(buscar || herramientas) && (
        <div data-slot="data-table-toolbar" className="flex flex-wrap items-end gap-2">
          {buscar && (
            <div className="relative w-full sm:w-72">
              <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                aria-label={buscar}
                placeholder={`${buscar}…`}
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                className="pl-9"
              />
            </div>
          )}
          {herramientas}
          {!cargando && <span role="status" className="ml-auto text-aux text-muted-foreground tabular-nums">{plural(total)}</span>}
        </div>
      )}
      <div className="overflow-hidden rounded-lg border bg-card">
        <Table contenedor="max-h-tabla overflow-auto overscroll-x-contain">
          <TableHeader className="sticky top-0 z-10">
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
                      className={cn(meta?.numerica && 'text-right', h.column.id === 'acciones' && 'bg-card md:sticky md:right-0', meta?.clase)}
                      aria-sort={direccion ? (direccion === 'asc' ? 'ascending' : 'descending') : undefined}
                    >
                      {h.column.getCanSort() ? (
                        <button
                          type="button"
                          data-slot="data-table-sort"
                          onClick={h.column.getToggleSortingHandler()}
                          className={cn('inline-flex cursor-pointer items-center gap-1 rounded-sm hover:text-foreground', direccion && 'text-foreground', meta?.numerica && 'flex-row-reverse')}
                        >
                          {contenido}
                          {/* D21: el icono solo aparece en la columna ordenada o al pasar el puntero o el foco. */}
                          <Icono aria-hidden="true" className={cn('size-3 transition-opacity duration-fast', !direccion && 'opacity-0 group-hover/th:opacity-60 group-focus-within/th:opacity-60')} />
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
                  <div role="status" className="flex min-h-24 flex-col justify-center gap-3">
                    <span className="sr-only">Cargando…</span>
                    {esqueleto && (
                      <>
                        <Skeleton className="h-3 w-full" />
                        <Skeleton className="h-3 w-5/6" />
                        <Skeleton className="h-3 w-2/3" />
                      </>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ) : filas.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columnasVisibles} className="whitespace-normal">
                  <EmptyState titulo={vacio} Icono={IconoVacio} accion={accionVacia} />
                </TableCell>
              </TableRow>
            ) : (
              filas.map((fila) => (
                <TableRow
                  key={fila.id}
                  data-state={fila.getIsSelected() ? 'selected' : undefined}
                  className={cn(alAbrirFila && 'cursor-pointer', claseDeFila?.(fila.original))}
                  onClick={alAbrirFila ? (e) => { if (!(e.target as HTMLElement).closest(INTERACTIVO)) alAbrirFila(fila.original); } : undefined}
                >
                  {fila.getVisibleCells().map((celda) => {
                    const meta = celda.column.columnDef.meta;
                    return (
                      <TableCell key={celda.id} className={cn(meta?.numerica && 'text-right', celda.column.id === 'acciones' && FIJA, meta?.clase)}>
                        {pintar(celda.column.columnDef.cell, celda.getContext())}
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      {!cargando && total > tamanos[0] && (
        <nav aria-label="Paginación de la tabla" className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-aux text-muted-foreground">
          <label className="flex items-center gap-2">
            Filas por página
            <NativeSelect
              size="sm"
              aria-label="Filas por página"
              value={pagina.pageSize}
              onChange={(e) => setPagina({ pageIndex: 0, pageSize: Number(e.target.value) })}
            >
              {tamanos.map((t) => <NativeSelectOption key={t} value={t}>{t}</NativeSelectOption>)}
            </NativeSelect>
          </label>
          <div className="flex items-center gap-3">
            <span className="tabular-nums">{desde}–{hasta} de {total}</span>
            {paginas > 1 && (
              <>
                <span className="tabular-nums">Página {pagina.pageIndex + 1} de {paginas}</span>
                <div className="flex items-center gap-1">
                  <Button type="button" variant="outline" size="icon-sm" aria-label="Anterior" onClick={() => tabla.previousPage()} disabled={!tabla.getCanPreviousPage()}>
                    <ChevronLeft aria-hidden="true" />
                  </Button>
                  <Button type="button" variant="outline" size="icon-sm" aria-label="Siguiente" onClick={() => tabla.nextPage()} disabled={!tabla.getCanNextPage()}>
                    <ChevronRight aria-hidden="true" />
                  </Button>
                </div>
              </>
            )}
          </div>
        </nav>
      )}
    </div>
  );
}
