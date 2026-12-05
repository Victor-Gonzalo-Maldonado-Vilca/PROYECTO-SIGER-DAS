import { Campo, REJILLA } from '@/componentes/Campo';
import { Mensaje } from '@/componentes/Mensaje';
import { TituloSeccion } from '@/componentes/Panel';
import { Button } from '@/componentes/ui/button';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/componentes/ui/table';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api, leerErrorApi } from '../api/cliente';
import type { CategoriaEstadistica, ProductosVendidos } from '../tipos';
import { periodoActual, type TipoPeriodo } from './periodo';

// MOD-09 ILA-0064: SEL-33, SEL-34, INP-78, INP-79, BTN-79, BTN-80, TBL-42 y GRF-02.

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
      <TituloSeccion detalle="ILA-0064">Productos más vendidos</TituloSeccion>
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

      {resultado && resultado.productos.length > 0 && (
        <>
          <div className="overflow-hidden rounded-lg border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-right">Puesto</TableHead>
                  <TableHead>Código</TableHead>
                  <TableHead>Producto</TableHead>
                  <TableHead>Categoría</TableHead>
                  <TableHead className="text-right">Cantidad vendida</TableHead>
                  <TableHead className="text-right">Monto total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {resultado.productos.map((p, i) => (
                  <TableRow key={p.codigo}>
                    <TableCell className="text-right">{i + 1}</TableCell>
                    <TableCell>{p.codigo}</TableCell>
                    <TableCell className="whitespace-normal">{p.nombre}</TableCell>
                    <TableCell>{p.categoria}</TableCell>
                    <TableCell className="text-right">{p.cantidad}</TableCell>
                    <TableCell className="text-right">S/ {p.monto.toFixed(2)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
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
