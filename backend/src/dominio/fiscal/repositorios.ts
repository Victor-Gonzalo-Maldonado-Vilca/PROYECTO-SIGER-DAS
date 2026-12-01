import type { DatosFiscales, DatosFiscalesGuardados } from './DatosFiscales';

/** Repositorio transaccional de tab_e y tab_rl. */
export interface RepositorioDatosFiscales {
  /** Emisor activo con su representante, bloqueado (FOR UPDATE) hasta el COMMIT. */
  bloquearVigente(): Promise<DatosFiscalesGuardados | null>;
  existeRucActivo(ruc: string): Promise<boolean>;
  registrar(datos: DatosFiscales): Promise<{ emisorId: number; representanteId: number }>;
  /** Actualiza ambas tablas y devuelve la nueva versión. */
  actualizar(emisorId: number, representanteId: number, datos: DatosFiscales): Promise<number>;
  /** Baja lógica (activo = false) de la empresa y del representante. */
  darDeBaja(emisorId: number, representanteId: number): Promise<void>;
}

/** Lectura de solo consulta (ILA-0072). */
export interface ConsultaDatosFiscales {
  vigente(): Promise<DatosFiscalesGuardados | null>;
}
