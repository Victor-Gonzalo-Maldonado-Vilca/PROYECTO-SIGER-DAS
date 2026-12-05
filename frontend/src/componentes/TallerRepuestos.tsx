import { Codigo } from '@/componentes/celdas';
import { Button } from '@/componentes/ui/button';
import { Input } from '@/componentes/ui/input';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/componentes/ui/table';
import { importe } from '@/lib/formato';

export interface OpcionRepuesto {
  id: number;
  codigo: string;
  nombre: string;
  categoria: string;
  codigoBarras: string | null;
  stockActual: number;
  precioVenta: number;
}

export interface RepuestoAsignado {
  productoId: number;
  codigo: string;
  nombre: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
  fechaRegistro: string;
  usuario: string;
}

export interface DatosOrden {
  orden: { id: number; nroOrden: string; estado: string; cliente: string; placa: string | null };
  admiteRepuestos: boolean;
  items: RepuestoAsignado[];
  total: number;
}

export interface ResultadoImputacion {
  mensaje: string;
  total: number;
  alertas: Array<{ codigo: string; mensaje: string }>;
}

export interface FilaGrilla {
  producto: OpcionRepuesto;
  cantidad: string;
}

export const soles = (n: number) => `S/ ${importe(n)}`;
export const enteroPositivo = (v: string) => /^\d+$/.test(v.trim()) && Number(v) > 0;


interface PropsAsignados {
  datos: DatosOrden;
  edicion: Record<number, string> | null;
  setEdicion: (e: Record<number, string>) => void;
  deltaDe: (i: RepuestoAsignado) => number | null;
  filaConError: number | null;
}

// INT-005 / INT-006: repuestos ya asignados a la orden, de solo lectura o en edición de cantidades.
export function TablaRepuestosAsignados({ datos, edicion, setEdicion, deltaDe, filaConError }: PropsAsignados) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Código</TableHead>
          <TableHead>Descripción</TableHead>
          <TableHead className="text-right">Cantidad</TableHead>
          <TableHead className="text-right">Costo unitario</TableHead>
          <TableHead className="text-right">Subtotal</TableHead>
          <TableHead>{edicion ? 'Stock' : 'Registrado'}</TableHead>
          {edicion && (
            <TableHead>
              <span className="sr-only">Acciones</span>
            </TableHead>
          )}
        </TableRow>
      </TableHeader>
      <TableBody>
        {datos.items.length === 0 ? (
          <TableRow>
            <TableCell colSpan={6} className="whitespace-normal text-muted-foreground">
              La orden aún no tiene repuestos asignados.
            </TableCell>
          </TableRow>
        ) : (
          datos.items.map((i) => {
            const delta = edicion ? deltaDe(i) : 0;
            const nueva = edicion && delta !== null ? i.cantidad + delta : i.cantidad;
            const retirado = edicion !== null && nueva === 0;
            return (
              <TableRow
                key={i.productoId}
                className={filaConError === i.productoId ? 'bg-destructive-soft' : retirado ? 'text-muted-foreground line-through' : undefined}
              >
                <TableCell>
                  <Codigo>{i.codigo}</Codigo>
                </TableCell>
                <TableCell className="whitespace-normal">{i.nombre}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {edicion ? (
                    // INP-09
                    <Input
                      className="ml-auto w-20 text-right tabular-nums"
                      inputMode="numeric"
                      aria-label={`Nueva cantidad de ${i.nombre}`}
                      aria-invalid={filaConError === i.productoId}
                      value={edicion[i.productoId] ?? ''}
                      onChange={(e) => setEdicion({ ...edicion, [i.productoId]: e.target.value })}
                    />
                  ) : (
                    i.cantidad
                  )}
                </TableCell>
                <TableCell className="text-right tabular-nums">{soles(i.precioUnitario)}</TableCell>
                <TableCell className="text-right tabular-nums">{delta === null ? '—' : soles(nueva * i.precioUnitario)}</TableCell>
                {edicion ? (
                  <TableCell className="text-muted-foreground">
                    {delta === null || delta === 0
                      ? 'Sin cambio'
                      : delta > 0
                        ? `Se descuenta${delta === 1 ? ' 1 unidad' : `n ${delta} unidades`} del almacén`
                        : `${retirado ? 'Se retira: ' : ''}${retirado ? 'v' : 'V'}uelve${delta === -1 ? ' 1 unidad' : `n ${-delta} unidades`} al almacén`}
                  </TableCell>
                ) : (
                  <TableCell className="whitespace-normal text-muted-foreground">
                    {new Date(i.fechaRegistro).toLocaleString('es-PE')}, {i.usuario}
                  </TableCell>
                )}
                {edicion && (
                  <TableCell className="text-right">
                    {/* BTN-12 Eliminar ítem (cantidad 0) */}
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setEdicion({ ...edicion, [i.productoId]: retirado ? String(i.cantidad) : '0' })}
                    >
                      {retirado ? 'Deshacer' : 'Retirar'}
                    </Button>
                  </TableCell>
                )}
              </TableRow>
            );
          })
        )}
      </TableBody>
      {datos.items.length > 0 && (
        <TableFooter>
          <TableRow className="font-semibold">
            <TableCell colSpan={4}>Total de repuestos</TableCell>
            <TableCell className="text-right tabular-nums">
              {soles(
                edicion
                  ? datos.items.reduce((s, i) => {
                      const d = deltaDe(i);
                      return s + (d === null ? i.cantidad : i.cantidad + d) * i.precioUnitario;
                    }, 0)
                  : datos.total,
              )}
            </TableCell>
            <TableCell colSpan={edicion ? 2 : 1} />
          </TableRow>
        </TableFooter>
      )}
    </Table>
  );
}
