import type { DataSource, EntityManager } from 'typeorm';
import type { DatosFiscales, DatosFiscalesGuardados } from '../../dominio/fiscal/DatosFiscales';
import type { ConsultaDatosFiscales, RepositorioDatosFiscales } from '../../dominio/fiscal/repositorios';
import { traducirErrorBD } from '../erroresBD';

type Fila = Record<string, unknown>;

const SELECT_VIGENTE = `SELECT e.id AS emisor_id, e.razon_social, e.ruc, e.direccion_fiscal, e.version,
                               r.id AS representante_id, r.nombres, r.dni, r.cargo
                          FROM tab_e e
                          JOIN tab_rl r ON r.emisor_id = e.id AND r.activo
                         WHERE e.activo`;

function aDatos(f: Fila): DatosFiscalesGuardados {
  return {
    emisorId: Number(f.emisor_id),
    representanteId: Number(f.representante_id),
    version: Number(f.version),
    razonSocial: String(f.razon_social),
    ruc: String(f.ruc),
    direccionFiscal: String(f.direccion_fiscal),
    representante: { nombres: String(f.nombres), dni: String(f.dni), cargo: String(f.cargo) },
  };
}

export class RepositorioDatosFiscalesTypeORM implements RepositorioDatosFiscales {
  constructor(private readonly em: EntityManager) {}

  async bloquearVigente(): Promise<DatosFiscalesGuardados | null> {
    const [f]: Fila[] = await this.em.query(`${SELECT_VIGENTE} FOR UPDATE OF e`);
    return f ? aDatos(f) : null;
  }

  async existeRucActivo(ruc: string): Promise<boolean> {
    const filas: Fila[] = await this.em.query(`SELECT 1 FROM tab_e WHERE ruc = $1 AND activo`, [ruc]);
    return filas.length > 0;
  }

  async registrar(d: DatosFiscales): Promise<{ emisorId: number; representanteId: number }> {
    try {
      const [e]: Fila[] = await this.em.query(
        `INSERT INTO tab_e (razon_social, ruc, direccion_fiscal) VALUES ($1, $2, $3) RETURNING id`,
        [d.razonSocial, d.ruc, d.direccionFiscal],
      );
      const [r]: Fila[] = await this.em.query(
        `INSERT INTO tab_rl (emisor_id, nombres, dni, cargo) VALUES ($1, $2, $3, $4) RETURNING id`,
        [e.id, d.representante.nombres, d.representante.dni, d.representante.cargo],
      );
      return { emisorId: Number(e.id), representanteId: Number(r.id) };
    } catch (error) {
      throw traducirErrorBD(error);
    }
  }

  async actualizar(emisorId: number, representanteId: number, d: DatosFiscales): Promise<number> {
    const [[e]]: [Fila[], number] = await this.em.query(
      `UPDATE tab_e SET razon_social = $2, ruc = $3, direccion_fiscal = $4, version = version + 1
        WHERE id = $1 RETURNING version`,
      [emisorId, d.razonSocial, d.ruc, d.direccionFiscal],
    );
    await this.em.query(`UPDATE tab_rl SET nombres = $2, dni = $3, cargo = $4 WHERE id = $1`, [
      representanteId,
      d.representante.nombres,
      d.representante.dni,
      d.representante.cargo,
    ]);
    return Number(e.version);
  }

  async darDeBaja(emisorId: number, representanteId: number): Promise<void> {
    await this.em.query(`UPDATE tab_rl SET activo = FALSE WHERE id = $1`, [representanteId]);
    await this.em.query(`UPDATE tab_e SET activo = FALSE, version = version + 1 WHERE id = $1`, [emisorId]);
  }
}

export class ConsultaDatosFiscalesTypeORM implements ConsultaDatosFiscales {
  constructor(private readonly ds: DataSource) {}

  async vigente(): Promise<DatosFiscalesGuardados | null> {
    const [f]: Fila[] = await this.ds.query(SELECT_VIGENTE);
    return f ? aDatos(f) : null;
  }
}
