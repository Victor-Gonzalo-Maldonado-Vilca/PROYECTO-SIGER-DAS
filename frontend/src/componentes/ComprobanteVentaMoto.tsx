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
const MSG_54 = 'MSG-54: No existen ventas de motos pendientes de generación de comprobante.';

export function ComprobanteVentaMoto({ alGenerar }: { alGenerar: () => void }) {
  const consultas = useQueryClient();
  const [texto, setTexto] = useState('');
  const [filtro, setFiltro] = useState('');
  const [vista, setVista] = useState<VistaPrevia | null>(null);
  const [aviso, setAviso] = useState<{ codigo: string; mensaje: string } | null>(null);

  const lista = useQuery({
    queryKey: ['ventas-moto', 'sin-comprobante', filtro],
    queryFn: async () => (await api.get<Pendiente[]>('/ventas-moto/sin-comprobante', { params: { q: filtro || undefined } })).data,
  });

  // BTN-30: paso 6, vista previa
  const previa = useMutation({
    mutationFn: async (id: number) => (await api.get<VistaPrevia>(`/ventas-moto/${id}/comprobante/vista-previa`)).data,
    onSuccess: (v) => {
      setAviso(null);
      setVista(v);
    },
  });

  // BTN-21: pasos 8 a 10
  const emitir = useMutation({
    mutationFn: async (id: number) => (await api.post<{ codigo: string; mensaje: string }>(`/ventas-moto/${id}/comprobante`)).data,
    onSuccess: async (r) => {
      setAviso({ codigo: r.codigo, mensaje: r.mensaje });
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
  const falla = lista.error ?? previa.error ?? emitir.error;
  const error = falla ? leerErrorApi(falla) : null;

  return (
    <div className="flex flex-col gap-4">
      {aviso && (
        <Alerta tono="exito">
          <strong>{aviso.codigo}: </strong>
          {aviso.mensaje}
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
              Venta {vista.transaccion.referencia} · {new Date(vista.fecha).toLocaleString('es-PE')} · el número oficial se asigna al enviar a SUNAT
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
              <Button onClick={() => emitir.mutate(vista.transaccion.id)} disabled={emitir.isPending}>
                {emitir.isPending && <Spinner />}
                {emitir.isPending ? 'Generando…' : 'Emitir comprobante'}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold">Ventas sin comprobante</h2>
          <form onSubmit={buscar} className="flex flex-wrap gap-2">
            <Input aria-label="Búsqueda" className="w-64 max-w-full" placeholder="N.° de venta o cliente" value={texto} onChange={(e) => setTexto(e.target.value)} />
            <Button type="submit" variant="secondary">
              <SearchIcon /> Buscar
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
                <Button variant="secondary" size="sm" disabled={!!vista || previa.isPending} onClick={() => previa.mutate(p.id)}>
                  Generar comprobante
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TablaDatos>
      </div>
    </div>
  );
}
