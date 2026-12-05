import { Campo } from '@/componentes/Campo';
import { Mensaje } from '@/componentes/Mensaje';
import { TituloSeccion } from '@/componentes/Panel';
import { StatCard } from '@/componentes/StatCard';
import { StatusBadge } from '@/componentes/StatusBadge';
import { Button } from '@/componentes/ui/button';
import { Input } from '@/componentes/ui/input';
import { useMutation } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api, leerErrorApi } from '../api/cliente';

// ILA-0043: SEL-14, BTN-08, LBL-29, LBL-30 y LBL-31.

interface Utilidad {
  mensaje: string;
  ingresos: number;
  gastos: number;
  gastosOperativos: number;
  sueldos: number;
  utilidad: number;
}

export function UtilidadPeriodo() {
  const [periodo, setPeriodo] = useState({ desde: '', hasta: '' });
  const calcular = useMutation({
    mutationFn: async (params: typeof periodo) => (await api.get<Utilidad>('/utilidad', { params })).data,
  });
  const r = calcular.data;

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    calcular.mutate(periodo);
  };

  return (
    <section className="flex flex-col gap-3">
      <TituloSeccion>Utilidad del período</TituloSeccion>
      <form className="flex flex-wrap items-end gap-3" onSubmit={enviar} noValidate>
        <Campo etiqueta="Inicio del período" className="w-full sm:w-44">
          <Input type="date" value={periodo.desde} onChange={(e) => setPeriodo({ ...periodo, desde: e.target.value })} />
        </Campo>
        <Campo etiqueta="Fin del período" className="w-full sm:w-44">
          <Input type="date" value={periodo.hasta} onChange={(e) => setPeriodo({ ...periodo, hasta: e.target.value })} />
        </Campo>
        <Button type="submit" disabled={calcular.isPending}>
          {calcular.isPending ? 'Calculando…' : 'Calcular Utilidad'}
        </Button>
      </form>
      {calcular.error && <Mensaje tono="error">{leerErrorApi(calcular.error).mensaje}</Mensaje>}
      {r && (
        <>
          <Mensaje tono="exito">{r.mensaje}</Mensaje>
          <div className="grid gap-field sm:grid-cols-3">
            <StatCard etiqueta="Total de ingresos" valor={`S/ ${r.ingresos.toFixed(2)}`} />
            <StatCard
              etiqueta="Total de gastos"
              valor={`S/ ${r.gastos.toFixed(2)}`}
              detalle={`(operativos S/ ${r.gastosOperativos.toFixed(2)} + sueldos S/ ${r.sueldos.toFixed(2)})`}
            />
            <StatCard
              etiqueta="Utilidad del período"
              valor={
                r.utilidad < 0 ? (
                  <StatusBadge estado="RECHAZADO">Pérdida: S/ {r.utilidad.toFixed(2)}</StatusBadge>
                ) : (
                  `S/ ${r.utilidad.toFixed(2)}`
                )
              }
            />
          </div>
        </>
      )}
    </section>
  );
}
