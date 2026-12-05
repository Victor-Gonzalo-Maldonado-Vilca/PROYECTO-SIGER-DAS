import { Campo } from '@/componentes/Campo';
import { Mensaje } from '@/componentes/Mensaje';
import { StatCard, StatGroup } from '@/componentes/StatCard';
import { Button } from '@/componentes/ui/button';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api, leerErrorApi } from '../api/cliente';
import type { IngresoMecanico, Mecanico } from '../tipos';
import { periodoActual, type TipoPeriodo } from './periodo';
import { TablaMecanicos } from './TablaMecanicos';
import { importe } from '@/lib/formato';
import { ConsultaPendiente } from '@/componentes/EmptyState';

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
    <section className="flex flex-col gap-3">
      <form className="flex flex-wrap items-end gap-3" onSubmit={enviar} noValidate>
        <Campo etiqueta="Tipo de período del desglose" className="w-full sm:w-56">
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
        <Campo etiqueta="Fecha de inicio del desglose" className="w-full sm:w-56">
          <Input type="date" value={filtro.desde} onChange={(e) => setFiltro({ ...filtro, desde: e.target.value })} />
        </Campo>
        <Campo etiqueta="Fecha de fin del desglose" className="w-full sm:w-56">
          <Input type="date" value={filtro.hasta} onChange={(e) => setFiltro({ ...filtro, hasta: e.target.value })} />
        </Campo>
        <Campo etiqueta="Mecánico" className="w-full sm:w-56">
          <NativeSelect value={filtro.empleadoId} onChange={(e) => setFiltro({ ...filtro, empleadoId: e.target.value })}>
            <option value="">Todos los mecánicos</option>
            {(mecanicos.data ?? []).map((m) => (
              <option key={m.id} value={m.id}>
                {m.nombre}
              </option>
            ))}
          </NativeSelect>
        </Campo>
        <Button type="submit" disabled={generar.isPending}>
          {generar.isPending ? 'Generando…' : 'Generar Desglose'}
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={() => {
            setFiltro(inicial());
            generar.reset();
          }}
        >
          Limpiar Filtros
        </Button>
      </form>
      {error && <Mensaje tono="error">{leerErrorApi(error).mensaje}</Mensaje>}
      {!resultado && !error && <ConsultaPendiente boton="Generar Desglose" />}
      {resultado && (
        <>
          <StatGroup>
            <StatCard etiqueta="Total del Área de Servicio" valor={`S/ ${importe(resultado.total)}`} />
          </StatGroup>
          <TablaMecanicos filas={resultado.mecanicos} />
        </>
      )}
    </section>
  );
}
