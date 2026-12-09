import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { FileTextIcon, SearchIcon, SendIcon, Trash2Icon } from 'lucide-react';
import { toast } from 'sonner';
import { api, leerErrorApi } from '../api/cliente';
import { Alerta } from '@/componentes/Alerta';
import { DialogoConfirmacion } from '@/componentes/DialogoConfirmacion';
import { MenuAcciones } from '@/componentes/MenuAcciones';
import { TablaDatos } from '@/componentes/TablaDatos';
import { Button } from '@/componentes/ui/button';
import { Input } from '@/componentes/ui/input';
import { TableCell, TableRow } from '@/componentes/ui/table';
import type { ResultadoEmision } from './PanelEmision';

/**
 * INT-022 Envío directo a SUNAT (TBL-23, BTN-33, BTN-34) e INT-021 Eliminación de comprobante
 * pendiente (TBL-22, BTN-04, MOD-04, LBL-14, BTN-32). MSG-61, MSG-67 a MSG-73.
 */

interface Fila {
  id: number;
  numeroInterno: string;
  tipo: 'BOLETA' | 'FACTURA';
  cliente: string;
  total: number;
  fecha: string;
  estado: 'BORRADOR' | 'LISTO';
  referenciaTransaccion: string;
}

interface VistaEnvio {
  id: number;
  tipo: 'BOLETA' | 'FACTURA';
  numeroCompleto: string;
  cliente: { tipoDocumento: string; numeroDocumento: string; nombre: string };
  subtotal: number;
  igv: number;
  total: number;
}

interface DatosEliminacion {
  id: number;
  tipo: string;
  numeroInterno: string;
  cliente: string;
}

const soles = (n: number) => `S/ ${n.toFixed(2)}`;
const NOMBRE_TIPO = { BOLETA: 'Boleta', FACTURA: 'Factura' } as const;

const TEXTOS = {
  envio: {
    titulo: 'Comprobantes listos para emisión',
    sinDatos: 'No existen comprobantes listos para envío a la plataforma de la SUNAT.',
    sinResultados: 'No se encontraron comprobantes que coincidan con el criterio de búsqueda ingresado.',
  },
  eliminar: {
    titulo: 'Comprobantes pendientes o en borrador',
    sinDatos: 'No existen comprobantes en estado Pendiente o Borrador disponibles para eliminación.',
    sinResultados: 'No se encontraron comprobantes que coincidan con el criterio de búsqueda ingresado.',
  },
} as const;

interface Props {
  modo: 'envio' | 'eliminar';
  alEmitir: (r: ResultadoEmision) => void;
}

