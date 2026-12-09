import { useMutation, useQuery } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api, leerErrorApi } from '../api/cliente';
import type { CategoriaEstadistica, ProductosVendidos } from '../tipos';
import { periodoActual, type TipoPeriodo } from './periodo';
import { BarraProporcion } from './ResumenReporte';
import { Alerta } from '@/componentes/Alerta';
import { TablaDatos } from '@/componentes/TablaDatos';
import { Button } from '@/componentes/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/componentes/ui/card';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import { Spinner } from '@/componentes/ui/spinner';
import { TableCell, TableRow } from '@/componentes/ui/table';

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
    <Card>
      <CardHeader>
        <div className="flex flex-col gap-1">
          <CardTitle className="flex flex-wrap items-center gap-2">
            Productos más vendidos <span className="text-xs font-normal text-muted-foreground">ILA-0064</span>
          </CardTitle>
          <CardDescription>
            Ranking de repuestos vendidos en el período, de mayor a menor cantidad. Elija el rango y la categoría.
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <form className="flex flex-wrap items-end gap-3" onSubmit={enviar} noValidate>
          <NativeSelect
            aria-label="Tipo de período de productos"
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
            aria-label="Fecha de inicio de productos"
            className="w-auto"
            value={filtro.desde}
            onChange={(e) => setFiltro({ ...filtro, desde: e.target.value })}
          />
          <Input
            type="date"
            aria-label="Fecha de fin de productos"
            className="w-auto"
            value={filtro.hasta}
            onChange={(e) => setFiltro({ ...filtro, hasta: e.target.value })}
          />
          <NativeSelect
            aria-label="Categoría"
            className="w-auto"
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
          <Button type="submit" disabled={consultar.isPending}>
            {consultar.isPending && <Spinner aria-hidden="true" role="presentation" />}
            {consultar.isPending ? 'Generando…' : 'Generar Estadística'}
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              setFiltro(inicial());
              consultar.reset();
            }}
          >
            Limpiar Filtros
          </Button>
        </form>

        {error && <Alerta tono="error">{leerErrorApi(error).mensaje}</Alerta>}
        {resultado?.mensaje && <Alerta tono="neutro">{resultado.mensaje}</Alerta>}

        {resultado && resultado.productos.length > 0 && (
          <>
            <TablaDatos
              columnas={[
                'Puesto',
                'Código',
                'Producto',
                'Categoría',
                { contenido: 'Cantidad vendida', className: 'text-right' },
                { contenido: 'Monto total', className: 'text-right' },
              ]}
              filas={resultado.productos.length}
            >
              {resultado.productos.map((p, i) => (
                <TableRow key={p.codigo}>
                  <TableCell className="tabular-nums">{i + 1}</TableCell>
                  <TableCell className="tabular-nums">{p.codigo}</TableCell>
                  <TableCell>{p.nombre}</TableCell>
                  <TableCell>{p.categoria}</TableCell>
                  <TableCell className="text-right tabular-nums">{p.cantidad}</TableCell>
                  <TableCell className="text-right tabular-nums">S/ {p.monto.toFixed(2)}</TableCell>
                </TableRow>
              ))}
            </TablaDatos>
            <h3 className="text-base font-semibold">Top de productos por cantidad</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {resultado.productos.slice(0, 5).map((p) => (
                <BarraProporcion key={p.codigo} etiqueta={`${p.nombre}: ${p.cantidad}`} valor={p.cantidad} maximo={maximo} />
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
