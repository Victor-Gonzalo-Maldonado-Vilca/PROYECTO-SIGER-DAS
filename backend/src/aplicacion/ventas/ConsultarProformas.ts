import { ErrorDominio } from '../../dominio/compartido/errores';
import type { ConsultaOrdenes } from '../../dominio/ordenes/repositorios';
import { Modulos, Rol, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import { calcularTotales } from '../../dominio/comprobantes/Comprobante';
import { EstadoProforma, esEditable, esEliminable } from '../../dominio/ventas/Proforma';
import type { ConsultaProformas } from '../../dominio/ventas/repositorios';
import { autorizar } from '../seguridad/autorizar';

/**
 * ILA-0084 / CU-VEN-02 — Consultar proformas (TBL-14, INT_084_DETALLE) y los
 * selectores de INT-083: SEL-04 órdenes, clientes, SEL-05 repuestos y los
 * repuestos ya imputados a la orden (tab_DOR), para presupuestar lo usado.
 * Solo lectura (RN-VEN-03).
 */
export class ConsultarProformas {
  constructor(
    private readonly consulta: ConsultaProformas,
    private readonly ordenes: ConsultaOrdenes,
  ) {}

  /** INP-25 (N.° de proforma u orden) y SEL-09 (estado; vacío = TODOS). */
  async listar(usuario: UsuarioAutenticado | undefined, texto?: unknown, estado?: unknown) {
    const u = autorizar(usuario, Modulos.VENTAS);
    const t = typeof texto === 'string' ? texto.trim() : '';
    const e = typeof estado === 'string' ? estado.toUpperCase() : '';
    const filtroEstado = (Object.values(EstadoProforma) as string[]).includes(e) ? (e as EstadoProforma) : undefined;
    const filas = await this.consulta.listar({ texto: t || undefined, estado: filtroEstado });
    return filas.map((f) => ({
      ...f,
      // Acciones habilitadas por fila (BTN-03 Editar / BTN-04 Eliminar)
      editable: esEditable(f.estado) && !f.facturada,
      eliminable: u.rol === Rol.GERENTE && esEliminable(f.estado) && !f.facturada,
    }));
  }

  /** BTN-05 Ver detalle: partidas y desglose de LBL-10. */
  async detalle(usuario: UsuarioAutenticado | undefined, id: number) {
    autorizar(usuario, Modulos.VENTAS);
    const d = await this.consulta.detalle(id);
    if (!d) throw new ErrorDominio('NO-ENCONTRADO', 'La proforma no existe.');
    return { ...d, ...calcularTotales(d.partidas.reduce((s, p) => s + p.subtotal, 0)), editable: esEditable(d.estado) && !d.facturada };
  }

  ordenesPresupuestables(usuario: UsuarioAutenticado | undefined) {
    autorizar(usuario, Modulos.VENTAS);
    return this.consulta.ordenesPresupuestables();
  }

  clientes(usuario: UsuarioAutenticado | undefined, texto?: unknown) {
    autorizar(usuario, Modulos.VENTAS);
    const t = typeof texto === 'string' ? texto.trim() : '';
    return this.consulta.clientes(t || undefined);
  }

  catalogoRepuestos(usuario: UsuarioAutenticado | undefined) {
    autorizar(usuario, Modulos.VENTAS);
    return this.ordenes.catalogoRepuestos();
  }

  /** Repuestos imputados a la orden (ILA-0005), para cargarlos en la proforma. */
  repuestosDeOrden(usuario: UsuarioAutenticado | undefined, ordenId: number) {
    autorizar(usuario, Modulos.VENTAS);
    return this.ordenes.repuestos(ordenId);
  }
}
