import { useMutation } from '@tanstack/react-query';
import { useState, type FormEvent, type ReactNode } from 'react';
import { api, leerErrorApi } from '../api/cliente';
import { Alerta } from '@/componentes/Alerta';
import { EtiquetaEstado } from '@/componentes/EtiquetaEstado';
import { Button } from '@/componentes/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/componentes/ui/card';
import { Input } from '@/componentes/ui/input';
import { Spinner } from '@/componentes/ui/spinner';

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
    <Card>
      <CardHeader>
        <div className="flex flex-col gap-1">
          <CardTitle>Utilidad del período</CardTitle>
          <CardDescription>Ingresos menos gastos operativos y sueldos del rango elegido.</CardDescription>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <form className="flex flex-wrap items-end gap-3" onSubmit={enviar} noValidate>
          <Input
            type="date"
            aria-label="Inicio del período"
            className="w-auto"
            value={periodo.desde}
            onChange={(e) => setPeriodo({ ...periodo, desde: e.target.value })}
          />
          <Input
            type="date"
            aria-label="Fin del período"
            className="w-auto"
            value={periodo.hasta}
            onChange={(e) => setPeriodo({ ...periodo, hasta: e.target.value })}
          />
          <Button type="submit" disabled={calcular.isPending}>
            {calcular.isPending && <Spinner aria-hidden="true" role="presentation" />}
            {calcular.isPending ? 'Calculando…' : 'Calcular Utilidad'}
          </Button>
        </form>
        {calcular.error && <Alerta tono="error">{leerErrorApi(calcular.error).mensaje}</Alerta>}
        {r && (
          <>
            <Alerta tono="exito">{r.mensaje}</Alerta>
            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Cifra etiqueta="Total de ingresos">S/ {r.ingresos.toFixed(2)}</Cifra>
              <Cifra
                etiqueta="Total de gastos"
                detalle={`(operativos S/ ${r.gastosOperativos.toFixed(2)} + sueldos S/ ${r.sueldos.toFixed(2)})`}
              >
                S/ {r.gastos.toFixed(2)}
              </Cifra>
              <Cifra etiqueta="Utilidad del período">
                {r.utilidad < 0 ? (
                  <EtiquetaEstado tono="rojo">Pérdida: S/ {r.utilidad.toFixed(2)}</EtiquetaEstado>
                ) : (
                  <strong className="font-semibold">S/ {r.utilidad.toFixed(2)}</strong>
                )}
              </Cifra>
            </dl>
          </>
        )}
      </CardContent>
    </Card>
  );
}

// Cifra destacada: etiqueta gris y número grande con cifras tabulares (DESIGN.md §3).
function Cifra({ etiqueta, detalle, children }: { etiqueta: string; detalle?: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-lg border bg-muted/40 px-4 py-3">
      <dt className="text-xs font-medium text-muted-foreground">{etiqueta}</dt>
      <dd className="text-2xl font-semibold tabular-nums">{children}</dd>
      {detalle && <dd className="text-xs text-muted-foreground tabular-nums">{detalle}</dd>}
    </div>
  );
}
