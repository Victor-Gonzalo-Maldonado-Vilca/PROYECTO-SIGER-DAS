import { ErrorDominio } from '../../dominio/compartido/errores';
import { validarRangoFechas } from '../../dominio/ordenes/ConformidadServicio';
import type { ConsultaConformidades } from '../../dominio/ordenes/repositorios';
import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import { autorizar } from '../seguridad/autorizar';

/** Consultas de solo lectura de INT-075 (SEL-04, TBL-05/06/07 y listado). */
export class ConsultarConformidades {
  constructor(private readonly consulta: ConsultaConformidades) {}

  /** Paso 3: SEL-04 solo con órdenes aptas. */
  ordenesAptas(usuario: UsuarioAutenticado | undefined) {
    autorizar(usuario, Modulos.ORDENES_SERVICIO);
    return this.consulta.ordenesAptas();
  }

  /** Paso 5: consulta de cliente, vehículo y detalle del servicio. */
  async resumenOrden(usuario: UsuarioAutenticado | undefined, ordenId: number) {
    autorizar(usuario, Modulos.ORDENES_SERVICIO);
    const resumen = await this.consulta.resumenOrden(ordenId);
    if (!resumen) throw new ErrorDominio('MSG-05', 'La orden de servicio no existe.', 'ordenId');
    return resumen;
  }

  /** ILA-0076 pasos 3 a 8: INP-18, INP-19 e INP-20; el total de LBL-06 es la cantidad de filas. */
  async listar(usuario: UsuarioAutenticado | undefined, filtro: { texto?: unknown; desde?: unknown; hasta?: unknown } = {}) {
    autorizar(usuario, Modulos.ORDENES_SERVICIO);
    const rango = validarRangoFechas(filtro.desde, filtro.hasta);
    const texto = typeof filtro.texto === 'string' ? filtro.texto.trim() : '';
    const filas = await this.consulta.listar({ texto: texto || undefined, ...rango });
    return { total: filas.length, filas };
  }

  /** Paso 9: documento completo en solo lectura. */
  async detalle(usuario: UsuarioAutenticado | undefined, conformidadId: number) {
    autorizar(usuario, Modulos.ORDENES_SERVICIO);
    const d = await this.consulta.detalle(conformidadId);
    if (!d) throw new ErrorDominio('NO-ENCONTRADO', 'Conformidad no encontrada.');
    return d;
  }

  async firma(usuario: UsuarioAutenticado | undefined, conformidadId: number) {
    autorizar(usuario, Modulos.ORDENES_SERVICIO);
    const png = await this.consulta.firma(conformidadId);
    if (!png) throw new ErrorDominio('NO-ENCONTRADO', 'Conformidad no encontrada.');
    return png;
  }
}
