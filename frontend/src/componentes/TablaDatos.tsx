import { InboxIcon, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { EstadoVacio } from '@/componentes/EstadoVacio';
import { Skeleton } from '@/componentes/ui/skeleton';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/componentes/ui/table';
import { cn } from '@/lib/utils';

interface TablaDatosProps {
  // Encabezados; un nodo permite botones de orden o columnas alineadas a la derecha.
  columnas: ReadonlyArray<ReactNode | { contenido: ReactNode; className?: string }>;
  // Cantidad de filas de datos: con 0 se muestra el estado vacío.
  filas: number;
  cargando?: boolean;
  vacio?: { titulo: string; descripcion?: string; icono?: LucideIcon; accion?: ReactNode };
  pie?: ReactNode;
  className?: string;
  children: ReactNode;
}

function esColumnaConClase(c: unknown): c is { contenido: ReactNode; className?: string } {
  return typeof c === 'object' && c !== null && 'contenido' in c;
}

// Tabla en tarjeta con estados de carga (skeleton) y vacío; las filas las compone cada pantalla.
export function TablaDatos({ columnas, filas, cargando, vacio, pie, className, children }: TablaDatosProps) {
  return (
    <div data-slot="tabla-datos" className={cn('overflow-hidden rounded-lg border bg-card', className)}>
      <Table>
        <TableHeader className="bg-muted/40">
          <TableRow>
            {columnas.map((c, i) =>
              esColumnaConClase(c) ? (
                <TableHead key={i} className={c.className}>
                  {c.contenido}
                </TableHead>
              ) : (
                <TableHead key={i}>{c}</TableHead>
              ),
            )}
          </TableRow>
        </TableHeader>
        <TableBody aria-busy={cargando || undefined}>
          {cargando ? (
            Array.from({ length: 4 }, (_, i) => (
              <TableRow key={i} className="hover:bg-transparent">
                {columnas.map((_, j) => (
                  <TableCell key={j}>
                    <Skeleton className="h-4 w-full max-w-32" />
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : filas === 0 ? (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={columnas.length} className="h-auto whitespace-normal">
                <EstadoVacio icono={vacio?.icono ?? InboxIcon} titulo={vacio?.titulo ?? 'Sin registros'} descripcion={vacio?.descripcion} accion={vacio?.accion} className="border-0" />
              </TableCell>
            </TableRow>
          ) : (
            children
          )}
        </TableBody>
        {pie && !cargando && filas > 0 && <TableFooter>{pie}</TableFooter>}
      </Table>
      {cargando && <span role="status" aria-label="Cargando" className="sr-only" />}
    </div>
  );
}
