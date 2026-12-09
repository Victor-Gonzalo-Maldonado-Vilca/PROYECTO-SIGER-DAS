import { useCallback, useEffect, useState } from 'react';
import { PrinterIcon, ReceiptIcon, RefreshCwIcon } from 'lucide-react';
import { api, leerErrorApi, type ErrorApi } from '../api/cliente';
import { Alerta } from '@/componentes/Alerta';
import { Dialogo } from '@/componentes/Dialogo';
import { EncabezadoPagina } from '@/componentes/EncabezadoPagina';
import { EtiquetaEstado, type Tono } from '@/componentes/EtiquetaEstado';
import { TablaDatos } from '@/componentes/TablaDatos';
import { Button } from '@/componentes/ui/button';
import { Label } from '@/componentes/ui/label';
import { NativeSelect } from '@/componentes/ui/native-select';
import { Tabs, TabsList, TabsTrigger } from '@/componentes/ui/tabs';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/componentes/ui/table';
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
// Borrador gris, listo y generado esperan envío (amarillo), emitido verde y rechazado rojo (DESIGN.md §8).
const TONO_COMPROBANTE: Record<FilaComprobante['estado'], Tono> = {
  BORRADOR: 'gris',
  LISTO: 'amarillo',
  GENERADO: 'amarillo',
  EMITIDO: 'verde',
  RECHAZADO: 'rojo',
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

  return (
    <section className="flex flex-col gap-6">
      <EncabezadoPagina
        icono={ReceiptIcon}
        titulo="Comprobantes de pago"
        acciones={
          modoSunat && (
            <div className="flex items-center gap-2">
              <Label htmlFor="sunat-simulada" className="whitespace-nowrap">
                SUNAT simulada (desarrollo)
              </Label>
              <NativeSelect id="sunat-simulada" className="w-44" value={modoSunat.modo} onChange={(e) => void cambiarModoSunat(e.target.value)}>
                {modoSunat.modos.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </NativeSelect>
            </div>
          )
        }
      />

      <Tabs value={pestana} onValueChange={(v) => setPestana(v as Pestana)}>
        <TabsList>
          {PESTANAS.map((p) => (
            <TabsTrigger key={p.clave} value={p.clave}>
              {p.titulo}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {error && (
        <Alerta tono="error">
          {error.codigo && <strong>{error.codigo}: </strong>}
          {error.mensaje}
        </Alerta>
      )}

      {pestana === 'BOLETA' && <PanelEmision flujo="BOLETA" alEmitir={() => void cargarComprobantes()} />}
      {pestana === 'FACTURA' && <PanelEmision flujo="FACTURA" alEmitir={() => void cargarComprobantes()} />}
      {pestana === 'GENERAL' && <PanelEmision flujo="GENERAL" alEmitir={() => void cargarComprobantes()} />}
      {pestana === 'ENVIO' && <PanelSinNumerar modo="envio" alEmitir={() => void cargarComprobantes()} />}
      {pestana === 'PENDIENTES' && <PanelSinNumerar modo="eliminar" alEmitir={() => void cargarComprobantes()} />}

      {/* Comprobantes y estado de envío a SUNAT */}
      <div className="flex flex-col gap-3">
        <h2 className="text-base font-semibold">Comprobantes</h2>
        <TablaDatos
          columnas={['N.° comprobante', 'Fecha', 'Transacción', 'Cliente', 'Total', 'Estado', 'Envío SUNAT', '']}
          filas={comprobantes.length}
          vacio={{ titulo: 'Aún no hay comprobantes.', icono: ReceiptIcon }}
        >
          {comprobantes.map((c) => (
            <TableRow key={c.id}>
              <TableCell>{c.numeroCompleto}</TableCell>
              <TableCell>{new Date(c.fechaEmision).toLocaleString('es-PE')}</TableCell>
              <TableCell>{c.referenciaTransaccion}</TableCell>
              <TableCell>{c.cliente}</TableCell>
              <TableCell>{soles(c.total)}</TableCell>
              <TableCell>
                <EtiquetaEstado tono={TONO_COMPROBANTE[c.estado]} punto>
                  {c.estado}
                </EtiquetaEstado>
              </TableCell>
              <TableCell title={c.ultimoError ?? ''}>
                {c.estadoEnvio ? ENVIO[c.estadoEnvio] ?? c.estadoEnvio : '—'}
                {c.intentos > 0 && <span className="text-muted-foreground"> · {c.intentos} int.</span>}
              </TableCell>
              <TableCell>
                <div className="flex items-center justify-end gap-1">
                  {c.estado === 'EMITIDO' && (
                    <Button variant="secondary" size="sm" onClick={() => void verDocumento(c.id)}>
                      <PrinterIcon /> Imprimir
                    </Button>
                  )}
                  {c.estadoEnvio && REINTENTABLE.includes(c.estadoEnvio) && (
                    <Button variant="secondary" size="sm" onClick={() => void reintentar(c.id)}>
                      <RefreshCwIcon /> Reintentar
                    </Button>
                  )}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TablaDatos>
      </div>

      {/* BTN-22: representación imprimible */}
      {documento && (
        <Dialogo
          titulo={documento.tipo === 'FACTURA' ? 'Factura electrónica' : 'Boleta de venta electrónica'}
          ancho="amplio"
          alCerrar={() => setDocumento(null)}
          pie={
            <div className="no-imprimir flex flex-wrap justify-end gap-2">
              <Button variant="secondary" onClick={() => setDocumento(null)}>
                Cerrar
              </Button>
              <Button onClick={() => window.print()}>Imprimir / Guardar PDF</Button>
            </div>
          }
        >
          <article className="documento-imprimible flex flex-col gap-3 text-sm">
            <header className="flex flex-wrap justify-between gap-4">
              <div className="flex flex-col gap-1">
                <strong>{documento.emisor.razonSocial}</strong>
                <p>{documento.emisor.direccionFiscal}</p>
              </div>
              <div className="flex flex-col gap-1 border-2 border-foreground px-4 py-2 text-center">
                <p>RUC {documento.emisor.ruc}</p>
                <p>
                  <strong>{documento.tipo === 'FACTURA' ? 'FACTURA ELECTRÓNICA' : 'BOLETA DE VENTA ELECTRÓNICA'}</strong>
                </p>
                <p>{documento.numeroCompleto}</p>
              </div>
            </header>
            <p>
              <strong>Fecha de emisión:</strong> {new Date(documento.fechaEmision).toLocaleString('es-PE')}
            </p>
            <p>
              <strong>Cliente:</strong> {documento.cliente.nombre} — {documento.cliente.tipoDocumento}{' '}
              {documento.cliente.numeroDocumento}
            </p>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Cant.</TableHead>
                  <TableHead>Descripción</TableHead>
                  <TableHead className="text-right">Importe</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {documento.items.map((i, k) => (
                  <TableRow key={k}>
                    <TableCell>{i.cantidad}</TableCell>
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
                  <TableHead colSpan={2} className="text-sm text-foreground">
                    Importe total
                  </TableHead>
                  <TableHead className="text-right text-sm text-foreground">{soles(documento.total)}</TableHead>
                </TableRow>
              </TableFooter>
            </Table>
            <p className="text-muted-foreground">
              {documento.descripcionRespuesta} {documento.codigoRespuesta && `(código ${documento.codigoRespuesta})`}
            </p>
          </article>
        </Dialogo>
      )}
    </section>
  );
}
