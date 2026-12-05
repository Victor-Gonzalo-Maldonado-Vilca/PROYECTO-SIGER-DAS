import { FileClock, Search, Trash2 } from 'lucide-react';
import { Codigo, DosLineas } from '@/componentes/celdas';
import { ConfirmDialog } from '@/componentes/ConfirmDialog';
import { DataTable, type Columna } from '@/componentes/DataTable';
import { Mensaje } from '@/componentes/Mensaje';
import { TituloSeccion } from '@/componentes/Panel';
import { RowActions } from '@/componentes/RowActions';
import { DetailList, DetailSheet } from '@/componentes/SidePanel';
import { Button } from '@/componentes/ui/button';
import { Input } from '@/componentes/ui/input';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api, leerErrorApi } from '../api/cliente';
import type { ResultadoEmision } from './PanelEmision';
import { importe } from '@/lib/formato';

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

const soles = (n: number) => `S/ ${importe(n)}`;
const NOMBRE_TIPO = { BOLETA: 'Boleta', FACTURA: 'Factura' } as const;

const TEXTOS = {
  envio: {
    titulo: 'Comprobantes listos para emisión',
    sinDatos: 'No existen comprobantes listos para envío a la plataforma de la SUNAT.', // MSG-71
    sinResultados: 'No se encontraron comprobantes que coincidan con el criterio de búsqueda ingresado.', // MSG-72
  },
  eliminar: {
    titulo: 'Comprobantes pendientes o en borrador',
    sinDatos: 'No existen comprobantes en estado Pendiente o Borrador disponibles para eliminación.', // MSG-67
    sinResultados: 'No se encontraron comprobantes que coincidan con el criterio de búsqueda ingresado.', // MSG-68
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
  const [aviso, setAviso] = useState<{ ok: boolean; codigo?: string; mensaje: string } | null>(null);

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
      setAviso(null);
      setVistaEnvio(v);
    },
  });
  // BTN-34 Confirmar Envío a SUNAT
  const enviar = useMutation({
    mutationFn: async (id: number) => (await api.post<ResultadoEmision>(`/comprobantes/${id}/enviar`)).data,
    onSuccess: async (r) => {
      setAviso({ ok: r.emitido, codigo: r.codigo, mensaje: r.mensaje });
      setVistaEnvio(null);
      alEmitir(r);
      await refrescar();
    },
  });
  // BTN-04 Eliminar: datos de LBL-14 en el modal
  const prepararEliminacion = useMutation({
    mutationFn: async (id: number) => (await api.get<DatosEliminacion>(`/comprobantes/${id}/eliminacion`)).data,
    onSuccess: (d) => {
      setAviso(null);
      setAEliminar(d);
    },
  });
  // BTN-32 Confirmar Eliminación
  const eliminar = useMutation({
    mutationFn: async (id: number) => (await api.delete<{ codigo: string; mensaje: string }>(`/comprobantes/${id}`)).data,
    onSuccess: async (r) => {
      setAviso({ ok: true, codigo: r.codigo, mensaje: r.mensaje });
      setAEliminar(null);
      await refrescar();
    },
    // MSG-69 se muestra dentro del modal y la lista se actualiza.
    onError: () => void refrescar(),
  });

  const buscar = (e: FormEvent) => {
    e.preventDefault();
    setFiltro(texto.trim());
  };

  const filas = lista.data ?? [];
  const falla = lista.error ?? prepararEnvio.error ?? enviar.error ?? prepararEliminacion.error;
  const error = falla ? leerErrorApi(falla) : null;
  const ocupado = prepararEnvio.isPending || prepararEliminacion.isPending;

  const columnas: Columna<Fila>[] = [
    {
      id: 'numero',
      header: 'N.° comprobante',
      accessorFn: (c) => c.numeroInterno,
      cell: ({ row: { original: c } }) => <DosLineas principal={<Codigo>{c.numeroInterno}</Codigo>} secundario={NOMBRE_TIPO[c.tipo]} />,
    },
    { id: 'transaccion', header: 'Transacción', accessorFn: (c) => c.referenciaTransaccion, cell: ({ row }) => <Codigo>{row.original.referenciaTransaccion}</Codigo> },
    { id: 'cliente', header: 'Cliente', accessorFn: (c) => c.cliente },
    { id: 'total', header: 'Monto total', accessorFn: (c) => c.total, cell: ({ row }) => soles(row.original.total), meta: { numerica: true } },
    {
      id: 'fecha',
      header: modo === 'envio' ? 'Fecha de generación' : 'Fecha de creación',
      accessorFn: (c) => c.fecha,
      cell: ({ row }) => new Date(row.original.fecha).toLocaleDateString('es-PE'),
    },
    {
      id: 'acciones',
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      cell: ({ row: { original: c } }) =>
        modo === 'envio' ? (
          <div className="flex justify-end">
            <Button type="button" variant="outline" size="sm" disabled={ocupado || !!vistaEnvio} onClick={() => prepararEnvio.mutate(c.id)}>
              Enviar a SUNAT
            </Button>
          </div>
        ) : (
          <RowActions
            etiqueta={c.numeroInterno}
            acciones={[{ etiqueta: 'Eliminar', Icono: Trash2, destructiva: true, deshabilitada: ocupado, alSeleccionar: () => prepararEliminacion.mutate(c.id) }]}
          />
        ),
    },
  ];

  return (
    <>
      {aviso && (
        <Mensaje tono={aviso.ok ? 'exito' : 'error'}>
          {aviso.codigo && <strong>{aviso.codigo}: </strong>}
          {aviso.mensaje}
        </Mensaje>
      )}
      {error && (
        <Mensaje tono="error">
          {error.codigo && <strong>{error.codigo}: </strong>}
          {error.mensaje}
        </Mensaje>
      )}

      <section className="flex flex-col gap-3">
        <TituloSeccion>{textos.titulo}</TituloSeccion>
        <DataTable
          columnas={columnas}
          datos={filas}
          idDeFila={(c) => String(c.id)}
          cargando={lista.isLoading}
          vacio={filtro ? textos.sinResultados : textos.sinDatos}
          IconoVacio={FileClock}
          herramientas={
            <form onSubmit={buscar} className="flex w-full gap-2 sm:w-auto">
              <Input aria-label="Búsqueda" placeholder="N.° de comprobante o cliente" value={texto} onChange={(e) => setTexto(e.target.value)} className="sm:w-80" />
              <Button type="submit" variant="outline">
                <Search data-icon="inline-start" aria-hidden="true" />
                Buscar
              </Button>
            </form>
          }
        />
      </section>

      <DetailSheet
        abierto={!!vistaEnvio}
        titulo="Confirmar envío a SUNAT"
        alCerrar={() => { if (!enviar.isPending) setVistaEnvio(null); }}
        acciones={
          vistaEnvio && (
            <>
              <Button type="button" variant="outline" onClick={() => setVistaEnvio(null)} disabled={enviar.isPending}>
                Cancelar
              </Button>
              <Button type="button" onClick={() => enviar.mutate(vistaEnvio.id)} disabled={enviar.isPending}>
                {enviar.isPending ? 'Enviando a SUNAT…' : 'Confirmar envío a SUNAT'}
              </Button>
            </>
          )
        }
      >
        {vistaEnvio && (
          <DetailList
            datos={[
              { etiqueta: 'Tipo', valor: NOMBRE_TIPO[vistaEnvio.tipo] },
              { etiqueta: 'N.° interno', valor: <Codigo>{vistaEnvio.numeroCompleto}</Codigo> },
              { etiqueta: 'Cliente', valor: `${vistaEnvio.cliente.nombre}, ${vistaEnvio.cliente.tipoDocumento} ${vistaEnvio.cliente.numeroDocumento}` },
              {
                etiqueta: 'Monto total',
                valor: (
                  <>
                    {soles(vistaEnvio.total)}
                    {vistaEnvio.tipo === 'FACTURA' && <span className="text-muted-foreground"> (IGV {soles(vistaEnvio.igv)} incluido)</span>}
                  </>
                ),
              },
            ]}
          />
        )}
      </DetailSheet>

      <ConfirmDialog
        abierto={!!aEliminar}
        titulo="Eliminar comprobante"
        descripcion={
          aEliminar && (
            <>
              {NOMBRE_TIPO[aEliminar.tipo as 'BOLETA' | 'FACTURA']} {aEliminar.numeroInterno}, {aEliminar.cliente}
            </>
          )
        }
        textoConfirmar={eliminar.error ? 'Cerrar' : 'Confirmar eliminación'}
        textoOcupado="Eliminando…"
        ocupado={eliminar.isPending}
        destructivo={!eliminar.error}
        alConfirmar={() => (eliminar.error || !aEliminar ? setAEliminar(null) : eliminar.mutate(aEliminar.id))}
        alCancelar={() => setAEliminar(null)}
      >
        {eliminar.error && <Mensaje tono="error">{leerErrorApi(eliminar.error).mensaje}</Mensaje>}
      </ConfirmDialog>
    </>
  );
}
