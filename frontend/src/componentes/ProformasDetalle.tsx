import { Codigo } from '@/componentes/celdas';
import { DetailList, DetailSheet } from '@/componentes/SidePanel';
import { StatusBadge } from '@/componentes/StatusBadge';
import { Table, TableBody, TableCell, TableRow } from '@/componentes/ui/table';
import { CodigoPartida, Detalle, ESTADO, EncabezadoPartidas, PieTotales, etiquetaTipo, soles } from './ProformasComun';

// INT_084_DETALLE: detalle de solo lectura en panel lateral (RN-VEN-03).
export function DetalleProforma({ detalle, alCerrar }: { detalle: Detalle; alCerrar: () => void }) {
  return (
    <DetailSheet
      abierto
      ancho="xl"
      titulo={
        <span className="flex flex-wrap items-center gap-2">
          Proforma {detalle.nroProforma} <StatusBadge estado={detalle.estado}>{ESTADO[detalle.estado]}</StatusBadge>
        </span>
      }
      alCerrar={alCerrar}
    >
      <DetailList
        datos={[
          { etiqueta: 'Cliente', valor: detalle.cliente },
          ...(detalle.nroOrden
            ? [
                { etiqueta: 'Orden', valor: <Codigo>{detalle.nroOrden}</Codigo> },
                { etiqueta: 'Placa', valor: detalle.placa ? <Codigo>{detalle.placa}</Codigo> : '—' },
              ]
            : []),
          { etiqueta: 'Fecha', valor: new Date(detalle.fecha).toLocaleString('es-PE') },
        ]}
      />
      <Table>
        <EncabezadoPartidas acciones={false} />
        <TableBody>
          {detalle.partidas.map((p, i) => (
            <TableRow key={i}>
              <TableCell>{etiquetaTipo(p.tipo)}</TableCell>
              <TableCell>
                <CodigoPartida codigo={p.codigo} />
              </TableCell>
              <TableCell className="whitespace-normal">{p.descripcion}</TableCell>
              <TableCell className="text-right tabular-nums">{p.cantidad}</TableCell>
              <TableCell className="text-right tabular-nums">{soles(p.costoUnitario)}</TableCell>
              <TableCell className="text-right tabular-nums">{soles(p.subtotal)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
        <PieTotales t={detalle} extra={0} />
      </Table>
    </DetailSheet>
  );
}
