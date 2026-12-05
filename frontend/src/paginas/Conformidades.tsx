import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef, useState, type FormEvent } from 'react';
import { Campo, REJILLA } from '@/componentes/Campo';
import { Mensaje } from '@/componentes/Mensaje';
import { PageHeader } from '@/componentes/PageHeader';
import { Acciones, SUPERFICIE } from '@/componentes/Panel';
import { Button } from '@/componentes/ui/button';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/componentes/ui/table';
import { api, leerErrorApi, type ErrorApi } from '../api/cliente';
import { MensajeError, Sutil, TituloBloque } from '../componentes/TallerComunes';
import HistorialConformidades from './HistorialConformidades';
import { PanelFirma, type PanelFirmaRef } from '../componentes/PanelFirma';

/**
 * INT-075 — Registro de Conformidad de Servicio (ILA-0075, EDU-0019).
 * SEL-04 órdenes aptas · TBL-05 cliente · TBL-06 vehículo · TBL-07 servicios
 * · PAD-01 firma · BTN-01 Guardar · BTN-02 Cancelar · LBL-01 / LBL-02.
 */

interface OrdenApta {
  id: number;
  nroOrden: string;
  estado: string;
  placa: string | null;
  cliente: string;
}

interface Resumen {
  orden: { id: number; nroOrden: string; estado: string; tipoServicio: string; descripcion: string };
  cliente: { tipoDocumento: string; numeroDocumento: string; nombre: string; telefono: string | null };
  vehiculo: { placa: string | null; marca: string; modelo: string; anio: number; color: string };
  servicios: Array<{ tipoItem: string; descripcion: string; cantidad: number; subtotal: number }>;
  precioTotal: number;
}

const soles = (n: number) => `S/ ${n.toFixed(2)}`;
const ESTADO: Record<string, string> = { EN_PROCESO: 'En proceso', POR_ENTREGAR: 'Por entregar' };

