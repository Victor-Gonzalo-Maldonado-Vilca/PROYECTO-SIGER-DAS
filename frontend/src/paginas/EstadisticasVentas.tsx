import { useMutation } from '@tanstack/react-query';
import { ChartLineIcon } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { api, leerErrorApi } from '../api/cliente';
import { periodoActual, type TipoPeriodo } from '../componentes/periodo';
import ProductosMasVendidos from '../componentes/ProductosMasVendidos';
import { BarraProporcion } from '../componentes/ResumenReporte';
import type { ModelosVendidos } from '../tipos';
import { Alerta } from '@/componentes/Alerta';
import { EncabezadoPagina } from '@/componentes/EncabezadoPagina';
import { TablaDatos } from '@/componentes/TablaDatos';
import { Button } from '@/componentes/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/componentes/ui/card';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import { Spinner } from '@/componentes/ui/spinner';
import { TableCell, TableRow } from '@/componentes/ui/table';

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
    <section className="flex flex-col gap-6">
      <EncabezadoPagina
        icono={ChartLineIcon}
        titulo="Estadísticas de ventas"
        descripcion="Rankings de las motos y los repuestos con mayor salida en el período."
      />

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-1">
            <CardTitle className="flex flex-wrap items-center gap-2">
              Modelos con mayor salida <span className="text-xs font-normal text-muted-foreground">ILA-0065</span>
            </CardTitle>
            <CardDescription>
              Ranking de motos vendidas en el período, de mayor a menor número de unidades. Elija el rango y el tipo
              de vehículo.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <form className="flex flex-wrap items-end gap-3" onSubmit={enviar} noValidate>
            <NativeSelect
              aria-label="Tipo de período"
              className="w-auto"
              value={filtro.tipo}
              onChange={(e) => {
                const tipo = e.target.value as TipoPeriodo;
                setFiltro({ ...filtro, tipo, ...periodoActual(tipo) });
              }}
            >
              <option value="SEMANAL">Semanal</option>
              <option value="MENSUAL">Mensual</option>
            </NativeSelect>
            <Input
              type="date"
              aria-label="Fecha de inicio"
              className="w-auto"
              value={filtro.desde}
              onChange={(e) => setFiltro({ ...filtro, desde: e.target.value })}
            />
            <Input
              type="date"
              aria-label="Fecha de fin"
              className="w-auto"
              value={filtro.hasta}
              onChange={(e) => setFiltro({ ...filtro, hasta: e.target.value })}
            />
            <NativeSelect
              aria-label="Tipo de vehículo"
              className="w-auto"
              value={filtro.vehiculo}
              onChange={(e) => setFiltro({ ...filtro, vehiculo: e.target.value })}
            >
              <option value="TODOS">Todos</option>
              <option value="MOTO">Motos</option>
              <option value="MOTOCARGUERO">Motocargueros</option>
            </NativeSelect>
            <Button type="submit" disabled={consultar.isPending}>
              {consultar.isPending && <Spinner aria-hidden="true" role="presentation" />}
              {consultar.isPending ? 'Generando…' : 'Generar Estadística'}
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setFiltro(inicial());
                consultar.reset();
              }}
            >
              Limpiar Filtros
            </Button>
          </form>

          {consultar.error && <Alerta tono="error">{leerErrorApi(consultar.error).mensaje}</Alerta>}
          {resultado?.mensaje && <Alerta tono="neutro">{resultado.mensaje}</Alerta>}

          {resultado && resultado.modelos.length > 0 && (
            <>
              <TablaDatos
                columnas={[
                  'Puesto',
                  'Marca y modelo',
                  'Tipo de vehículo',
                  { contenido: 'Unidades vendidas', className: 'text-right' },
                  { contenido: 'Monto total', className: 'text-right' },
                ]}
                filas={resultado.modelos.length}
              >
                {resultado.modelos.map((m, i) => (
                  <TableRow key={`${m.marca}-${m.modelo}-${m.tipoVehiculo}`}>
                    <TableCell className="tabular-nums">{i + 1}</TableCell>
                    <TableCell>
                      {m.marca} {m.modelo}
                    </TableCell>
                    <TableCell>{ETIQUETA_VEHICULO[m.tipoVehiculo]}</TableCell>
                    <TableCell className="text-right tabular-nums">{m.unidades}</TableCell>
                    <TableCell className="text-right tabular-nums">S/ {m.monto.toFixed(2)}</TableCell>
                  </TableRow>
                ))}
              </TablaDatos>
              <h3 className="text-base font-semibold">Top de modelos por unidades</h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {resultado.modelos.slice(0, 5).map((m) => (
                  <BarraProporcion
                    key={`${m.marca}-${m.modelo}-${m.tipoVehiculo}`}
                    etiqueta={`${m.marca} ${m.modelo}: ${m.unidades}`}
                    valor={m.unidades}
                    maximo={maximo}
                  />
                ))}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <ProductosMasVendidos />
    </section>
  );
}
