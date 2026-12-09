import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { FileTextIcon, ReceiptIcon, SearchIcon } from 'lucide-react';
import { toast } from 'sonner';
import { api, leerErrorApi } from '../api/cliente';
import { Alerta } from '@/componentes/Alerta';
import { DialogoConfirmacion } from '@/componentes/DialogoConfirmacion';
import { MenuAcciones } from '@/componentes/MenuAcciones';
import { TablaDatos } from '@/componentes/TablaDatos';
import { Button } from '@/componentes/ui/button';
import { Input } from '@/componentes/ui/input';
import { TableCell, TableHead, TableRow } from '@/componentes/ui/table';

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
    sinDatos: 'No existen transacciones pendientes de emisión de boleta para clientes personas naturales.',
    sinResultados: 'No se encontraron transacciones que coincidan con el criterio de búsqueda ingresado.',
  },
  FACTURA: {
    titulo: 'Transacciones pendientes de factura',
    endpoint: '/comprobantes/facturas',
    boton: 'Emitir factura',
    placeholder: 'N.° de transacción, razón social o RUC',
    sinDatos: 'No existen transacciones pendientes de emisión de factura para clientes con personería jurídica.',
    sinResultados: 'No se encontraron transacciones que coincidan con el criterio de búsqueda ingresado.',
  },
  GENERAL: {
    titulo: 'Transacciones aceptadas pendientes de comprobante',
    endpoint: '/comprobantes/generar',
    boton: 'Generar comprobante',
    placeholder: 'N.° de transacción, nombre o razón social',
    sinDatos: 'No existen transacciones con presupuesto aceptado o compra confirmada pendientes de emisión de comprobante.',
    sinResultados: 'No se encontraron transacciones que coincidan con el criterio de búsqueda ingresado.',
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
  const [vista, setVista] = useState<VistaPrevia | null>(null);
  // Solo se guarda la emisión rechazada: el éxito se avisa con un toast.
  const [rechazo, setRechazo] = useState<ResultadoEmision | null>(null);

  const lista = useQuery({
    queryKey: ['comprobantes', 'pendientes', flujo, filtro],
    queryFn: async () => (await api.get<Pendiente[]>('/comprobantes/transacciones-pendientes', { params: { flujo, q: filtro || undefined } })).data,
  });

  const previa = useMutation({
    mutationFn: async (p: Pendiente) =>
      (await api.get<VistaPrevia>('/comprobantes/vista-previa', { params: { flujo, tipo: p.tipo, id: p.id } })).data,
    onSuccess: (v) => {
      setRechazo(null);
      setVista(v);
    },
  });

  const emitir = useMutation({
    mutationFn: async (v: VistaPrevia) =>
      (await api.post<ResultadoEmision>(cfg.endpoint, { tipoTransaccion: v.transaccion.tipo, transaccionId: v.transaccion.id })).data,
    onSuccess: async (r) => {
      if (r.emitido) toast.success(`${r.mensaje} (${r.numeroCompleto})`);
      else setRechazo(r);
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
  const falla = previa.error ?? lista.error;
  const error = falla ? leerErrorApi(falla) : null;
  const errorEmision = emitir.error ? leerErrorApi(emitir.error).mensaje : null;

  return (
    <div className="flex flex-col gap-4">
      {rechazo && (
        <Alerta tono="error">
          {rechazo.mensaje} ({rechazo.numeroCompleto})
        </Alerta>
      )}
      {error && <Alerta tono="error">{error.mensaje}</Alerta>}

      {vista && (
        <DialogoConfirmacion
          titulo={`Vista previa · ${vista.tipo === 'FACTURA' ? 'Factura' : 'Boleta de venta'}`}
          descripcion={`N.° ${vista.numeroReferencial} (referencial: el número definitivo se asigna al confirmar) · ${new Date(vista.fecha).toLocaleString('es-PE')} · ${TIPO[vista.transaccion.tipo]} ${vista.transaccion.referencia}`}
          destructiva={false}
          etiquetaConfirmar="Confirmar emisión"
          etiquetaProcesando="Enviando a SUNAT…"
          procesando={emitir.isPending}
          error={errorEmision}
          alConfirmar={() => emitir.mutate(vista)}
          alCerrar={() => {
            emitir.reset();
            setVista(null);
          }}
        >
          <p className="text-sm">
            <strong>Cliente:</strong> {vista.cliente.nombre} — {vista.cliente.tipoDocumento} {vista.cliente.numeroDocumento}
          </p>
          <TablaDatos
            columnas={['Descripción', 'Cant.', { contenido: 'Importe', className: 'text-right' }]}
            filas={vista.items.length}
            pie={
              <>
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
              </>
            }
          >
            {vista.items.map((i, k) => (
              <TableRow key={k}>
                <TableCell className="whitespace-normal">{i.descripcion}</TableCell>
                <TableCell>{i.cantidad}</TableCell>
                <TableCell className="text-right">{soles(i.importe)}</TableCell>
              </TableRow>
            ))}
          </TablaDatos>
        </DialogoConfirmacion>
      )}

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold">{cfg.titulo}</h2>
          <form onSubmit={buscar} className="flex flex-wrap gap-2">
            <Input aria-label="Búsqueda" className="w-72 max-w-full" placeholder={cfg.placeholder} value={texto} onChange={(e) => setTexto(e.target.value)} />
            <Button type="submit" variant="secondary">
              <SearchIcon data-icon="inline-start" /> Buscar
            </Button>
          </form>
        </div>
        <TablaDatos
          columnas={[
            'N.° transacción',
            'Tipo',
            flujo === 'FACTURA' ? 'Razón social' : 'Cliente',
            flujo === 'BOLETA' ? 'DNI' : flujo === 'FACTURA' ? 'RUC' : 'Personería',
            'Monto total',
            'Fecha',
            '',
          ]}
          filas={filas.length}
          cargando={lista.isLoading}
          vacio={{ titulo: filtro ? cfg.sinResultados : cfg.sinDatos, icono: FileTextIcon }}
        >
          {filas.map((p) => (
            <TableRow key={`${p.tipo}-${p.id}`}>
              <TableCell>{p.referencia}</TableCell>
              <TableCell>{TIPO[p.tipo] ?? p.tipo}</TableCell>
              <TableCell>{p.cliente}</TableCell>
              <TableCell>
                {flujo === 'GENERAL' ? `${p.tipoDocumento === 'RUC' ? 'Jurídica' : 'Natural'} · ${p.documento}` : p.documento}
              </TableCell>
              <TableCell>{soles(p.total)}</TableCell>
              <TableCell>{new Date(p.fecha).toLocaleDateString('es-PE')}</TableCell>
              <TableCell className="text-right">
                <MenuAcciones
                  etiqueta={`Acciones de ${p.referencia}`}
                  acciones={[{ etiqueta: cfg.boton, icono: ReceiptIcon, deshabilitada: !!vista || previa.isPending, alSeleccionar: () => previa.mutate(p) }]}
                />
              </TableCell>
            </TableRow>
          ))}
        </TablaDatos>
      </div>
    </div>
  );
}
