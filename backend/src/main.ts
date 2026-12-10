import { config } from './config';
import { crearFuenteDatos } from './acceso_datos/fuenteDatos';
import { ConsultaClientesTypeORM } from './acceso_datos/repositorios/clientes';
import { ConsultaComprobantesTypeORM } from './acceso_datos/repositorios/comprobantes';
import { ConsultaInventarioTypeORM } from './acceso_datos/repositorios/inventario';
import { ConsultarInventario } from './aplicacion/inventario/ConsultarInventario';
import { GestionarAlertasStock } from './aplicacion/inventario/GestionarAlertasStock';
import { GestionarCategorias } from './aplicacion/inventario/GestionarCategorias';
import { RegistrarMovimientos } from './aplicacion/inventario/RegistrarMovimientos';
import { RegistrarVentaRepuesto } from './aplicacion/inventario/RegistrarVentaRepuesto';
import { ConsultaDatosFiscalesTypeORM } from './acceso_datos/repositorios/datosFiscales';
import { ActualizarDatosFiscales } from './aplicacion/fiscal/ActualizarDatosFiscales';
import { ConsultarDatosFiscales } from './aplicacion/fiscal/ConsultarDatosFiscales';
import { EliminarDatosFiscales } from './aplicacion/fiscal/EliminarDatosFiscales';
import { RegistrarDatosFiscales } from './aplicacion/fiscal/RegistrarDatosFiscales';
import { ConsultaProveedoresTypeORM } from './acceso_datos/repositorios/proveedores';
import { EliminarProveedor } from './aplicacion/proveedores/EliminarProveedor';
import { ActualizarProveedor } from './aplicacion/proveedores/ActualizarProveedor';
import { ConsultarProveedores } from './aplicacion/proveedores/ConsultarProveedores';
import { RegistrarProveedor } from './aplicacion/proveedores/RegistrarProveedor';
import { ActualizarCliente } from './aplicacion/clientes/ActualizarCliente';
import { ConsultarClientes } from './aplicacion/clientes/ConsultarClientes';
import { InhabilitarCliente } from './aplicacion/clientes/InhabilitarCliente';
import { RegistrarCliente } from './aplicacion/clientes/RegistrarCliente';
import { ConsultaConformidadesTypeORM, ConsultaOrdenesTypeORM } from './acceso_datos/repositorios/ordenes';
import { ConsultarOrdenes } from './aplicacion/ordenes/ConsultarOrdenes';
import { RegistrarOrdenServicio } from './aplicacion/ordenes/RegistrarOrdenServicio';
import { ActualizarOrdenServicio } from './aplicacion/ordenes/ActualizarOrdenServicio';
import { ImputarRepuestosOrden } from './aplicacion/ordenes/ImputarRepuestosOrden';
import { ModificarRepuestosOrden } from './aplicacion/ordenes/ModificarRepuestosOrden';
import { VincularComprobanteOrden } from './aplicacion/ordenes/VincularComprobanteOrden';
import { ConsultarProformas } from './aplicacion/ventas/ConsultarProformas';
import { GestionarProformas } from './aplicacion/ventas/GestionarProformas';
import { ConsultaProformasTypeORM } from './acceso_datos/repositorios/proformas';
import { ConsultaPersonalTypeORM } from './acceso_datos/repositorios/personal';
import { ActualizarEmpleado } from './aplicacion/personal/ActualizarEmpleado';
import { ConsultarEmpleados } from './aplicacion/personal/ConsultarEmpleados';
import { EliminarEmpleado } from './aplicacion/personal/EliminarEmpleado';
import { ConsultarSueldos } from './aplicacion/personal/ConsultarSueldos';
import { RegistrarSueldo } from './aplicacion/personal/RegistrarSueldo';
import { ActualizarSueldo } from './aplicacion/personal/ActualizarSueldo';
import { EliminarSueldo } from './aplicacion/personal/EliminarSueldo';
import { ConsultaPagosSueldoTypeORM, ConsultaSueldosTypeORM } from './acceso_datos/repositorios/sueldos';
import { ConsultarPagosSueldo } from './aplicacion/personal/ConsultarPagosSueldo';
import { RegistrarPagoSueldo } from './aplicacion/personal/RegistrarPagoSueldo';
import { RegistrarEmpleado } from './aplicacion/personal/RegistrarEmpleado';
import { ConsultaVentasMotoTypeORM } from './acceso_datos/repositorios/ventas';
import { RepositorioUsuariosTypeORM } from './acceso_datos/repositorios/usuarios';
import { UnidadDeTrabajoTypeORM } from './acceso_datos/UnidadDeTrabajoTypeORM';
import { ConsultarComprobantes } from './aplicacion/comprobantes/ConsultarComprobantes';
import { EmitirBoleta } from './aplicacion/comprobantes/EmitirBoleta';
import { EmitirFactura } from './aplicacion/comprobantes/EmitirFactura';
import { GenerarComprobante } from './aplicacion/comprobantes/GenerarComprobante';
import { EnviarComprobanteSunat } from './aplicacion/comprobantes/EnviarComprobanteSunat';
import { EliminarComprobantePendiente } from './aplicacion/comprobantes/EliminarComprobantePendiente';
import { GenerarComprobanteVentaMoto } from './aplicacion/ventas/GenerarComprobanteVentaMoto';
import { ProcesarPendientesSunat } from './aplicacion/comprobantes/ProcesarPendientesSunat';
import { ReintentarEnvio } from './aplicacion/comprobantes/ReintentarEnvio';
import { EliminarOrdenServicio } from './aplicacion/ordenes/EliminarOrdenServicio';
import { GestionarConformidad } from './aplicacion/ordenes/GestionarConformidad';
import { ConsultarConformidades } from './aplicacion/ordenes/ConsultarConformidades';
import { RegistrarConformidadServicio } from './aplicacion/ordenes/RegistrarConformidadServicio';
import { IniciarSesion } from './aplicacion/seguridad/IniciarSesion';
import { RegistrarCuenta } from './aplicacion/seguridad/RegistrarCuenta';
import { ConsultarCuentas } from './aplicacion/seguridad/ConsultarCuentas';
import { ActualizarCuenta } from './aplicacion/seguridad/ActualizarCuenta';
import { DesactivarCuenta } from './aplicacion/seguridad/DesactivarCuenta';
import { ConsultarPerfiles } from './aplicacion/seguridad/ConsultarPerfiles';
import { RegistrarPerfil } from './aplicacion/seguridad/RegistrarPerfil';
import { ActualizarPerfil } from './aplicacion/seguridad/ActualizarPerfil';
import { EliminarPerfil } from './aplicacion/seguridad/EliminarPerfil';
import { ConsultaPerfilesTypeORM } from './acceso_datos/repositorios/perfiles';
import { VerificarSesion } from './aplicacion/seguridad/VerificarSesion';
import { ConsultaCuentasTypeORM } from './acceso_datos/repositorios/cuentas';
import { ListarVentasMoto } from './aplicacion/ventas/ListarVentasMoto';
import { AsociarClienteVentaMoto } from './aplicacion/ventas/AsociarClienteVentaMoto';
import { EditarVentaMoto } from './aplicacion/ventas/EditarVentaMoto';
import { EliminarVentaMoto } from './aplicacion/ventas/EliminarVentaMoto';
import { RegistrarVentaMoto } from './aplicacion/ventas/RegistrarVentaMoto';
import { ConsultaTiposTransaccionTypeORM } from './acceso_datos/repositorios/tiposTransaccion';
import { RegistrarTipoTransaccion } from './aplicacion/finanzas/RegistrarTipoTransaccion';
import { ConsultarTiposTransaccion } from './aplicacion/finanzas/ConsultarTiposTransaccion';
import { ActualizarTipoTransaccion } from './aplicacion/finanzas/ActualizarTipoTransaccion';
import { EliminarTipoTransaccion } from './aplicacion/finanzas/EliminarTipoTransaccion';
import { ConsultaGastosTypeORM } from './acceso_datos/repositorios/gastos';
import { RegistrarGasto } from './aplicacion/finanzas/RegistrarGasto';
import { ConsultarGastos } from './aplicacion/finanzas/ConsultarGastos';
import { ActualizarGasto } from './aplicacion/finanzas/ActualizarGasto';
import { EliminarGasto } from './aplicacion/finanzas/EliminarGasto';
import { ConsultaIngresosTypeORM } from './acceso_datos/repositorios/ingresos';
import { RegistrarIngreso } from './aplicacion/finanzas/RegistrarIngreso';
import { EliminarIngreso } from './aplicacion/finanzas/EliminarIngreso';
import { ConsultarIngresos } from './aplicacion/finanzas/ConsultarIngresos';
import { ConsultaUtilidadTypeORM } from './acceso_datos/repositorios/utilidad';
import { CalcularUtilidad } from './aplicacion/finanzas/CalcularUtilidad';
import { ConsultaReportesTypeORM } from './acceso_datos/repositorios/reportes';
import { ConsultarReportes } from './aplicacion/finanzas/ConsultarReportes';
import { ImprimirReporte } from './aplicacion/finanzas/ImprimirReporte';
import { ExportarReporte } from './aplicacion/finanzas/ExportarReporte';
import { GeneradorPdfReporte } from './integraciones/pdf/GeneradorPdfReporte';
import { EliminarReporte } from './aplicacion/finanzas/EliminarReporte';
import { ConsultaModelosVendidosTypeORM } from './acceso_datos/repositorios/modelosVendidos';
import { ConsultarModelosMasVendidos } from './aplicacion/finanzas/ConsultarModelosMasVendidos';
import { ConsultaProductosVendidosTypeORM } from './acceso_datos/repositorios/productosVendidos';
import { ConsultarProductosMasVendidos } from './aplicacion/finanzas/ConsultarProductosMasVendidos';
import { GenerarReporteFinanciero } from './aplicacion/finanzas/GenerarReporteFinanciero';
import { crearApp } from './comunicacion/http/app';
import { ServicioHashBcrypt, ServicioTokenJwt } from './comunicacion/seguridad/adaptadores';
import { iniciarJobReintentos } from './integraciones/JobReintentos';
import {
  MODOS_SUNAT,
  ServicioTributarioSimulado,
  type ModoSunatSimulado,
} from './integraciones/sunat/ServicioTributarioSimulado';

