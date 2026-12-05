import { Receipt, Search } from 'lucide-react';
import { Codigo, DosLineas } from '@/componentes/celdas';
import { DataTable, type Columna } from '@/componentes/DataTable';
import { Mensaje } from '@/componentes/Mensaje';
import { TituloSeccion } from '@/componentes/Panel';
import { DetailList, DetailSheet } from '@/componentes/SidePanel';
import { Button } from '@/componentes/ui/button';
import { Input } from '@/componentes/ui/input';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/componentes/ui/table';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api, leerErrorApi } from '../api/cliente';
import { importe } from '@/lib/formato';

/**
 * INT-018 (boleta), INT-019 (factura) e INT-020 (comprobante según personería).
 * TBL-19/20/21 · BTN-28 Buscar · BTN-21 Emitir · vista previa (LBL-13, LBL-10, LBL-11, LBL-12)
 * · BTN-31 Confirmar Emisión · BTN-02 Cancelar · MSG-59 a MSG-66 y MSG-61/62.
 */

export type FlujoEmision = 'BOLETA' | 'FACTURA' | 'GENERAL';

interface Pendiente {
  tipo: string;
  id: number;
  referencia: string;
  cliente: string;
  tipoDocumento: 'DNI' | 'RUC';
  documento: string;
  total: number;
  fecha: string;
}

interface VistaPrevia {
  tipo: 'BOLETA' | 'FACTURA';
  numeroReferencial: string;
  fecha: string;
  transaccion: { tipo: string; id: number; referencia: string };
  cliente: { tipoDocumento: string; numeroDocumento: string; nombre: string };
  items: Array<{ descripcion: string; cantidad: number; importe: number }>;
  subtotal: number;
  igv: number;
  total: number;
}

export interface ResultadoEmision {
  codigo: string;
  mensaje: string;
  emitido: boolean;
  comprobanteId: number;
  numeroCompleto: string;
}

const CONFIG: Record<
  FlujoEmision,
  { titulo: string; endpoint: string; boton: string; placeholder: string; sinDatos: string; sinResultados: string }
> = {
  BOLETA: {
    titulo: 'Transacciones pendientes de boleta',
    endpoint: '/comprobantes/boletas',
    boton: 'Emitir boleta',
    placeholder: 'N.° de transacción, cliente o DNI',
    sinDatos: 'No existen transacciones pendientes de emisión de boleta para clientes personas naturales.', // MSG-59
    sinResultados: 'No se encontraron transacciones que coincidan con el criterio de búsqueda ingresado.', // MSG-60
  },
  FACTURA: {
    titulo: 'Transacciones pendientes de factura',
    endpoint: '/comprobantes/facturas',
    boton: 'Emitir factura',
    placeholder: 'N.° de transacción, razón social o RUC',
    sinDatos: 'No existen transacciones pendientes de emisión de factura para clientes con personería jurídica.', // MSG-63
    sinResultados: 'No se encontraron transacciones que coincidan con el criterio de búsqueda ingresado.', // MSG-64
  },
  GENERAL: {
    titulo: 'Transacciones aceptadas pendientes de comprobante',
    endpoint: '/comprobantes/generar',
    boton: 'Generar comprobante',
    placeholder: 'N.° de transacción, nombre o razón social',
    sinDatos: 'No existen transacciones con presupuesto aceptado o compra confirmada pendientes de emisión de comprobante.', // MSG-65
    sinResultados: 'No se encontraron transacciones que coincidan con el criterio de búsqueda ingresado.', // MSG-66
  },
};

const soles = (n: number) => `S/ ${importe(n)}`;
const TIPO: Record<string, string> = { VENTA_MOTO: 'Venta de moto', ORDEN_SERVICIO: 'Orden de servicio', VENTA_REPUESTO: 'Venta de repuestos' };

interface Props {
  flujo: FlujoEmision;
  /** Se avisa al shell para refrescar el listado general y ofrecer BTN-22. */
  alEmitir: (r: ResultadoEmision) => void;
}

