import type { RepositorioAuditoria } from '../../dominio/auditoria/RepositorioAuditoria';
import type { RepositorioClientes } from '../../dominio/clientes/repositorios';
import type {
  RepositorioComprobantes,
  RepositorioPendientes,
  RepositorioTransaccionesFacturables,
} from '../../dominio/comprobantes/repositorios';
import type {
  RepositorioConformidades,
  RepositorioHistorialOrden,
  RepositorioOrdenesServicio,
  RepositorioRepuestosOrden,
} from '../../dominio/ordenes/repositorios';
import type { RepositorioReportes } from '../../dominio/finanzas/ReporteFinanciero';
import type { RepositorioGastos, RepositorioIngresos, RepositorioTiposTransaccion } from '../../dominio/finanzas/repositorios';
import type { RepositorioProveedores } from '../../dominio/proveedores/repositorios';
import type { RepositorioDatosFiscales } from '../../dominio/fiscal/repositorios';
import type { RepositorioInventario } from '../../dominio/inventario/repositorios';
import type {
  RepositorioPagosSueldo,
  RepositorioPersonal,
  RepositorioSueldos,
} from '../../dominio/personal/repositorios';
import type { RepositorioCuentas, RepositorioPerfiles } from '../../dominio/seguridad/repositorios';
import type {
  RepositorioMotos,
  RepositorioProformas,
  RepositorioVentasMoto,
  RepositorioVentasRepuesto,
} from '../../dominio/ventas/repositorios';

/**
 * Repositorios que comparten UNA misma transacción.
 * Al agregar un módulo nuevo, añadir aquí sus repositorios transaccionales.
 */
export interface RepositoriosTransaccionales {
  motos: RepositorioMotos;
  clientes: RepositorioClientes;
  ventasMoto: RepositorioVentasMoto;
  proformas: RepositorioProformas;
  ordenes: RepositorioOrdenesServicio;
  historialOrden: RepositorioHistorialOrden;
  repuestosOrden: RepositorioRepuestosOrden;
  conformidades: RepositorioConformidades;
  transacciones: RepositorioTransaccionesFacturables;
  comprobantes: RepositorioComprobantes;
  pendientes: RepositorioPendientes;
  inventario: RepositorioInventario;
  personal: RepositorioPersonal;
  sueldos: RepositorioSueldos;
  pagosSueldo: RepositorioPagosSueldo;
  cuentas: RepositorioCuentas;
  perfiles: RepositorioPerfiles;
  proveedores: RepositorioProveedores;
  tiposTransaccion: RepositorioTiposTransaccion;
  gastos: RepositorioGastos;
  ingresos: RepositorioIngresos;
  reportes: RepositorioReportes;
  ventasRepuesto: RepositorioVentasRepuesto;
  datosFiscales: RepositorioDatosFiscales;
  auditoria: RepositorioAuditoria;
}

/**
 * Coordinación transaccional (decisión PRO-02 del Hito 3):
 *  - La capa de Aplicación DELIMITA la transacción llamando a ejecutar().
 *  - La capa de Acceso a Datos la IMPLEMENTA (BEGIN / COMMIT / ROLLBACK).
 * Si `trabajo` lanza cualquier error, se hace rollback completo (RNF-0004).
 */
export interface UnidadDeTrabajo {
  ejecutar<T>(trabajo: (repos: RepositoriosTransaccionales) => Promise<T>): Promise<T>;
}
