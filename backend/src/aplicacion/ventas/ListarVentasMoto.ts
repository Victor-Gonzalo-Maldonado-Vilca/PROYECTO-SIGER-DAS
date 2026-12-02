import { Modulos, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import type {
  ConsultaVentasMoto,
  FilaClienteBusqueda,
  FilaVentaMoto,
  FiltroVentasMoto,
} from '../../dominio/ventas/repositorios';
import { autorizar } from '../seguridad/autorizar';

export const MSG_49 = 'No se encontraron ventas de motos registradas en el sistema.';
export const MSG_50 =
  'No se encontraron ventas que coincidan con el criterio de búsqueda ingresado. Verifique el dato e intente nuevamente.';

export interface ListadoVentasMoto {
  ventas: FilaVentaMoto[];
  /** LBL-06: total de registros. */
  total: number;
  /** MSG-49 sin filtros o MSG-50 con filtros, solo cuando no hay filas. */
  mensaje: { codigo: 'MSG-49' | 'MSG-50'; texto: string } | null;
}

const limpiar = (v: unknown): string | undefined => (typeof v === 'string' && v.trim() ? v.trim() : undefined);

/**
 * Listado de ventas de motos (ILA-0013 y paso 9 de ILA-0012 / paso 2 de ILA-0017)
 * y búsqueda de clientes para la asociación (TBL-12, ILA-0017).
 * Son consultas: usan repositorios de lectura sin transacción de escritura
 * (mismo criterio que PRO-07: separar lecturas de modificaciones).
 */
export class ListarVentasMoto {
  constructor(private readonly consulta: ConsultaVentasMoto) {}

  async ejecutar(
    usuarioSesion: UsuarioAutenticado | undefined,
    entrada: Partial<Record<keyof FiltroVentasMoto, unknown>> = {},
  ): Promise<FilaVentaMoto[]> {
    return (await this.listado(usuarioSesion, entrada)).ventas;
  }

  /** ILA-0013: INP-36/37/38/01 como filtros opcionales, LBL-06 y MSG-49/MSG-50. */
  async listado(
    usuarioSesion: UsuarioAutenticado | undefined,
    entrada: Partial<Record<keyof FiltroVentasMoto, unknown>> = {},
  ): Promise<ListadoVentasMoto> {
    autorizar(usuarioSesion, Modulos.VENTAS);
    const filtro: FiltroVentasMoto = {
      texto: limpiar(entrada.texto),
      nroVenta: limpiar(entrada.nroVenta),
      numeroMotor: limpiar(entrada.numeroMotor),
      numeroChasis: limpiar(entrada.numeroChasis),
      cliente: limpiar(entrada.cliente),
      soloSinCliente: entrada.soloSinCliente === true,
    };
    const ventas = await this.consulta.listar(filtro);
    const conFiltro = Boolean(filtro.texto ?? filtro.nroVenta ?? filtro.numeroMotor ?? filtro.numeroChasis ?? filtro.cliente);
    const mensaje =
      ventas.length > 0 || filtro.soloSinCliente
        ? null
        : conFiltro
          ? { codigo: 'MSG-50' as const, texto: MSG_50 }
          : { codigo: 'MSG-49' as const, texto: MSG_49 };
    return { ventas, total: ventas.length, mensaje };
  }

  /** CU-VEN-10 paso 6. Un criterio vacío devuelve lista vacía (no se lista todo el padrón). */
  async buscarClientes(usuarioSesion: UsuarioAutenticado | undefined, texto?: string): Promise<FilaClienteBusqueda[]> {
    autorizar(usuarioSesion, Modulos.VENTAS);
    const criterio = texto?.trim() ?? '';
    return criterio.length >= 2 ? this.consulta.buscarClientes(criterio) : [];
  }
}