export default function Conformidades() {
  const [ordenId, setOrdenId] = useState('');
  const [kilometraje, setKilometraje] = useState('');
  const [tieneFirma, setTieneFirma] = useState(false);
  const firma = useRef<PanelFirmaRef>(null);
  const [exito, setExito] = useState<string | null>(null);
  const consultas = useQueryClient();

  const listaAptas = useQuery({
    queryKey: ['conformidades', 'ordenes-aptas'],
    queryFn: async () => (await api.get<OrdenApta[]>('/conformidades/ordenes-aptas')).data,
  });
  // Pasos 4 y 5: al seleccionar la orden se cargan TBL-05/06/07 en solo lectura.
  const detalle = useQuery({
    queryKey: ['conformidades', 'resumen', ordenId],
    queryFn: async () => (await api.get<Resumen>(`/conformidades/ordenes/${ordenId}`)).data,
    enabled: ordenId !== '',
    gcTime: 0,
  });

  const aptas = listaAptas.data ?? [];
  const resumen = detalle.data ?? null;

  const limpiarFormulario = () => {
    setOrdenId('');
    setKilometraje('');
    firma.current?.limpiar();
  };

  // BTN-01
  const registro = useMutation({
    mutationFn: async (datos: { ordenId?: number; kilometraje?: number; firma?: string }) =>
      (await api.post<{ mensaje: string; nroConformidad: string }>('/conformidades', datos)).data,
    onSuccess: (r) => {
      setExito(`${r.mensaje}: ${r.nroConformidad}.`); // LBL-01
      limpiarFormulario(); // paso 12
      return consultas.invalidateQueries({ queryKey: ['conformidades'] });
    },
  });
  const guardando = registro.isPending;

  // LBL-02 con MSG-05 y errores de lectura.
  const fallo = registro.error ?? detalle.error ?? listaAptas.error;
  const error: ErrorApi | null = fallo ? leerErrorApi(fallo) : null;

  const seleccionar = (id: string) => {
    setOrdenId(id);
    setExito(null);
    registro.reset();
  };

  // BTN-02: descarta la firma de la memoria temporal sin cambios en la BD.
  const cancelar = () => {
    limpiarFormulario();
    registro.reset();
  };

  const guardar = (e: FormEvent) => {
    e.preventDefault();
    setExito(null);
    registro.mutate({
      ordenId: ordenId ? Number(ordenId) : undefined,
      kilometraje: kilometraje === '' ? undefined : Number(kilometraje),
      firma: firma.current?.obtenerFirma() ?? undefined,
    });
  };

  return (
    <section className="flex flex-col gap-section">
      <PageHeader titulo="Conformidad de servicio" />

      {exito && <Mensaje tono="exito">{exito}</Mensaje>}

      <form className={SUPERFICIE} onSubmit={guardar} noValidate>
        <Campo className="max-w-xl" etiqueta={<>Orden de servicio <Sutil>(SEL-04)</Sutil></>}>
          <NativeSelect
            value={ordenId}
            onChange={(e) => seleccionar(e.target.value)}
            disabled={guardando}
            aria-invalid={error?.campo === 'ordenId'}
          >
            <option value="">
              {aptas.length ? 'Seleccione una orden apta…' : 'No hay órdenes aptas para conformidad'}
            </option>
            {aptas.map((o) => (
              <option key={o.id} value={o.id}>
                {o.nroOrden} · {o.placa ?? 'sin placa'} · {o.cliente} · {ESTADO[o.estado] ?? o.estado}
              </option>
            ))}
          </NativeSelect>
        </Campo>

        {resumen && (
          <div className="grid gap-4 border-y py-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1 text-sm">
              <TituloBloque>Cliente <Sutil>(TBL-05)</Sutil></TituloBloque>
              <p data-slot="texto">{resumen.cliente.nombre}</p>
              <p data-slot="texto" className="text-muted-foreground">
                {resumen.cliente.tipoDocumento} {resumen.cliente.numeroDocumento}
                {resumen.cliente.telefono ? ` · ${resumen.cliente.telefono}` : ''}
              </p>
            </div>
            <div className="flex flex-col gap-1 text-sm">
              <TituloBloque>Vehículo <Sutil>(TBL-06)</Sutil></TituloBloque>
              <p data-slot="texto">
                {resumen.vehiculo.marca} {resumen.vehiculo.modelo} {resumen.vehiculo.anio}
              </p>
              <p data-slot="texto" className="text-muted-foreground">
                Placa {resumen.vehiculo.placa ?? '—'} · {resumen.vehiculo.color}
              </p>
            </div>
            <div className="flex min-w-0 flex-col gap-2 sm:col-span-2">
              <TituloBloque>
                Servicios e insumos <Sutil>(TBL-07)</Sutil>
              </TituloBloque>
              <p data-slot="texto" className="text-sm text-muted-foreground">{resumen.orden.descripcion}</p>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Descripción</TableHead>
                    <TableHead className="text-right">Cant.</TableHead>
                    <TableHead className="text-right">Subtotal</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {resumen.servicios.map((s, i) => (
                    <TableRow key={i}>
                      <TableCell>{s.tipoItem === 'SERVICIO' ? 'Servicio' : 'Insumo'}</TableCell>
                      <TableCell className="whitespace-normal">{s.descripcion}</TableCell>
                      <TableCell className="text-right">{s.cantidad}</TableCell>
                      <TableCell className="text-right">{soles(s.subtotal)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
                <TableFooter>
                  <TableRow className="font-semibold">
                    <TableCell colSpan={3}>Precio total</TableCell>
                    <TableCell className="text-right">{soles(resumen.precioTotal)}</TableCell>
                  </TableRow>
                </TableFooter>
              </Table>
            </div>
          </div>
        )}

        <div className={REJILLA}>
          <Campo etiqueta="Kilometraje">
            <Input
              type="number"
              min={0}
              step={1}
              value={kilometraje}
              aria-invalid={error?.campo === 'kilometraje'}
              onChange={(e) => setKilometraje(e.target.value)}
            />
          </Campo>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <strong className="text-sm">
              Firma del cliente <Sutil>(PAD-01)</Sutil>
            </strong>
            <Button type="button" variant="outline" size="sm" onClick={() => firma.current?.limpiar()} disabled={!tieneFirma}>
              Limpiar firma
            </Button>
          </div>
          <PanelFirma ref={firma} alCambiar={setTieneFirma} invalido={error?.campo === 'firma'} />
        </div>

        {error && <MensajeError error={error} />}

        <Acciones>
          <Button type="button" variant="outline" onClick={cancelar} disabled={guardando}>
            Cancelar
          </Button>
          <Button type="submit" disabled={guardando}>
            {guardando ? 'Guardando…' : 'Guardar'}
          </Button>
        </Acciones>
      </form>

      <HistorialConformidades />
    </section>
  );
}
