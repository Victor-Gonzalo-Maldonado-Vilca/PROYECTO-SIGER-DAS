import { Campo } from '@/componentes/Campo';
import { Mensaje } from '@/componentes/Mensaje';
import { TituloSeccion } from '@/componentes/Panel';
import { StatCard } from '@/componentes/StatCard';
import { Button } from '@/componentes/ui/button';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/componentes/ui/table';
import { useMutation } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api, leerErrorApi } from '../api/cliente';
import type { AreaNegocio, TotalesIngresos as Totales } from '../tipos';
import { periodoActual } from './periodo';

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
    <section className="flex flex-col gap-3">
      <TituloSeccion>Total de ingresos por área y período</TituloSeccion>
      <form className="flex flex-wrap items-end gap-3" onSubmit={enviar} noValidate>
        <Campo etiqueta="Tipo de período" className="w-full sm:w-40">
          <NativeSelect
            value={filtro.tipo}
            onChange={(e) => {
              const tipo = e.target.value as 'SEMANAL' | 'MENSUAL';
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
        <Campo etiqueta="Área de negocio" className="w-full sm:w-56">
          <NativeSelect value={filtro.areaId} onChange={(e) => setFiltro({ ...filtro, areaId: e.target.value })}>
            <option value="">Todas las áreas</option>
            {areas.map((a) => (
              <option key={a.id} value={a.id}>
                {a.nombre}
              </option>
            ))}
          </NativeSelect>
        </Campo>
        <Button type="submit" disabled={consultar.isPending}>
          {consultar.isPending ? 'Consultando…' : 'Consultar'}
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
      {resultado && (
        <>
          <StatCard etiqueta="Total general de ingresos" valor={`S/ ${resultado.total.toFixed(2)}`} />
          <div className="overflow-hidden rounded-lg border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Área</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {resultado.areas.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={2} className="text-muted-foreground">
                      No hay ingresos en el período consultado.
                    </TableCell>
                  </TableRow>
                ) : (
                  resultado.areas.map((a) => (
                    <TableRow key={a.areaId}>
                      <TableCell>{a.area}</TableCell>
                      <TableCell className="text-right">S/ {a.total.toFixed(2)}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </>
      )}
    </section>
  );
}
