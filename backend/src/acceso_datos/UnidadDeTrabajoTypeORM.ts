import type { DataSource } from 'typeorm';
import type { RepositoriosTransaccionales, UnidadDeTrabajo } from '../aplicacion/puertos/UnidadDeTrabajo';
import { RepositorioAuditoriaTypeORM } from './repositorios/auditoria';
import { RepositorioClientesTypeORM } from './repositorios/clientes';
import { RepositorioDatosFiscalesTypeORM } from './repositorios/datosFiscales';
import { RepositorioVentasRepuestoTypeORM } from './repositorios/ventasRepuesto';
import { RepositorioInventarioTypeORM } from './repositorios/inventario';
import {
  RepositorioComprobantesTypeORM,
  RepositorioPendientesTypeORM,
  RepositorioTransaccionesFacturablesTypeORM,
} from './repositorios/comprobantes';
import { RepositorioGastosTypeORM } from './repositorios/gastos';
import { RepositorioIngresosTypeORM } from './repositorios/ingresos';
import { RepositorioReportesTypeORM } from './repositorios/reportes';
import {
  RepositorioConformidadesTypeORM,
  RepositorioHistorialOrdenTypeORM,
  RepositorioOrdenesServicioTypeORM,
  RepositorioRepuestosOrdenTypeORM,
} from './repositorios/ordenes';
import { RepositorioCuentasTypeORM } from './repositorios/cuentas';
import { RepositorioPerfilesTypeORM } from './repositorios/perfiles';
import { RepositorioPersonalTypeORM } from './repositorios/personal';
import { RepositorioPagosSueldoTypeORM, RepositorioSueldosTypeORM } from './repositorios/sueldos';
import { RepositorioProveedoresTypeORM } from './repositorios/proveedores';
import { RepositorioProformasTypeORM } from './repositorios/proformas';
import { RepositorioTiposTransaccionTypeORM } from './repositorios/tiposTransaccion';
import { RepositorioMotosTypeORM, RepositorioVentasMotoTypeORM } from './repositorios/ventas';

/**
 * Implementación de la Unidad de Trabajo (UOW, Hito 3 Fig. 2) con PostgreSQL.
 * DataSource.transaction() ejecuta BEGIN; si el trabajo termina bien hace COMMIT,
 * y si lanza un error hace ROLLBACK y relanza el error.
 * Todos los repositorios reciben el MISMO EntityManager -> misma transacción.
 */
export class UnidadDeTrabajoTypeORM implements UnidadDeTrabajo {
  constructor(private readonly ds: DataSource) {}

  ejecutar<T>(trabajo: (repos: RepositoriosTransaccionales) => Promise<T>): Promise<T> {
    return this.ds.transaction(async (em) =>
      trabajo({
        motos: new RepositorioMotosTypeORM(em),
        clientes: new RepositorioClientesTypeORM(em),
        ventasMoto: new RepositorioVentasMotoTypeORM(em),
        proformas: new RepositorioProformasTypeORM(em),
        ordenes: new RepositorioOrdenesServicioTypeORM(em),
        historialOrden: new RepositorioHistorialOrdenTypeORM(em),
        repuestosOrden: new RepositorioRepuestosOrdenTypeORM(em),
        conformidades: new RepositorioConformidadesTypeORM(em),
        transacciones: new RepositorioTransaccionesFacturablesTypeORM(em),
        comprobantes: new RepositorioComprobantesTypeORM(em),
        pendientes: new RepositorioPendientesTypeORM(em),
        inventario: new RepositorioInventarioTypeORM(em),
        personal: new RepositorioPersonalTypeORM(em),
        sueldos: new RepositorioSueldosTypeORM(em),
        pagosSueldo: new RepositorioPagosSueldoTypeORM(em),
        cuentas: new RepositorioCuentasTypeORM(em),
        perfiles: new RepositorioPerfilesTypeORM(em),
        proveedores: new RepositorioProveedoresTypeORM(em),
        tiposTransaccion: new RepositorioTiposTransaccionTypeORM(em),
        gastos: new RepositorioGastosTypeORM(em),
        ingresos: new RepositorioIngresosTypeORM(em),
        reportes: new RepositorioReportesTypeORM(em),
        ventasRepuesto: new RepositorioVentasRepuestoTypeORM(em),
        datosFiscales: new RepositorioDatosFiscalesTypeORM(em),
        auditoria: new RepositorioAuditoriaTypeORM(em),
      }),
    );
  }
}
