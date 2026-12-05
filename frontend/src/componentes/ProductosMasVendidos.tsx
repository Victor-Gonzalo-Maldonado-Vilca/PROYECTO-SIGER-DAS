import { Campo, REJILLA } from '@/componentes/Campo';
import { Mensaje } from '@/componentes/Mensaje';
import { Codigo } from '@/componentes/celdas';
import { DataTable, type Columna } from '@/componentes/DataTable';
import { Button } from '@/componentes/ui/button';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api, leerErrorApi } from '../api/cliente';
import type { CategoriaEstadistica, ProductosVendidos } from '../tipos';
import { periodoActual, type TipoPeriodo } from './periodo';
import { importe } from '@/lib/formato';
import { ConsultaPendiente } from '@/componentes/EmptyState';

// MOD-09 ILA-0064: SEL-33, SEL-34, INP-78, INP-79, BTN-79, BTN-80, TBL-42 y GRF-02.

type Producto = ProductosVendidos['productos'][number] & { puesto: number };
const columnas: Columna<Producto>[] = [
  { id: 'puesto', header: 'Puesto', accessorFn: (p) => p.puesto, meta: { numerica: true } },
  { id: 'codigo', header: 'Código', accessorFn: (p) => p.codigo, cell: ({ row }) => <Codigo>{row.original.codigo}</Codigo> },
  { id: 'nombre', header: 'Producto', accessorFn: (p) => p.nombre, meta: { clase: 'whitespace-normal' } },
  { id: 'categoria', header: 'Categoría', accessorFn: (p) => p.categoria },
  { id: 'cantidad', header: 'Cantidad vendida', accessorFn: (p) => p.cantidad, meta: { numerica: true } },
  { id: 'monto', header: 'Monto total', accessorFn: (p) => p.monto, cell: ({ row }) => `S/ ${importe(row.original.monto)}`, meta: { numerica: true } },
];

const inicial = () => ({ tipo: 'MENSUAL' as TipoPeriodo, categoria: 'TODAS', ...periodoActual('MENSUAL') });

export default function ProductosMasVendidos() {
  const [filtro, setFiltro] = useState(inicial);
  const categorias = useQuery({
    queryKey: ['estadisticas', 'categorias'],
    queryFn: async () => (await api.get<CategoriaEstadistica[]>('/estadisticas/categorias')).data,
  });
  const consultar = useMutation({
    mutationFn: async ({ desde, hasta, categoria }: typeof filtro) =>
      (await api.get<ProductosVendidos>('/estadisticas/productos', { params: { desde, hasta, categoria } })).data,
  });
  const resultado = consultar.data;
  const maximo = resultado?.productos[0]?.cantidad ?? 0;
  const error = consultar.error ?? categorias.error;

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    consultar.mutate(filtro);
  };

  return (
    <section className="flex flex-col gap-3">
      <p data-slot="texto" className="text-sm text-pretty text-muted-foreground">
        Ranking de repuestos vendidos en el período, de mayor a menor cantidad. Elija el rango y la categoría.
      </p>
      <form className="flex flex-wrap items-end gap-3" onSubmit={enviar} noValidate>
        <Campo etiqueta="Tipo de período de productos" className="w-full sm:w-56">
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
        <Campo etiqueta="Fecha de inicio de productos" className="w-full sm:w-56">
          <Input type="date" value={filtro.desde} onChange={(e) => setFiltro({ ...filtro, desde: e.target.value })} />
        </Campo>
        <Campo etiqueta="Fecha de fin de productos" className="w-full sm:w-56">
          <Input type="date" value={filtro.hasta} onChange={(e) => setFiltro({ ...filtro, hasta: e.target.value })} />
        </Campo>
        <Campo etiqueta="Categoría" className="w-full sm:w-56">
          <NativeSelect
            value={filtro.categoria}
            disabled={categorias.isPending}
            onChange={(e) => setFiltro({ ...filtro, categoria: e.target.value })}
          >
            <option value="TODAS">Todas las categorías</option>
            {categorias.data?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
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

      {error && <Mensaje tono="error">{leerErrorApi(error).mensaje}</Mensaje>}
      {resultado?.mensaje && <p data-slot="texto" className="text-sm text-muted-foreground">{resultado.mensaje}</p>}

      {!resultado && !error && <ConsultaPendiente boton="Generar Estadística" />}
      {resultado && resultado.productos.length > 0 && (
        <>
          <DataTable
            columnas={columnas}
            datos={resultado.productos.map((p, i) => ({ ...p, puesto: i + 1 }))}
            idDeFila={(p) => p.codigo}
          />
          <h3 data-slot="titulo-bloque" className="text-base font-semibold">Top de productos por cantidad</h3>
          <div className={REJILLA}>
            {resultado.productos.slice(0, 5).map((p) => (
              <Campo key={p.codigo} etiqueta={`${p.nombre}: ${p.cantidad}`}>
                <meter className="h-4 w-full" min={0} max={maximo} value={p.cantidad} />
              </Campo>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
