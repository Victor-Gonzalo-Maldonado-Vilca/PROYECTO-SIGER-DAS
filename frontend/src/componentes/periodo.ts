const iso = (d: Date) => new Intl.DateTimeFormat('en-CA').format(d);

export type TipoPeriodo = 'SEMANAL' | 'MENSUAL';

// Semana de lunes a domingo o mes calendario actual.
export function periodoActual(tipo: TipoPeriodo) {
  const hoy = new Date();
  const [anio, mes, dia] = [hoy.getFullYear(), hoy.getMonth(), hoy.getDate()];
  if (tipo === 'MENSUAL') return { desde: iso(new Date(anio, mes, 1)), hasta: iso(new Date(anio, mes + 1, 0)) };
  const lunes = dia - ((hoy.getDay() + 6) % 7);
  return { desde: iso(new Date(anio, mes, lunes)), hasta: iso(new Date(anio, mes, lunes + 6)) };
}
