import { IconoSiger } from '@/componentes/IconoSiger';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/componentes/ui/table';

// BTN-22: representación impresa del comprobante en hoja clara, igual en pantalla y en papel (S20).

export interface DocumentoComprobanteDatos {
  tipo: 'BOLETA' | 'FACTURA';
  numeroCompleto: string;
  fechaEmision: string;
  estado: string;
  emisor: { ruc: string; razonSocial: string; direccionFiscal: string };
  cliente: { tipoDocumento: string; numeroDocumento: string; nombre: string };
  items: Array<{ descripcion: string; cantidad: number; importe: number }>;
  subtotal: number;
  igv: number;
  total: number;
  codigoRespuesta: string | null;
  descripcionRespuesta: string | null;
}

const formato = new Intl.NumberFormat('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const soles = (n: number) => `S/ ${formato.format(n)}`;

export const nombreComprobante = (tipo: DocumentoComprobanteDatos['tipo']) =>
  tipo === 'FACTURA' ? 'Factura electrónica' : 'Boleta de venta electrónica';

export function DocumentoComprobante({ documento }: { documento: DocumentoComprobanteDatos }) {
  const nombre = nombreComprobante(documento.tipo);
  const derecha = 'text-right tabular-nums';

  return (
    <article
      aria-label={`${nombre} ${documento.numeroCompleto}`}
      className="documento-imprimible hoja-clara flex flex-col gap-6 rounded-lg border bg-background p-6 text-sm text-foreground"
    >
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <IconoSiger className="size-10" />
          <div className="flex min-w-0 flex-col gap-0.5">
            <strong className="text-base font-semibold">{documento.emisor.razonSocial}</strong>
            <span className="text-muted-foreground">{documento.emisor.direccionFiscal}</span>
          </div>
        </div>
        <div className="flex flex-col items-center gap-0.5 rounded-lg border-2 border-foreground px-4 py-2 text-center">
          <span className="tabular-nums">RUC {documento.emisor.ruc}</span>
          <strong className="font-semibold uppercase">{nombre}</strong>
          <span className="text-base font-semibold tabular-nums">{documento.numeroCompleto}</span>
        </div>
      </header>

      <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-3">
        <div className="flex flex-col gap-0.5">
          <dt className="text-xs text-muted-foreground">Fecha de emisión</dt>
          <dd className="tabular-nums">{new Date(documento.fechaEmision).toLocaleString('es-PE')}</dd>
        </div>
        <div className="flex min-w-0 flex-col gap-0.5">
          <dt className="text-xs text-muted-foreground">Cliente</dt>
          <dd className="break-words">{documento.cliente.nombre}</dd>
        </div>
        <div className="flex flex-col gap-0.5">
          <dt className="text-xs text-muted-foreground">Documento</dt>
          <dd className="tabular-nums">
            {documento.cliente.tipoDocumento} {documento.cliente.numeroDocumento}
          </dd>
        </div>
      </dl>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-16">Cant.</TableHead>
            <TableHead>Descripción</TableHead>
            <TableHead className="text-right">Importe</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {documento.items.map((item, k) => (
            <TableRow key={k}>
              <TableCell className="tabular-nums">{item.cantidad}</TableCell>
              <TableCell className="whitespace-normal">{item.descripcion}</TableCell>
              <TableCell className={derecha}>{soles(item.importe)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell colSpan={2}>Op. gravada</TableCell>
            <TableCell className={derecha}>{soles(documento.subtotal)}</TableCell>
          </TableRow>
          <TableRow>
            <TableCell colSpan={2}>IGV (18 %)</TableCell>
            <TableCell className={derecha}>{soles(documento.igv)}</TableCell>
          </TableRow>
          <TableRow>
            <TableCell colSpan={2} className="text-base font-semibold">
              Importe total
            </TableCell>
            <TableCell className={`${derecha} text-base font-semibold`}>{soles(documento.total)}</TableCell>
          </TableRow>
        </TableFooter>
      </Table>

      <footer className="flex flex-col gap-1 border-t pt-4 text-xs text-muted-foreground">
        <span>Representación impresa de la {nombre.toLowerCase()}.</span>
        {documento.descripcionRespuesta && (
          <span>
            SUNAT: {documento.descripcionRespuesta}
            {documento.codigoRespuesta && ` (respuesta ${documento.codigoRespuesta})`}
          </span>
        )}
      </footer>
    </article>
  );
}
