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
    <div className="tarjeta">
      <h3>Utilidad del período</h3>
      <form className="busqueda" onSubmit={enviar} noValidate>
        <input
          type="date"
          aria-label="Inicio del período"
          value={periodo.desde}
          onChange={(e) => setPeriodo({ ...periodo, desde: e.target.value })}
        />
        <input
          type="date"
          aria-label="Fin del período"
          value={periodo.hasta}
          onChange={(e) => setPeriodo({ ...periodo, hasta: e.target.value })}
        />
        <button type="submit" disabled={calcular.isPending}>
          {calcular.isPending ? 'Calculando…' : 'Calcular Utilidad'}
        </button>
      </form>
      {calcular.error && <p className="mensaje error">{leerErrorApi(calcular.error).mensaje}</p>}
      {r && (
        <>
          <p className="mensaje exito">{r.mensaje}</p>
          <dl className="ficha">
            <dt>Total de ingresos</dt>
            <dd>S/ {r.ingresos.toFixed(2)}</dd>
            <dt>Total de gastos</dt>
            <dd>
              S/ {r.gastos.toFixed(2)}{' '}
              <span className="sutil">
                (operativos S/ {r.gastosOperativos.toFixed(2)} + sueldos S/ {r.sueldos.toFixed(2)})
              </span>
            </dd>
            <dt>Utilidad del período</dt>
            <dd>
              {r.utilidad < 0 ? (
                <span className="estado RECHAZADO">Pérdida: S/ {r.utilidad.toFixed(2)}</span>
              ) : (
                <strong>S/ {r.utilidad.toFixed(2)}</strong>
              )}
            </dd>
          </dl>
        </>
      )}
    </div>
  );
}
