import { FileText, Printer, RotateCw } from 'lucide-react';
import { Campo } from '@/componentes/Campo';
import { Codigo, DosLineas } from '@/componentes/celdas';
import { DataTable, type Columna } from '@/componentes/DataTable';
import { Mensaje } from '@/componentes/Mensaje';
import { Modal } from '@/componentes/Modal';
import { PageHeader } from '@/componentes/PageHeader';
import { PageTabs } from '@/componentes/PageTabs';
import { RowActions } from '@/componentes/RowActions';
import { Acciones, TituloSeccion } from '@/componentes/Panel';
import { StatusBadge } from '@/componentes/StatusBadge';
import { Button } from '@/componentes/ui/button';
import { NativeSelect } from '@/componentes/ui/native-select';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/componentes/ui/table';
import { useCallback, useEffect, useState } from 'react';
import { api, leerErrorApi, type ErrorApi } from '../api/cliente';
import { PanelEmision, type ResultadoEmision } from '../componentes/PanelEmision';
import { PanelSinNumerar } from '../componentes/PanelSinNumerar';
import type { Usuario } from '../tipos';

/**
 * MOD-08 Gestión de Comprobantes de Pago (EDU-0005): una pestaña por pantalla.
 * INT-018 Boleta · INT-019 Factura · INT-020 Generar · INT-022 Envío SUNAT · INT-021 Pendientes.
 * Debajo, el listado de comprobantes con su estado de envío y BTN-22 Imprimir o Descargar.
 */

type Pestana = 'BOLETA' | 'FACTURA' | 'GENERAL' | 'ENVIO' | 'PENDIENTES';

const PESTANAS: ReadonlyArray<{ clave: Pestana; titulo: string }> = [
  { clave: 'BOLETA', titulo: 'Boleta' },
  { clave: 'FACTURA', titulo: 'Factura' },
  { clave: 'GENERAL', titulo: 'Generar' },
  { clave: 'ENVIO', titulo: 'Envío SUNAT' },
  { clave: 'PENDIENTES', titulo: 'Pendientes' },
];

interface FilaComprobante {
  id: number;
  numeroCompleto: string;
  fechaEmision: string;
  cliente: string;
  total: number;
  estado: 'BORRADOR' | 'LISTO' | 'GENERADO' | 'EMITIDO' | 'RECHAZADO';
  estadoEnvio: string | null;
  intentos: number;
  ultimoError: string | null;
  referenciaTransaccion: string;
}