export function PanelSinNumerar({ modo, alEmitir }: Props) {
  const textos = TEXTOS[modo];
  const consultas = useQueryClient();
  const [texto, setTexto] = useState('');
  const [filtro, setFiltro] = useState('');
  const [vistaEnvio, setVistaEnvio] = useState<VistaEnvio | null>(null);
  const [aEliminar, setAEliminar] = useState<DatosEliminacion | null>(null);
  // Solo se guarda el envío rechazado: los éxitos se avisan con un toast.
  const [rechazo, setRechazo] = useState<string | null>(null);

  const lista = useQuery({
    queryKey: ['comprobantes', 'sin-numerar', modo, filtro],
    queryFn: async () =>
      (await api.get<Fila[]>('/comprobantes/sin-numerar', { params: { solo: modo === 'envio' ? 'listos' : undefined, q: filtro || undefined } })).data,
  });
  const refrescar = () => consultas.invalidateQueries({ queryKey: ['comprobantes'] });

  // BTN-33 Enviar a SUNAT: vista de confirmación
  const prepararEnvio = useMutation({
    mutationFn: async (id: number) => (await api.get<VistaEnvio>(`/comprobantes/${id}/vista-envio`)).data,
    onSuccess: (v) => {
      setRechazo(null);
      setVistaEnvio(v);
    },
  });
  // BTN-34 Confirmar Envío a SUNAT
  const enviar = useMutation({
    mutationFn: async (id: number) => (await api.post<ResultadoEmision>(`/comprobantes/${id}/enviar`)).data,
    onSuccess: async (r) => {
      if (r.emitido) toast.success(r.mensaje);
      else setRechazo(r.mensaje);
      setVistaEnvio(null);
      alEmitir(r);
      await refrescar();
    },
  });
  // BTN-04 Eliminar: datos de LBL-14 en el modal
  const prepararEliminacion = useMutation({
    mutationFn: async (id: number) => (await api.get<DatosEliminacion>(`/comprobantes/${id}/eliminacion`)).data,
    onSuccess: (d) => {
      setRechazo(null);
      setAEliminar(d);
    },
  });
  // BTN-32 Confirmar Eliminación
  const eliminar = useMutation({
    mutationFn: async (id: number) => (await api.delete<{ codigo: string; mensaje: string }>(`/comprobantes/${id}`)).data,
    onSuccess: async (r) => {
      toast.success(r.mensaje);
      setAEliminar(null);
      await refrescar();
    },
    // El error se muestra dentro del diálogo y la lista se actualiza.
    onError: () => void refrescar(),
  });

  const buscar = (e: FormEvent) => {
    e.preventDefault();
    setFiltro(texto.trim());
  };

  const filas = lista.data ?? [];
  const falla = lista.error ?? prepararEnvio.error ?? prepararEliminacion.error;
  const error = falla ? leerErrorApi(falla) : null;
  const errorEnvio = enviar.error ? leerErrorApi(enviar.error).mensaje : null;
  const errorEliminacion = eliminar.error ? leerErrorApi(eliminar.error).mensaje : null;
  const ocupado = prepararEnvio.isPending || prepararEliminacion.isPending;

  return (
    <div className="flex flex-col gap-4">
      {rechazo && <Alerta tono="error">{rechazo}</Alerta>}
      {error && <Alerta tono="error">{error.mensaje}</Alerta>}

      {vistaEnvio && (
        <DialogoConfirmacion
          titulo="Confirmar envío a SUNAT"
          destructiva={false}
          etiquetaConfirmar="Confirmar envío a SUNAT"
          etiquetaProcesando="Enviando a SUNAT…"
          procesando={enviar.isPending}
          error={errorEnvio}
          alConfirmar={() => enviar.mutate(vistaEnvio.id)}
          alCerrar={() => {
            enviar.reset();
            setVistaEnvio(null);
          }}
        >
          <div className="flex flex-col gap-3 text-sm">
            <p>
              <strong>Tipo:</strong> {NOMBRE_TIPO[vistaEnvio.tipo]} · <strong>N.° interno:</strong> {vistaEnvio.numeroCompleto}
            </p>
            <p>
              <strong>Cliente:</strong> {vistaEnvio.cliente.nombre} — {vistaEnvio.cliente.tipoDocumento} {vistaEnvio.cliente.numeroDocumento}
            </p>
            <p>
              <strong>Monto total:</strong> {soles(vistaEnvio.total)}
              {vistaEnvio.tipo === 'FACTURA' && <span className="text-muted-foreground"> (IGV {soles(vistaEnvio.igv)} incluido)</span>}
            </p>
          </div>
        </DialogoConfirmacion>
      )}

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold">{textos.titulo}</h2>
          <form onSubmit={buscar} className="flex flex-wrap gap-2">
            <Input
              aria-label="Búsqueda"
              className="w-72 max-w-full"
              placeholder="N.° de comprobante o cliente"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
            />
            <Button type="submit" variant="secondary">
              <SearchIcon data-icon="inline-start" /> Buscar
            </Button>
          </form>
        </div>
        <TablaDatos
          columnas={[
            'N.° comprobante',
            'Tipo',
            'Transacción',
            'Cliente',
            'Monto total',
            modo === 'envio' ? 'Fecha de generación' : 'Fecha de creación',
            '',
          ]}
          filas={filas.length}
          cargando={lista.isLoading}
          vacio={{ titulo: filtro ? textos.sinResultados : textos.sinDatos, icono: FileTextIcon }}
        >
          {filas.map((c) => (
            <TableRow key={c.id}>
              <TableCell>{c.numeroInterno}</TableCell>
              <TableCell>{NOMBRE_TIPO[c.tipo]}</TableCell>
              <TableCell>{c.referenciaTransaccion}</TableCell>
              <TableCell>{c.cliente}</TableCell>
              <TableCell>{soles(c.total)}</TableCell>
              <TableCell>{new Date(c.fecha).toLocaleDateString('es-PE')}</TableCell>
              <TableCell className="text-right">
                <MenuAcciones
                  etiqueta={`Acciones de ${c.numeroInterno}`}
                  acciones={
                    modo === 'envio'
                      ? [{ etiqueta: 'Enviar a SUNAT', icono: SendIcon, deshabilitada: ocupado || !!vistaEnvio, alSeleccionar: () => prepararEnvio.mutate(c.id) }]
                      : [{ etiqueta: 'Eliminar', icono: Trash2Icon, destructiva: true, deshabilitada: ocupado, alSeleccionar: () => prepararEliminacion.mutate(c.id) }]
                  }
                />
              </TableCell>
            </TableRow>
          ))}
        </TablaDatos>
      </div>

      {aEliminar && (
        <DialogoConfirmacion
          titulo="Eliminar comprobante"
          descripcion={`${NOMBRE_TIPO[aEliminar.tipo as 'BOLETA' | 'FACTURA']} ${aEliminar.numeroInterno} · ${aEliminar.cliente}`}
          etiquetaConfirmar="Confirmar eliminación"
          procesando={eliminar.isPending}
          error={errorEliminacion}
          alConfirmar={() => eliminar.mutate(aEliminar.id)}
          alCerrar={() => {
            eliminar.reset();
            setAEliminar(null);
          }}
        />
      )}
    </div>
  );
}
