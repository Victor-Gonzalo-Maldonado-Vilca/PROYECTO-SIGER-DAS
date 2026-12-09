import { useMutation, useQuery } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Alerta } from '@/componentes/Alerta';
import { BotonLimpiarFiltros } from '@/componentes/BotonesFiltro';
import { Button } from '@/componentes/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/componentes/ui/card';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import { api, leerErrorApi } from '../api/cliente';
import type { IngresoMecanico, Mecanico } from '../tipos';
import { periodoActual, type TipoPeriodo } from './periodo';
import { TablaMecanicos } from './TablaMecanicos';
import { soles } from '@/lib/formato';

interface Desglose {
  mecanicos: IngresoMecanico[];
  total: number;
}

const inicial = () => ({ tipo: 'SEMANAL' as TipoPeriodo, empleadoId: '', ...periodoActual('SEMANAL') });

// ILA-0058 Desglose de ingresos del área de servicio por mecánico.
export function DesgloseMecanicos() {
  const [filtro, setFiltro] = useState(inicial);
  const mecanicos = useQuery({
    queryKey: ['ingresos', 'mecanicos'],
    queryFn: async () => (await api.get<Mecanico[]>('/ingresos/mecanicos')).data,
  });
  const generar = useMutation({
    mutationFn: async ({ desde, hasta, empleadoId }: typeof filtro) =>
      (await api.get<Desglose>('/ingresos/por-mecanico', { params: { desde, hasta, empleadoId } })).data,
  });
  const resultado = generar.data;
  const error = generar.error ?? mecanicos.error;

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    generar.mutate(filtro);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Desglose de ingresos por mecánico</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <form className="flex flex-wrap items-center gap-2" onSubmit={enviar} noValidate>
          <NativeSelect
            className="w-full sm:w-36"
            aria-label="Tipo de período del desglose"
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
            className="w-full sm:w-40"
            aria-label="Fecha de inicio del desglose"
            value={filtro.desde}
            onChange={(e) => setFiltro({ ...filtro, desde: e.target.value })}
          />
          <Input
            type="date"
            className="w-full sm:w-40"
            aria-label="Fecha de fin del desglose"
            value={filtro.hasta}
            onChange={(e) => setFiltro({ ...filtro, hasta: e.target.value })}
          />
          <NativeSelect
            className="w-full sm:w-48"
            aria-label="Mecánico"
            value={filtro.empleadoId}
            onChange={(e) => setFiltro({ ...filtro, empleadoId: e.target.value })}
          >
            <option value="">Todos los mecánicos</option>
            {(mecanicos.data ?? []).map((m) => (
              <option key={m.id} value={m.id}>
                {m.nombre}
              </option>
            ))}
          </NativeSelect>
          <Button type="submit" disabled={generar.isPending}>
            {generar.isPending ? 'Generando…' : 'Generar Desglose'}
          </Button>
          <BotonLimpiarFiltros
            onClick={() => {
              setFiltro(inicial());
              generar.reset();
            }}
          />
        </form>
        {error && <Alerta tono="error">{leerErrorApi(error).mensaje}</Alerta>}
        {resultado && (
          <>
            <TablaMecanicos filas={resultado.mecanicos} />
            <p className="text-sm font-semibold tabular-nums">Total del Área de Servicio: {soles(resultado.total)}</p>
          </>
        )}
      </CardContent>
    </Card>
  );
}
