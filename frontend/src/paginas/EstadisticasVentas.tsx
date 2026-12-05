import { Bike, Wrench } from 'lucide-react';
import { Campo, REJILLA } from '@/componentes/Campo';
import { DataTable, type Columna } from '@/componentes/DataTable';
import { Mensaje } from '@/componentes/Mensaje';
import { PageHeader } from '@/componentes/PageHeader';
import { PageTabs } from '@/componentes/PageTabs';
import { Button } from '@/componentes/ui/button';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import { useMutation } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api, leerErrorApi } from '../api/cliente';
import { periodoActual, type TipoPeriodo } from '../componentes/periodo';
import ProductosMasVendidos from '../componentes/ProductosMasVendidos';
import type { ModelosVendidos } from '../tipos';
import { importe } from '@/lib/formato';
import { ConsultaPendiente } from '@/componentes/EmptyState';

// MOD-09 ILA-0065: SEL-35, INP-80, INP-81, BTN-81, BTN-82, TBL-43 y GRF-03.

const inicial = () => ({ tipo: 'MENSUAL' as TipoPeriodo, vehiculo: 'TODOS', ...periodoActual('MENSUAL') });

const ETIQUETA_VEHICULO = { MOTO: 'Moto', MOTOCARGUERO: 'Motocarguero' };

type Modelo = ModelosVendidos['modelos'][number];
const columnas: Columna<Modelo & { puesto: number }>[] = [
  { id: 'puesto', header: 'Puesto', accessorFn: (m) => m.puesto, meta: { numerica: true } },
  { id: 'modelo', header: 'Marca y modelo', accessorFn: (m) => `${m.marca} ${m.modelo}` },
  { id: 'tipo', header: 'Tipo de vehículo', accessorFn: (m) => ETIQUETA_VEHICULO[m.tipoVehiculo] },
  { id: 'unidades', header: 'Unidades vendidas', accessorFn: (m) => m.unidades, meta: { numerica: true } },
  { id: 'monto', header: 'Monto total', accessorFn: (m) => m.monto, cell: ({ row }) => `S/ ${importe(row.original.monto)}`, meta: { numerica: true } },
];

export default function EstadisticasVentas() {
  const [filtro, setFiltro] = useState(inicial);
  const [seccion, setSeccion] = useState('modelos');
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

      {/* Las secciones con resultado propio quedan montadas: cambiar de pestaña no borra el cálculo. */}
      <PageTabs
        etiqueta="Secciones de estadísticas"
        pestanas={[
          { valor: 'modelos', etiqueta: 'Modelos con mayor salida', Icono: Bike },
          { valor: 'productos', etiqueta: 'Productos más vendidos', Icono: Wrench },
        ]}
        valor={seccion}
        alCambiar={setSeccion}
      >
        {seccion === 'modelos' && (
      <div className="flex flex-col gap-3">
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

        {!resultado && !consultar.error && <ConsultaPendiente boton="Generar Estadística" />}
        {resultado && resultado.modelos.length > 0 && (
          <>
            <DataTable
              columnas={columnas}
              datos={resultado.modelos.map((m, i) => ({ ...m, puesto: i + 1 }))}
              idDeFila={(m) => `${m.marca}-${m.modelo}-${m.tipoVehiculo}`}
            />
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
      </div>

        )}
        <div hidden={seccion !== 'productos'}><ProductosMasVendidos /></div>
      </PageTabs>
    </section>
  );
}
