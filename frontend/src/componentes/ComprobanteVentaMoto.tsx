import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { DataTable, type Columna } from '@/componentes/DataTable';
import { Mensaje } from '@/componentes/Mensaje';
import { Codigo, DosLineas } from '@/componentes/celdas';
import { FormSheet } from '@/componentes/SidePanel';
import { Receipt } from 'lucide-react';
import { Button } from '@/componentes/ui/button';
import { Input } from '@/componentes/ui/input';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/componentes/ui/table';
import { api, leerErrorApi } from '../api/cliente';
import { importe } from '@/lib/formato';

/**
 * ILA-0016 / INT-016 — Generar el comprobante de una venta de moto.
 * TBL-18 (ventas sin comprobante), BTN-30 Generar Comprobante, vista previa en panel lateral, BTN-21 Emitir, MSG-54 y MSG-55.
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

const soles = (n: number) => `S/ ${importe(n)}`;
const MSG_54 = 'No existen ventas de motos pendientes de generación de comprobante.'; // MSG-54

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

  const columnas: Columna<Pendiente>[] = [
    { id: 'referencia', header: 'N.° venta', accessorFn: (p) => p.referencia, cell: ({ row }) => <Codigo>{row.original.referencia}</Codigo> },
    {
      id: 'cliente',
      header: 'Cliente',
      accessorFn: (p) => p.cliente,
      cell: ({ row: { original: p } }) => <DosLineas principal={p.cliente} secundario={`${p.tipoDocumento} ${p.documento}`} />,
    },
    { id: 'total', header: 'Monto total', accessorFn: (p) => p.total, cell: ({ row }) => soles(row.original.total), meta: { numerica: true } },
    { id: 'fecha', header: 'Fecha', accessorFn: (p) => p.fecha, cell: ({ row }) => new Date(row.original.fecha).toLocaleDateString('es-PE') },
    {
      id: 'acciones',
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex justify-end">
          <Button type="button" variant="outline" size="sm" disabled={!!vista || previa.isPending} onClick={() => previa.mutate(row.original.id)}>
            Generar comprobante
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
      {aviso && (
        <Mensaje tono="exito">
          <strong>{aviso.codigo}: </strong>
          {aviso.mensaje}
        </Mensaje>
      )}
      {error && (
        <Mensaje tono="error">
          {error.codigo && <strong>{error.codigo}: </strong>}
          {error.mensaje}
        </Mensaje>
      )}

      <FormSheet
        abierto={!!vista}
        ancho="lg"
        titulo={vista?.tipo === 'FACTURA' ? 'Vista previa de factura' : 'Vista previa de boleta de venta'}
        descripcion={vista && `Venta ${vista.transaccion.referencia}, ${new Date(vista.fecha).toLocaleString('es-PE')}. El número oficial se asigna al enviar a SUNAT.`}
        alCerrar={() => setVista(null)}
        alEnviar={() => vista && emitir.mutate(vista.transaccion.id)}
        etiquetaEnviar="Emitir comprobante"
        etiquetaOcupado="Generando…"
        ocupado={emitir.isPending}
      >
        {vista && (
          <>
            <p data-slot="texto" className="text-sm">
              <strong>Cliente:</strong> {vista.cliente.nombre}, {vista.cliente.tipoDocumento} {vista.cliente.numeroDocumento}
            </p>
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
          </>
        )}
      </FormSheet>

      <DataTable
        columnas={columnas}
        datos={filas}
        idDeFila={(p) => String(p.id)}
        cargando={lista.isLoading}
        IconoVacio={Receipt}
        herramientas={
          <form onSubmit={buscar} className="flex flex-wrap items-center gap-2">
            <Input className="w-64" aria-label="Búsqueda" placeholder="N.° de venta o cliente" value={texto} onChange={(e) => setTexto(e.target.value)} />
            <Button type="submit" variant="outline">
              Buscar
            </Button>
          </form>
        }
        vacio={filtro ? 'No se encontraron ventas que coincidan con el criterio de búsqueda ingresado.' : MSG_54}
      />
    </>
  );
}