/**
 * Punto de entrada (composición). Aquí, y solo aquí, se conectan las
 * implementaciones concretas (TypeORM, bcrypt, JWT, SUNAT) con los casos de uso.
 */
async function iniciar() {
  const ds = crearFuenteDatos();
  await ds.initialize();
  console.log(`[SIGER] Conectado a ${config.db.nombre} en ${config.db.host}:${config.db.puerto}`);
  if (config.modoProd) {
    console.warn('[SIGER] MODO PROD: conectado a la base de PRODUCCIÓN. Todo lo que guardes aquí es real.');
  }

  const tokens = new ServicioTokenJwt(config.jwt.secreto, config.jwt.expiraEn);
  const uow = new UnidadDeTrabajoTypeORM(ds);

  // Integración SUNAT: simulador hasta elegir el proveedor OSE/PSE.
  const modo = MODOS_SUNAT.includes(config.sunat.modoSimulado as ModoSunatSimulado)
    ? (config.sunat.modoSimulado as ModoSunatSimulado)
    : 'NORMAL';
  const sunat = new ServicioTributarioSimulado(modo);
  console.log(`[SIGER] SUNAT: adaptador SIMULADO en modo ${modo}`);
  const procesadorSunat = new ProcesarPendientesSunat(uow, sunat);

  const app = crearApp(
    {
      iniciarSesion: new IniciarSesion(new RepositorioUsuariosTypeORM(ds), new ServicioHashBcrypt(), tokens),
      registrarCuenta: new RegistrarCuenta(uow, new ServicioHashBcrypt()),
      consultarCuentas: new ConsultarCuentas(new ConsultaCuentasTypeORM(ds)),
      actualizarCuenta: new ActualizarCuenta(uow, new ServicioHashBcrypt()),
      desactivarCuenta: new DesactivarCuenta(uow),
      registrarPerfil: new RegistrarPerfil(uow),
      consultarPerfiles: new ConsultarPerfiles(new ConsultaPerfilesTypeORM(ds)),
      actualizarPerfil: new ActualizarPerfil(uow),
      eliminarPerfil: new EliminarPerfil(uow),
      verificarSesion: new VerificarSesion(new RepositorioUsuariosTypeORM(ds)),
      registrarVentaMoto: new RegistrarVentaMoto(uow),
      listarVentasMoto: new ListarVentasMoto(new ConsultaVentasMotoTypeORM(ds)),
      asociarCliente: new AsociarClienteVentaMoto(uow),
      editarVentaMoto: new EditarVentaMoto(uow),
      eliminarVentaMoto: new EliminarVentaMoto(uow),
      gestionarProformas: new GestionarProformas(uow),
      consultarProformas: new ConsultarProformas(new ConsultaProformasTypeORM(ds), new ConsultaOrdenesTypeORM(ds)),
      registrarOrden: new RegistrarOrdenServicio(uow),
      actualizarOrden: new ActualizarOrdenServicio(uow),
      eliminarOrden: new EliminarOrdenServicio(uow),
      gestionarConformidad: new GestionarConformidad(uow),
      imputarRepuestos: new ImputarRepuestosOrden(uow),
      modificarRepuestos: new ModificarRepuestosOrden(uow),
      vincularComprobante: new VincularComprobanteOrden(uow, new ConsultaOrdenesTypeORM(ds), new ConsultaComprobantesTypeORM(ds)),
      consultarOrdenes: new ConsultarOrdenes(new ConsultaOrdenesTypeORM(ds)),
      registrarConformidad: new RegistrarConformidadServicio(uow),
      consultarConformidades: new ConsultarConformidades(new ConsultaConformidadesTypeORM(ds)),
      emitirBoleta: new EmitirBoleta(uow, procesadorSunat),
      emitirFactura: new EmitirFactura(uow, procesadorSunat),
      generarComprobante: new GenerarComprobante(uow, procesadorSunat),
      enviarComprobanteSunat: new EnviarComprobanteSunat(uow, procesadorSunat),
      eliminarComprobantePendiente: new EliminarComprobantePendiente(uow),
      generarComprobanteVentaMoto: new GenerarComprobanteVentaMoto(uow),
      consultarComprobantes: new ConsultarComprobantes(new ConsultaComprobantesTypeORM(ds), uow),
      reintentarEnvio: new ReintentarEnvio(procesadorSunat),
      registrarProveedor: new RegistrarProveedor(uow),
      actualizarProveedor: new ActualizarProveedor(uow),
      eliminarProveedor: new EliminarProveedor(uow),
      consultarProveedores: new ConsultarProveedores(new ConsultaProveedoresTypeORM(ds)),
      registrarTipoTransaccion: new RegistrarTipoTransaccion(uow),
      actualizarTipoTransaccion: new ActualizarTipoTransaccion(uow),
      eliminarTipoTransaccion: new EliminarTipoTransaccion(uow),
      consultarTiposTransaccion: new ConsultarTiposTransaccion(new ConsultaTiposTransaccionTypeORM(ds)),
      registrarGasto: new RegistrarGasto(uow),
      actualizarGasto: new ActualizarGasto(uow),
      eliminarGasto: new EliminarGasto(uow),
      consultarGastos: new ConsultarGastos(new ConsultaGastosTypeORM(ds)),
      registrarIngreso: new RegistrarIngreso(uow),
      eliminarIngreso: new EliminarIngreso(uow),
      consultarIngresos: new ConsultarIngresos(new ConsultaIngresosTypeORM(ds)),
      calcularUtilidad: new CalcularUtilidad(new ConsultaUtilidadTypeORM(ds)),
      generarReporteFinanciero: new GenerarReporteFinanciero(uow),
      consultarReportes: new ConsultarReportes(new ConsultaReportesTypeORM(ds)),
      imprimirReporte: new ImprimirReporte(uow),
      exportarReporte: new ExportarReporte(
        uow,
        new ConsultarReportes(new ConsultaReportesTypeORM(ds)),
        new GeneradorPdfReporte(),
      ),
      eliminarReporte: new EliminarReporte(uow),
      consultarModelosMasVendidos: new ConsultarModelosMasVendidos(new ConsultaModelosVendidosTypeORM(ds)),
      consultarProductosMasVendidos: new ConsultarProductosMasVendidos(new ConsultaProductosVendidosTypeORM(ds)),
      registrarCliente: new RegistrarCliente(uow),
      actualizarCliente: new ActualizarCliente(uow),
      inhabilitarCliente: new InhabilitarCliente(uow),
      consultarClientes: new ConsultarClientes(new ConsultaClientesTypeORM(ds)),
      gestionarCategorias: new GestionarCategorias(uow),
      registrarMovimientos: new RegistrarMovimientos(uow),
      registrarVentaRepuesto: new RegistrarVentaRepuesto(uow),
      registrarDatosFiscales: new RegistrarDatosFiscales(uow),
      consultarDatosFiscales: new ConsultarDatosFiscales(new ConsultaDatosFiscalesTypeORM(ds)),
      actualizarDatosFiscales: new ActualizarDatosFiscales(uow),
      eliminarDatosFiscales: new EliminarDatosFiscales(uow),
      consultarInventario: new ConsultarInventario(new ConsultaInventarioTypeORM(ds)),
      gestionarAlertasStock: new GestionarAlertasStock(uow, new ConsultaInventarioTypeORM(ds)),
      registrarEmpleado: new RegistrarEmpleado(uow),
      consultarEmpleados: new ConsultarEmpleados(new ConsultaPersonalTypeORM(ds)),
      actualizarEmpleado: new ActualizarEmpleado(uow),
      eliminarEmpleado: new EliminarEmpleado(uow),
      registrarSueldo: new RegistrarSueldo(uow),
      actualizarSueldo: new ActualizarSueldo(uow),
      eliminarSueldo: new EliminarSueldo(uow),
      consultarSueldos: new ConsultarSueldos(new ConsultaSueldosTypeORM(ds)),
      registrarPagoSueldo: new RegistrarPagoSueldo(uow),
      consultarPagosSueldo: new ConsultarPagosSueldo(new ConsultaPagosSueldoTypeORM(ds)),
      sunatSimulado: config.esProduccion ? undefined : sunat,
    },
    tokens,
    config.corsOrigen,
  );

  iniciarJobReintentos(procesadorSunat, config.jobIntervaloMs);
  console.log(`[SIGER] Job de reintentos SUNAT cada ${config.jobIntervaloMs / 1000} s`);

  app.listen(config.puerto, () => {
    console.log(`[SIGER] API escuchando en http://localhost:${config.puerto}/api`);
  });
}

iniciar().catch((error) => {
  console.error('[SIGER] No se pudo iniciar la API:', error);
  process.exit(1);
});