export function PanelEmision({ flujo, alEmitir }: Props) {
  const cfg = CONFIG[flujo];
  const consultas = useQueryClient();
  const [texto, setTexto] = useState('');
  const [filtro, setFiltro] = useState('');
  const [vista, setVista] = useState<VistaPrevia | null>(null);
  const [resultado, setResultado] = useState<ResultadoEmision | null>(null);

  const lista = useQuery({
    queryKey: ['comprobantes', 'pendientes', flujo, filtro],
    queryFn: async () => (await api.get<Pendiente[]>('/comprobantes/transacciones-pendientes', { params: { flujo, q: filtro || undefined } })).data,
  });

  const previa = useMutation({
    mutationFn: async (p: Pendiente) =>
      (await api.get<VistaPrevia>('/comprobantes/vista-previa', { params: { flujo, tipo: p.tipo, id: p.id } })).data,
    onSuccess: (v) => {
      setResultado(null);
      setVista(v);
    },
  });

  const emitir = useMutation({
    mutationFn: async (v: VistaPrevia) =>
      (await api.post<ResultadoEmision>(cfg.endpoint, { tipoTransaccion: v.transaccion.tipo, transaccionId: v.transaccion.id })).data,
    onSuccess: async (r) => {
      setResultado(r);
      setVista(null);
      alEmitir(r);
      await consultas.invalidateQueries({ queryKey: ['comprobantes'] }); // actualiza la tabla sin la transacción
    },
  });

  const buscar = (e: FormEvent) => {
    e.preventDefault();
    setFiltro(texto.trim());
  };

  const filas = lista.data ?? [];
  const falla = previa.error ?? emitir.error ?? lista.error;
  const error = falla ? leerErrorApi(falla) : null;

  const columnas: Columna<Pendiente>[] = [
    { id: 'referencia', header: 'N.° transacción', accessorFn: (p) => p.referencia, cell: ({ row }) => <Codigo>{row.original.referencia}</Codigo> },
    { id: 'tipo', header: 'Tipo', accessorFn: (p) => TIPO[p.tipo] ?? p.tipo },
    {
      id: 'cliente',
      header: flujo === 'FACTURA' ? 'Razón social' : 'Cliente',
      accessorFn: (p) => p.cliente,
      cell: ({ row: { original: p } }) => (
        <DosLineas
          principal={p.cliente}
          secundario={
            <>
              {flujo === 'GENERAL' && `${p.tipoDocumento === 'RUC' ? 'Jurídica' : 'Natural'} `}
              <Codigo>{p.documento}</Codigo>
            </>
          }
        />
      ),
    },
    { id: 'total', header: 'Monto total', accessorFn: (p) => p.total, cell: ({ row }) => soles(row.original.total), meta: { numerica: true } },
    { id: 'fecha', header: 'Fecha', accessorFn: (p) => p.fecha, cell: ({ row }) => new Date(row.original.fecha).toLocaleDateString('es-PE') },
    {
      id: 'acciones',
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      cell: ({ row: { original: p } }) => (
        <div className="flex justify-end">
          <Button type="button" variant="outline" size="sm" disabled={!!vista || previa.isPending} onClick={() => previa.mutate(p)}>
            {cfg.boton}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
      {resultado && (
        <Mensaje tono={resultado.emitido ? 'exito' : 'error'}>
          <strong>{resultado.codigo}: </strong>
          {resultado.mensaje} ({resultado.numeroCompleto})
        </Mensaje>
      )}
      {error && (
        <Mensaje tono="error">
          {error.codigo && <strong>{error.codigo}: </strong>}
          {error.mensaje}
        </Mensaje>
      )}

      <section className="flex flex-col gap-3">
        <TituloSeccion>{cfg.titulo}</TituloSeccion>
        <DataTable
          columnas={columnas}
          datos={filas}
          idDeFila={(p) => `${p.tipo}-${p.id}`}
          cargando={lista.isLoading}
          vacio={filtro ? cfg.sinResultados : cfg.sinDatos}
          IconoVacio={Receipt}
          herramientas={
            <form onSubmit={buscar} className="flex w-full gap-2 sm:w-auto">
              <Input aria-label="Búsqueda" placeholder={cfg.placeholder} value={texto} onChange={(e) => setTexto(e.target.value)} className="sm:w-80" />
              <Button type="submit" variant="outline">
                <Search data-icon="inline-start" aria-hidden="true" />
                Buscar
              </Button>
            </form>
          }
        />
      </section>

      <DetailSheet
        abierto={!!vista}
        titulo={vista ? `Vista previa de ${vista.tipo === 'FACTURA' ? 'factura' : 'boleta de venta'}` : ''}
        descripcion="El número es referencial: el definitivo se asigna al confirmar."
        alCerrar={() => { if (!emitir.isPending) setVista(null); }}
        ancho="lg"
        acciones={
          vista && (
            <>
              <Button type="button" variant="outline" onClick={() => setVista(null)} disabled={emitir.isPending}>
                Cancelar
              </Button>
              <Button type="button" onClick={() => emitir.mutate(vista)} disabled={emitir.isPending}>
                {emitir.isPending ? 'Enviando a SUNAT…' : 'Confirmar emisión'}
              </Button>
            </>
          )
        }
      >
        {vista && (
          <>
            <DetailList
              datos={[
                { etiqueta: 'N.° referencial', valor: <Codigo>{vista.numeroReferencial}</Codigo> },
                { etiqueta: 'Fecha', valor: new Date(vista.fecha).toLocaleString('es-PE') },
                { etiqueta: 'Transacción', valor: `${TIPO[vista.transaccion.tipo]} ${vista.transaccion.referencia}` },
                { etiqueta: 'Cliente', valor: `${vista.cliente.nombre}, ${vista.cliente.tipoDocumento} ${vista.cliente.numeroDocumento}` },
              ]}
            />
            <div className="overflow-hidden rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Descripción</TableHead>
                    <TableHead className="text-right">Cant.</TableHead>
                    <TableHead className="text-right">Importe</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {vista.items.map((i, k) => (
                    <TableRow key={k}>
                      <TableCell className="whitespace-normal">{i.descripcion}</TableCell>
                      <TableCell className="text-right tabular-nums">{i.cantidad}</TableCell>
                      <TableCell className="text-right tabular-nums">{soles(i.importe)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
                <TableFooter>
                  <TableRow>
                    <TableCell colSpan={2}>Op. gravada</TableCell>
                    <TableCell className="text-right tabular-nums">{soles(vista.subtotal)}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell colSpan={2}>IGV (18 %)</TableCell>
                    <TableCell className="text-right tabular-nums">{soles(vista.igv)}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell colSpan={2} className="font-semibold">Importe total</TableCell>
                    <TableCell className="text-right font-semibold tabular-nums">{soles(vista.total)}</TableCell>
                  </TableRow>
                </TableFooter>
              </Table>
            </div>
          </>
        )}
      </DetailSheet>
    </>
  );
}
