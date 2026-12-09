import { useMutation } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Alerta } from '@/componentes/Alerta';
import { TablaDatos } from '@/componentes/TablaDatos';
import { BotonLimpiarFiltros } from '@/componentes/BotonesFiltro';
import { Button } from '@/componentes/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/componentes/ui/card';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import { TableCell, TableRow } from '@/componentes/ui/table';
import { api, leerErrorApi } from '../api/cliente';
import type { AreaNegocio, TotalesIngresos as Totales } from '../tipos';
import { periodoActual } from './periodo';
import { soles } from '@/lib/formato';

// ILA-0059: SEL-22, INP-65, INP-66, SEL-23, TBL-29 y LBL-23.

const inicial = () => ({ tipo: 'SEMANAL' as const, areaId: '', ...periodoActual('SEMANAL') });

export function TotalesIngresos({ areas }: { areas: AreaNegocio[] }) {
  const [filtro, setFiltro] = useState<{ tipo: 'SEMANAL' | 'MENSUAL'; areaId: string; desde: string; hasta: string }>(inicial);
  const consultar = useMutation({
    mutationFn: async ({ desde, hasta, areaId }: typeof filtro) =>
      (await api.get<Totales>('/ingresos/totales', { params: { desde, hasta, areaId } })).data,
  });
  const resultado = consultar.data;

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    consultar.mutate(filtro);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Total de ingresos por área y período</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <form className="flex flex-wrap items-center gap-2" onSubmit={enviar} noValidate>
          <NativeSelect
            className="w-full sm:w-36"
            aria-label="Tipo de período"
            value={filtro.tipo}
            onChange={(e) => {
              const tipo = e.target.value as 'SEMANAL' | 'MENSUAL';
              setFiltro({ ...filtro, tipo, ...periodoActual(tipo) });
            }}
          >
            <option value="SEMANAL">Semanal</option>
            <option value="MENSUAL">Mensual</option>
          </NativeSelect>
          <Input
            type="date"
            className="w-full sm:w-40"
            aria-label="Fecha de inicio"
            value={filtro.desde}
            onChange={(e) => setFiltro({ ...filtro, desde: e.target.value })}
          />
          <Input
            type="date"
            className="w-full sm:w-40"
            aria-label="Fecha de fin"
            value={filtro.hasta}
            onChange={(e) => setFiltro({ ...filtro, hasta: e.target.value })}
          />
          <NativeSelect
            className="w-full sm:w-48"
            aria-label="Área de negocio"
            value={filtro.areaId}
            onChange={(e) => setFiltro({ ...filtro, areaId: e.target.value })}
          >
            <option value="">Todas las áreas</option>
            {areas.map((a) => (
              <option key={a.id} value={a.id}>
                {a.nombre}
              </option>
            ))}
          </NativeSelect>
          <Button type="submit" disabled={consultar.isPending}>
            {consultar.isPending ? 'Consultando…' : 'Consultar'}
          </Button>
          <BotonLimpiarFiltros
            onClick={() => {
              setFiltro(inicial());
              consultar.reset();
            }}
          />
        </form>
        {consultar.error && <Alerta tono="error">{leerErrorApi(consultar.error).mensaje}</Alerta>}
        {resultado && (
          <>
            <TablaDatos
              columnas={['Área', { contenido: 'Total', className: 'text-right' }]}
              filas={resultado.areas.length}
              vacio={{ titulo: 'No hay ingresos en el período consultado.' }}
            >
              {resultado.areas.map((a) => (
                <TableRow key={a.areaId}>
                  <TableCell>{a.area}</TableCell>
                  <TableCell className="text-right tabular-nums">{soles(a.total)}</TableCell>
                </TableRow>
              ))}
            </TablaDatos>
            <p className="text-sm font-semibold tabular-nums">Total general de ingresos: {soles(resultado.total)}</p>
          </>
        )}
      </CardContent>
    </Card>
  );
}