interface Documento {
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

const soles = (n: number) => `S/ ${n.toFixed(2)}`;
const ENVIO: Record<string, string> = {
  PENDIENTE: 'Pendiente',
  EN_PROCESO: 'En proceso',
  CONFIRMADO: 'Confirmado',
  RECHAZADO: 'Rechazado',
  POR_CONCILIAR: 'Por conciliar',
  REVISION_REQUERIDA: 'Revisión requerida',
};
const REINTENTABLE = ['PENDIENTE', 'POR_CONCILIAR'];

export default function Comprobantes({ usuario }: { usuario: Usuario }) {
  const [pestana, setPestana] = useState<Pestana>('BOLETA');
  const [error, setError] = useState<ErrorApi | null>(null);
  const [comprobantes, setComprobantes] = useState<FilaComprobante[]>([]);
  const [documento, setDocumento] = useState<Documento | null>(null);
  const [modoSunat, setModoSunat] = useState<{ modo: string; modos: string[] } | null>(null);

  const cargarComprobantes = useCallback(async () => {
    setComprobantes((await api.get<FilaComprobante[]>('/comprobantes')).data);
  }, []);

  useEffect(() => {
    cargarComprobantes().catch((e) => setError(leerErrorApi(e)));
    // Solo desarrollo: panel de la SUNAT simulada (si el perfil puede verlo).
    api
      .get('/dev/sunat-simulado')
      .then((r) => setModoSunat(r.data))
      .catch(() => setModoSunat(null));
    // Refresca el estado de envío: el job puede confirmar comprobantes en segundo plano.
    const t = setInterval(() => {
      cargarComprobantes().catch(() => {});
    }, 10000);
    return () => clearInterval(t);
  }, [cargarComprobantes, usuario.id]);

  const reintentar = async (id: number) => {
    setError(null);
    try {
      await api.post(`/comprobantes/${id}/reintentar`);
    } catch (err) {
      setError(leerErrorApi(err));
    }
    await cargarComprobantes();
  };

  // BTN-22 Imprimir o Descargar
  const verDocumento = async (id: number) => {
    try {
      setDocumento((await api.get<Documento>(`/comprobantes/${id}`)).data);
    } catch (err) {
      setError(leerErrorApi(err));
    }
  };


  const cambiarModoSunat = async (modo: string) => {
    const r = await api.put('/dev/sunat-simulado', { modo });
    setModoSunat((m) => (m ? { ...m, modo: r.data.modo } : m));
  };

  const columnas: Columna<FilaComprobante>[] = [
    {
      id: 'numero',
      header: 'N.° comprobante',
      accessorFn: (c) => c.numeroCompleto,
      cell: ({ row: { original: c } }) => <DosLineas principal={<Codigo>{c.numeroCompleto}</Codigo>} secundario={new Date(c.fechaEmision).toLocaleString('es-PE')} />,
    },
    { id: 'transaccion', header: 'Transacción', accessorFn: (c) => c.referenciaTransaccion, cell: ({ row }) => <Codigo>{row.original.referenciaTransaccion}</Codigo> },
    { id: 'cliente', header: 'Cliente', accessorFn: (c) => c.cliente },
    { id: 'total', header: 'Total', accessorFn: (c) => c.total, cell: ({ row }) => soles(row.original.total), meta: { numerica: true } },
    {
      id: 'estado',
      header: 'Estado',
      accessorFn: (c) => c.estado,
      cell: ({ row: { original: c } }) => <StatusBadge estado={c.estado}>{c.estado}</StatusBadge>,
    },
    {
      id: 'envio',
      header: 'Envío SUNAT',
      accessorFn: (c) => (c.estadoEnvio ? ENVIO[c.estadoEnvio] ?? c.estadoEnvio : '—'),
      cell: ({ row: { original: c } }) => (
        <span title={c.ultimoError ?? ''}>
          {c.estadoEnvio ? ENVIO[c.estadoEnvio] ?? c.estadoEnvio : '—'}
          {c.intentos > 0 && <span className="text-muted-foreground"> ({c.intentos} int.)</span>}
        </span>
      ),
    },
    {
      id: 'acciones',
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      cell: ({ row: { original: c } }) => (
        <RowActions
          etiqueta={c.numeroCompleto}
          acciones={[
            ...(c.estado === 'EMITIDO' ? [{ etiqueta: 'Imprimir', Icono: Printer, alSeleccionar: () => void verDocumento(c.id) }] : []),
            ...(c.estadoEnvio && REINTENTABLE.includes(c.estadoEnvio)
              ? [{ etiqueta: 'Reintentar', Icono: RotateCw, alSeleccionar: () => void reintentar(c.id) }]
              : []),
          ]}
        />
      ),
    },
  ];

  return (
    <section className="flex flex-col gap-section">
      <PageHeader
        titulo="Comprobantes de pago"
        acciones={
          modoSunat && (
            <Campo etiqueta="SUNAT simulada (desarrollo)">
              <NativeSelect value={modoSunat.modo} onChange={(e) => void cambiarModoSunat(e.target.value)}>
                {modoSunat.modos.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </NativeSelect>
            </Campo>
          )
        }
      />

      <PageTabs
        etiqueta="Secciones de comprobantes"
        pestanas={PESTANAS.map((p) => ({ valor: p.clave, etiqueta: p.titulo }))}
        valor={pestana}
        alCambiar={(v) => setPestana(v as Pestana)}
      >
        <div className="flex flex-col gap-section">
          {error && (
            <Mensaje tono="error">
              {error.codigo && <strong>{error.codigo}: </strong>}
              {error.mensaje}
            </Mensaje>
          )}

          {pestana === 'BOLETA' && <PanelEmision flujo="BOLETA" alEmitir={() => void cargarComprobantes()} />}
          {pestana === 'FACTURA' && <PanelEmision flujo="FACTURA" alEmitir={() => void cargarComprobantes()} />}
          {pestana === 'GENERAL' && <PanelEmision flujo="GENERAL" alEmitir={() => void cargarComprobantes()} />}
          {pestana === 'ENVIO' && <PanelSinNumerar modo="envio" alEmitir={() => void cargarComprobantes()} />}
          {pestana === 'PENDIENTES' && <PanelSinNumerar modo="eliminar" alEmitir={() => void cargarComprobantes()} />}
        </div>
      </PageTabs>

      {/* Comprobantes y estado de envío a SUNAT */}
      <section className="flex flex-col gap-3">
        <TituloSeccion>Comprobantes</TituloSeccion>
        <DataTable columnas={columnas} datos={comprobantes} idDeFila={(c) => String(c.id)} vacio="Aún no hay comprobantes." IconoVacio={FileText} buscar="Buscar comprobante" />
      </section>

      {/* BTN-22: representación imprimible */}
      {documento && (
        <Modal
          titulo={<span className="sr-only">Comprobante {documento.numeroCompleto}</span>}
          alCerrar={() => setDocumento(null)}
          soloLectura
        >
          <article className="documento-imprimible flex flex-col gap-3 text-sm">
            <header className="flex flex-wrap justify-between gap-4">
              <div>
                <strong>{documento.emisor.razonSocial}</strong>
                <p data-slot="texto">{documento.emisor.direccionFiscal}</p>
              </div>
              <div className="border-2 border-foreground px-4 py-2 text-center">
                <p data-slot="texto">RUC {documento.emisor.ruc}</p>
                <p data-slot="texto">
                  <strong>{documento.tipo === 'FACTURA' ? 'FACTURA ELECTRÓNICA' : 'BOLETA DE VENTA ELECTRÓNICA'}</strong>
                </p>
                <p data-slot="texto">{documento.numeroCompleto}</p>
              </div>
            </header>
            <p data-slot="texto">
              <strong>Fecha de emisión:</strong> {new Date(documento.fechaEmision).toLocaleString('es-PE')}
            </p>
            <p data-slot="texto">
              <strong>Cliente:</strong> {documento.cliente.nombre} — {documento.cliente.tipoDocumento}{' '}
              {documento.cliente.numeroDocumento}
            </p>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-right">Cant.</TableHead>
                  <TableHead>Descripción</TableHead>
                  <TableHead className="text-right">Importe</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {documento.items.map((i, k) => (
                  <TableRow key={k}>
                    <TableCell className="text-right">{i.cantidad}</TableCell>
                    <TableCell className="whitespace-normal">{i.descripcion}</TableCell>
                    <TableCell className="text-right">{soles(i.importe)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell colSpan={2}>Op. gravada</TableCell>
                  <TableCell className="text-right">{soles(documento.subtotal)}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell colSpan={2}>IGV (18 %)</TableCell>
                  <TableCell className="text-right">{soles(documento.igv)}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell colSpan={2} className="font-semibold">Importe total</TableCell>
                  <TableCell className="text-right font-semibold">{soles(documento.total)}</TableCell>
                </TableRow>
              </TableFooter>
            </Table>
            <p data-slot="texto" className="text-muted-foreground">
              {documento.descripcionRespuesta} {documento.codigoRespuesta && `(código ${documento.codigoRespuesta})`}
            </p>
          </article>
          <Acciones className="no-imprimir">
            <Button type="button" variant="outline" onClick={() => setDocumento(null)}>
              Cerrar
            </Button>
            <Button type="button" onClick={() => window.print()}>Imprimir / Guardar PDF</Button>
          </Acciones>
        </Modal>
      )}
    </section>
  );
}
