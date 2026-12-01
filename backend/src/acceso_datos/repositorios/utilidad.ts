import type { DataSource } from 'typeorm';
import type { ConsultaUtilidad } from '../../dominio/finanzas/repositorios';

export class ConsultaUtilidadTypeORM implements ConsultaUtilidad {
  constructor(private readonly ds: DataSource) {}

  // Una sola sentencia: los tres totales salen de la misma instantánea.
  async totales(desde: string, hasta: string) {
    const [f] = await this.ds.query(
      `SELECT (SELECT SUM(monto) FROM tab_ingreso WHERE fecha BETWEEN $1 AND $2) AS ingresos,
              (SELECT SUM(monto) FROM tab_gasto_operativo WHERE fecha BETWEEN $1 AND $2) AS gastos,
              (SELECT SUM(monto) FROM tab_pago_sueldo WHERE fecha_pago BETWEEN $1 AND $2) AS sueldos`,
      [desde, hasta],
    );
    const importe = (v: unknown) => (v == null ? null : Number(v));
    return { ingresos: importe(f.ingresos), gastos: importe(f.gastos), sueldos: importe(f.sueldos) };
  }
}
