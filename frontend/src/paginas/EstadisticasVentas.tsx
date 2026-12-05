import { Campo, REJILLA } from '@/componentes/Campo';
import { Mensaje } from '@/componentes/Mensaje';
import { PageHeader } from '@/componentes/PageHeader';
import { TituloSeccion } from '@/componentes/Panel';
import { Button } from '@/componentes/ui/button';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/componentes/ui/table';
import { useMutation } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api, leerErrorApi } from '../api/cliente';
import { periodoActual, type TipoPeriodo } from '../componentes/periodo';
import ProductosMasVendidos from '../componentes/ProductosMasVendidos';
import type { ModelosVendidos } from '../tipos';

// MOD-09 ILA-0065: SEL-35, INP-80, INP-81, BTN-81, BTN-82, TBL-43 y GRF-03.

const inicial = () => ({ tipo: 'MENSUAL' as TipoPeriodo, vehiculo: 'TODOS', ...periodoActual('MENSUAL') });

const ETIQUETA_VEHICULO = { MOTO: 'Moto', MOTOCARGUERO: 'Motocarguero' };

export default function EstadisticasVentas() {
  const [filtro, setFiltro] = useState(inicial);
  const consultar = useMutation({
    mutationFn: async ({ desde, hasta, vehiculo }: typeof filtro) =>
      (await api.get<ModelosVendidos>('/estadisticas/modelos-motos', { params: { desde, hasta, tipo: vehiculo } })).data,
  });
  const resultado = consultar.data;
  const maximo = resultado?.modelos[0]?.unidades ?? 0;

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    consultar.mutate(filtro);
  };

  return (
    <section className="flex flex-col gap-section">
      <PageHeader titulo="Estadísticas de ventas" />

      <section className="flex flex-col gap-3">
        <TituloSeccion detalle="ILA-0065">Modelos con mayor salida</TituloSeccion>
        <p data-slot="texto" className="text-sm text-pretty text-muted-foreground">
          Ranking de motos vendidas en el período, de mayor a menor número de unidades. Elija el rango y el tipo de
          vehículo.
        </p>
        <form className="flex flex-wrap items-end gap-3" onSubmit={enviar} noValidate>
          <Campo etiqueta="Tipo de período" className="w-full sm:w-40">
            <NativeSelect
              value={filtro.tipo}
              onChange={(e) => {
                const tipo = e.target.value as TipoPeriodo;
                setFiltro({ ...filtro, tipo, ...periodoActual(tipo) });
              }}
            >
              <option value="SEMANAL">Semanal</option>
              <option value="MENSUAL">Mensual</option>
            </NativeSelect>
          </Campo>
          <Campo etiqueta="Fecha de inicio" className="w-full sm:w-44">
            <Input type="date" value={filtro.desde} onChange={(e) => setFiltro({ ...filtro, desde: e.target.value })} />
          </Campo>
          <Campo etiqueta="Fecha de fin" className="w-full sm:w-44">
            <Input type="date" value={filtro.hasta} onChange={(e) => setFiltro({ ...filtro, hasta: e.target.value })} />
          </Campo>
          <Campo etiqueta="Tipo de vehículo" className="w-full sm:w-48">
            <NativeSelect value={filtro.vehiculo} onChange={(e) => setFiltro({ ...filtro, vehiculo: e.target.value })}>
              <option value="TODOS">Todos</option>
              <option value="MOTO">Motos</option>
              <option value="MOTOCARGUERO">Motocargueros</option>
            </NativeSelect>
          </Campo>
          <Button type="submit" disabled={consultar.isPending}>
            {consultar.isPending ? 'Generando…' : 'Generar Estadística'}
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setFiltro(inicial());
              consultar.reset();
            }}
          >
            Limpiar Filtros
          </Button>
        </form>

        {consultar.error && <Mensaje tono="error">{leerErrorApi(consultar.error).mensaje}</Mensaje>}
        {resultado?.mensaje && <p data-slot="texto" className="text-sm text-muted-foreground">{resultado.mensaje}</p>}

        {resultado && resultado.modelos.length > 0 && (
          <>
            <div className="overflow-hidden rounded-lg border bg-card">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-right">Puesto</TableHead>
                    <TableHead>Marca y modelo</TableHead>
                    <TableHead>Tipo de vehículo</TableHead>
                    <TableHead className="text-right">Unidades vendidas</TableHead>
                    <TableHead className="text-right">Monto total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {resultado.modelos.map((m, i) => (
                    <TableRow key={`${m.marca}-${m.modelo}-${m.tipoVehiculo}`}>
                      <TableCell className="text-right">{i + 1}</TableCell>
                      <TableCell>
                        {m.marca} {m.modelo}
                      </TableCell>
                      <TableCell>{ETIQUETA_VEHICULO[m.tipoVehiculo]}</TableCell>
                      <TableCell className="text-right">{m.unidades}</TableCell>
                      <TableCell className="text-right">S/ {m.monto.toFixed(2)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <h3 data-slot="titulo-bloque" className="text-base font-semibold">Top de modelos por unidades</h3>
            <div className={REJILLA}>
              {resultado.modelos.slice(0, 5).map((m) => (
                <Campo key={`${m.marca}-${m.modelo}-${m.tipoVehiculo}`} etiqueta={`${m.marca} ${m.modelo}: ${m.unidades}`}>
                  <meter className="h-4 w-full" min={0} max={maximo} value={m.unidades} />
                </Campo>
              ))}
            </div>
          </>
        )}
      </section>

      <ProductosMasVendidos />
    </section>
  );
}
