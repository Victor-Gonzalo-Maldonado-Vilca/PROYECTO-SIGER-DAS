import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { FileTextIcon, SearchIcon } from 'lucide-react';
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
 * ILA-0016 / INT-016 — Generar el comprobante de una venta de moto.
 * TBL-18 (ventas sin comprobante) · BTN-30 Generar Comprobante · vista previa · BTN-21 Emitir · MSG-54 y MSG-55.
 * El comprobante queda «Listo para emisión»; el envío a SUNAT es la ILA-0022 (pestaña Comprobantes).
 */

interface Pendiente {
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
  fecha: string;
  transaccion: { tipo: string; id: number; referencia: string };
  cliente: { tipoDocumento: string; numeroDocumento: string; nombre: string };
  items: Array<{ descripcion: string; cantidad: number; importe: number }>;
  subtotal: number;
  igv: number;
  total: number;
}

const soles = (n: number) => `S/ ${n.toFixed(2)}`;
const MSG_54 = 'No existen ventas de motos pendientes de generación de comprobante.';

export function ComprobanteVentaMoto({ alGenerar }: { alGenerar: () => void }) {
  const consultas = useQueryClient();
  const [texto, setTexto] = useState('');
  const [filtro, setFiltro] = useState('');
  const [vista, setVista] = useState<VistaPrevia | null>(null);

  const lista = useQuery({
    queryKey: ['ventas-moto', 'sin-comprobante', filtro],
    queryFn: async () => (await api.get<Pendiente[]>('/ventas-moto/sin-comprobante', { params: { q: filtro || undefined } })).data,
  });

  // BTN-30: paso 6, vista previa
  const previa = useMutation({
    mutationFn: async (id: number) => (await api.get<VistaPrevia>(`/ventas-moto/${id}/comprobante/vista-previa`)).data,
    onSuccess: (v) => setVista(v),
  });

  // BTN-21: pasos 8 a 10
  const emitir = useMutation({
    mutationFn: async (id: number) => (await api.post<{ codigo: string; mensaje: string }>(`/ventas-moto/${id}/comprobante`)).data,
    onSuccess: async (r) => {
      toast.success(r.mensaje);
      setVista(null);
      alGenerar();
      await consultas.invalidateQueries({ queryKey: ['ventas-moto'] });
      await consultas.invalidateQueries({ queryKey: ['comprobantes'] });
    },
  });

  const buscar = (e: FormEvent) => {
    e.preventDefault();
    setFiltro(texto.trim());
  };

  const filas = lista.data ?? [];
  const falla = lista.error ?? previa.error;
  const error = falla ? leerErrorApi(falla) : null;
  const errorEmision = emitir.error ? leerErrorApi(emitir.error).mensaje : null;

  return (
    <div className="flex flex-col gap-4">
      {error && <Alerta tono="error">{error.mensaje}</Alerta>}

      {vista && (
        <DialogoConfirmacion
          titulo={`Vista previa · ${vista.tipo === 'FACTURA' ? 'Factura' : 'Boleta de venta'}`}
          descripcion={`Venta ${vista.transaccion.referencia} · ${new Date(vista.fecha).toLocaleString('es-PE')} · el número oficial se asigna al enviar a SUNAT`}
          destructiva={false}
          etiquetaConfirmar="Emitir comprobante"
          etiquetaProcesando="Generando…"
          procesando={emitir.isPending}
          error={errorEmision}
          alConfirmar={() => emitir.mutate(vista.transaccion.id)}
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
          <h2 className="text-base font-semibold">Ventas sin comprobante</h2>
          <form onSubmit={buscar} className="flex flex-wrap gap-2">
            <Input aria-label="Búsqueda" className="w-64 max-w-full" placeholder="N.° de venta o cliente" value={texto} onChange={(e) => setTexto(e.target.value)} />
            <Button type="submit" variant="secondary">
              <SearchIcon data-icon="inline-start" /> Buscar
            </Button>
          </form>
        </div>
        <TablaDatos
          columnas={['N.° venta', 'Cliente', 'Documento', 'Monto total', 'Fecha', '']}
          filas={filas.length}
          cargando={lista.isLoading}
          vacio={{
            titulo: filtro ? 'No se encontraron ventas que coincidan con el criterio de búsqueda ingresado.' : MSG_54,
            icono: FileTextIcon,
          }}
        >
          {filas.map((p) => (
            <TableRow key={p.id}>
              <TableCell>{p.referencia}</TableCell>
              <TableCell>{p.cliente}</TableCell>
              <TableCell>
                {p.tipoDocumento} {p.documento}
              </TableCell>
              <TableCell>{soles(p.total)}</TableCell>
              <TableCell>{new Date(p.fecha).toLocaleDateString('es-PE')}</TableCell>
              <TableCell className="text-right">
                <MenuAcciones
                  etiqueta={`Acciones de ${p.referencia}`}
                  acciones={[{ etiqueta: 'Generar comprobante', icono: FileTextIcon, deshabilitada: !!vista || previa.isPending, alSeleccionar: () => previa.mutate(p.id) }]}
                />
              </TableCell>
            </TableRow>
          ))}
        </TablaDatos>
      </div>
    </div>
  );
}
