import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { FileTextIcon, SearchIcon } from 'lucide-react';
import { api, leerErrorApi } from '../api/cliente';
import { Alerta } from '@/componentes/Alerta';
import { TablaDatos } from '@/componentes/TablaDatos';
import { Button } from '@/componentes/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/componentes/ui/card';
import { Input } from '@/componentes/ui/input';
import { Spinner } from '@/componentes/ui/spinner';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/componentes/ui/table';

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
    sinDatos: 'MSG-59: No existen transacciones pendientes de emisión de boleta para clientes personas naturales.',
    sinResultados: 'MSG-60: No se encontraron transacciones que coincidan con el criterio de búsqueda ingresado.',
  },
  FACTURA: {
    titulo: 'Transacciones pendientes de factura',
    endpoint: '/comprobantes/facturas',
    boton: 'Emitir factura',
    placeholder: 'N.° de transacción, razón social o RUC',
    sinDatos: 'MSG-63: No existen transacciones pendientes de emisión de factura para clientes con personería jurídica.',
    sinResultados: 'MSG-64: No se encontraron transacciones que coincidan con el criterio de búsqueda ingresado.',
  },
  GENERAL: {
    titulo: 'Transacciones aceptadas pendientes de comprobante',
    endpoint: '/comprobantes/generar',
    boton: 'Generar comprobante',
    placeholder: 'N.° de transacción, nombre o razón social',
    sinDatos: 'MSG-65: No existen transacciones con presupuesto aceptado o compra confirmada pendientes de emisión de comprobante.',
    sinResultados: 'MSG-66: No se encontraron transacciones que coincidan con el criterio de búsqueda ingresado.',
  },
};

const soles = (n: number) => `S/ ${n.toFixed(2)}`;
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
  const [seleccion, setSeleccion] = useState<Pendiente | null>(null);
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
      setSeleccion(null);
      alEmitir(r);
      await consultas.invalidateQueries({ queryKey: ['comprobantes'] }); // actualiza la tabla sin la transacción
    },
  });

  const buscar = (e: FormEvent) => {
    e.preventDefault();
    setSeleccion(null);
    setFiltro(texto.trim());
  };

  const filas = lista.data ?? [];
  const falla = previa.error ?? emitir.error ?? lista.error;
  const error = falla ? leerErrorApi(falla) : null;

  return (
    <div className="flex flex-col gap-4">
      {resultado && (
        <Alerta tono={resultado.emitido ? 'exito' : 'error'}>
          <strong>{resultado.codigo}: </strong>
          {resultado.mensaje} ({resultado.numeroCompleto})
        </Alerta>
      )}
      {error && (
        <Alerta tono="error">
          {error.codigo && <strong>{error.codigo}: </strong>}
          {error.mensaje}
        </Alerta>
      )}

      {vista && (
        <Card className="border-primary">
          <CardHeader>
            <CardTitle>Vista previa · {vista.tipo === 'FACTURA' ? 'Factura' : 'Boleta de venta'}</CardTitle>
            <CardDescription>
              N.° {vista.numeroReferencial} (referencial: el número definitivo se asigna al confirmar) ·{' '}
              {new Date(vista.fecha).toLocaleString('es-PE')} · {TIPO[vista.transaccion.tipo]} {vista.transaccion.referencia}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <p className="text-sm">
              <strong>Cliente:</strong> {vista.cliente.nombre} — {vista.cliente.tipoDocumento} {vista.cliente.numeroDocumento}
            </p>
            <div className="overflow-hidden rounded-lg border">
              <Table>
                <TableHeader className="bg-muted/40">
                  <TableRow>
                    <TableHead>Descripción</TableHead>
                    <TableHead>Cant.</TableHead>
                    <TableHead className="text-right">Importe</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {vista.items.map((i, k) => (
                    <TableRow key={k}>
                      <TableCell className="whitespace-normal">{i.descripcion}</TableCell>
                      <TableCell>{i.cantidad}</TableCell>
                      <TableCell className="text-right">{soles(i.importe)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
                <TableFooter>
                  <TableRow>
                    <TableCell colSpan={2}>Op. gravada</TableCell>
                    <TableCell className="text-right">{soles(vista.subtotal)}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell colSpan={2}>IGV (18 %)</TableCell>
                    <TableCell className="text-right">{soles(vista.igv)}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableHead colSpan={2} className="text-sm text-foreground">
                      Importe total
                    </TableHead>
                    <TableHead className="text-right text-sm text-foreground">{soles(vista.total)}</TableHead>
                  </TableRow>
                </TableFooter>
              </Table>
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="secondary" onClick={() => setVista(null)} disabled={emitir.isPending}>
                Cancelar
              </Button>
              <Button onClick={() => emitir.mutate(vista)} disabled={emitir.isPending}>
                {emitir.isPending && <Spinner />}
                {emitir.isPending ? 'Enviando a SUNAT…' : 'Confirmar emisión'}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold">{cfg.titulo}</h2>
          <form onSubmit={buscar} className="flex flex-wrap gap-2">
            <Input aria-label="Búsqueda" className="w-72 max-w-full" placeholder={cfg.placeholder} value={texto} onChange={(e) => setTexto(e.target.value)} />
            <Button type="submit" variant="secondary">
              <SearchIcon /> Buscar
            </Button>
          </form>
        </div>
        <TablaDatos
          columnas={[
            '',
            'N.° transacción',
            'Tipo',
            flujo === 'FACTURA' ? 'Razón social' : 'Cliente',
            flujo === 'BOLETA' ? 'DNI' : flujo === 'FACTURA' ? 'RUC' : 'Personería',
            'Monto total',
            'Fecha',
          ]}
          filas={filas.length}
          cargando={lista.isLoading}
          vacio={{ titulo: filtro ? cfg.sinResultados : cfg.sinDatos, icono: FileTextIcon }}
        >
          {filas.map((p) => {
            const marcada = seleccion?.tipo === p.tipo && seleccion.id === p.id;
            return (
              <TableRow
                key={`${p.tipo}-${p.id}`}
                data-state={marcada ? 'selected' : undefined}
                className="cursor-pointer"
                onClick={() => setSeleccion(p)}
              >
                <TableCell>
                  <input type="radio" className="size-4 accent-primary" checked={marcada} onChange={() => setSeleccion(p)} aria-label={p.referencia} />
                </TableCell>
                <TableCell>{p.referencia}</TableCell>
                <TableCell>{TIPO[p.tipo] ?? p.tipo}</TableCell>
                <TableCell>{p.cliente}</TableCell>
                <TableCell>
                  {flujo === 'GENERAL' ? `${p.tipoDocumento === 'RUC' ? 'Jurídica' : 'Natural'} · ${p.documento}` : p.documento}
                </TableCell>
                <TableCell>{soles(p.total)}</TableCell>
                <TableCell>{new Date(p.fecha).toLocaleDateString('es-PE')}</TableCell>
              </TableRow>
            );
          })}
        </TablaDatos>
        <div className="flex flex-wrap justify-end gap-2">
          <Button disabled={!seleccion || !!vista || previa.isPending} onClick={() => seleccion && previa.mutate(seleccion)}>
            {cfg.boton}
          </Button>
        </div>
      </div>
    </div>
  );
}
