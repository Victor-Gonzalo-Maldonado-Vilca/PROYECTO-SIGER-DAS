import { Router, type NextFunction, type Request, type Response } from 'express';
import type { ConsultarComprobantes } from '../../aplicacion/comprobantes/ConsultarComprobantes';
import type { EmitirBoleta } from '../../aplicacion/comprobantes/EmitirBoleta';
import type { EmitirFactura } from '../../aplicacion/comprobantes/EmitirFactura';
import type { GenerarComprobante } from '../../aplicacion/comprobantes/GenerarComprobante';
import type { EnviarComprobanteSunat } from '../../aplicacion/comprobantes/EnviarComprobanteSunat';
import type { EliminarComprobantePendiente } from '../../aplicacion/comprobantes/EliminarComprobantePendiente';
import type { GenerarComprobanteVentaMoto } from '../../aplicacion/ventas/GenerarComprobanteVentaMoto';
import { leerFlujo } from '../../aplicacion/comprobantes/ConsultarComprobantes';
import type { ReintentarEnvio } from '../../aplicacion/comprobantes/ReintentarEnvio';
import { MODOS_SUNAT, type ServicioTributarioSimulado } from '../../integraciones/sunat/ServicioTributarioSimulado';
import type { ConsultarConformidades } from '../../aplicacion/ordenes/ConsultarConformidades';
import type { ConsultarOrdenes } from '../../aplicacion/ordenes/ConsultarOrdenes';
import type { RegistrarOrdenServicio } from '../../aplicacion/ordenes/RegistrarOrdenServicio';
import type { EliminarOrdenServicio } from '../../aplicacion/ordenes/EliminarOrdenServicio';
import type { GestionarConformidad } from '../../aplicacion/ordenes/GestionarConformidad';
import type { ActualizarOrdenServicio } from '../../aplicacion/ordenes/ActualizarOrdenServicio';
import type { ImputarRepuestosOrden } from '../../aplicacion/ordenes/ImputarRepuestosOrden';
import type { ModificarRepuestosOrden } from '../../aplicacion/ordenes/ModificarRepuestosOrden';
import type { VincularComprobanteOrden } from '../../aplicacion/ordenes/VincularComprobanteOrden';
import type { RegistrarConformidadServicio } from '../../aplicacion/ordenes/RegistrarConformidadServicio';
import type { EliminarProveedor } from '../../aplicacion/proveedores/EliminarProveedor';
import type { ActualizarProveedor } from '../../aplicacion/proveedores/ActualizarProveedor';
import type { ConsultarProveedores } from '../../aplicacion/proveedores/ConsultarProveedores';
import type { RegistrarProveedor } from '../../aplicacion/proveedores/RegistrarProveedor';
import { leerCuerpoProveedor, leerIdProveedor } from './esquemas/proveedores';
import { leerCuerpoGasto, leerIdGasto } from './esquemas/gastos';
import { leerCuerpoReporte, leerIdReporte } from './esquemas/reportes';
import type { ConsultarReportes } from '../../aplicacion/finanzas/ConsultarReportes';
import type { ImprimirReporte } from '../../aplicacion/finanzas/ImprimirReporte';
import type { ExportarReporte } from '../../aplicacion/finanzas/ExportarReporte';
import type { EliminarReporte } from '../../aplicacion/finanzas/EliminarReporte';
import type { GenerarReporteFinanciero } from '../../aplicacion/finanzas/GenerarReporteFinanciero';
import type { ConsultarModelosMasVendidos } from '../../aplicacion/finanzas/ConsultarModelosMasVendidos';
import type { ConsultarProductosMasVendidos } from '../../aplicacion/finanzas/ConsultarProductosMasVendidos';
import type { CalcularUtilidad } from '../../aplicacion/finanzas/CalcularUtilidad';
import { leerCuerpoIngreso, leerIdIngreso } from './esquemas/ingresos';
import type { RegistrarIngreso } from '../../aplicacion/finanzas/RegistrarIngreso';
import type { EliminarIngreso } from '../../aplicacion/finanzas/EliminarIngreso';
import type { ConsultarIngresos } from '../../aplicacion/finanzas/ConsultarIngresos';
import type { RegistrarGasto } from '../../aplicacion/finanzas/RegistrarGasto';
import type { ConsultarGastos } from '../../aplicacion/finanzas/ConsultarGastos';
import type { ActualizarGasto } from '../../aplicacion/finanzas/ActualizarGasto';
import type { EliminarGasto } from '../../aplicacion/finanzas/EliminarGasto';
import { leerCuerpoTipoTransaccion, leerIdTipoTransaccion } from './esquemas/tiposTransaccion';
import type { RegistrarTipoTransaccion } from '../../aplicacion/finanzas/RegistrarTipoTransaccion';
import type { ConsultarTiposTransaccion } from '../../aplicacion/finanzas/ConsultarTiposTransaccion';
import type { ActualizarTipoTransaccion } from '../../aplicacion/finanzas/ActualizarTipoTransaccion';
import type { EliminarTipoTransaccion } from '../../aplicacion/finanzas/EliminarTipoTransaccion';
import type { ActualizarCliente } from '../../aplicacion/clientes/ActualizarCliente';
import type { ConsultarClientes } from '../../aplicacion/clientes/ConsultarClientes';
import type { InhabilitarCliente } from '../../aplicacion/clientes/InhabilitarCliente';
import type { RegistrarCliente } from '../../aplicacion/clientes/RegistrarCliente';
import type { ConsultarInventario } from '../../aplicacion/inventario/ConsultarInventario';
import type { GestionarCategorias } from '../../aplicacion/inventario/GestionarCategorias';
import type { GestionarAlertasStock } from '../../aplicacion/inventario/GestionarAlertasStock';
import type { RegistrarMovimientos } from '../../aplicacion/inventario/RegistrarMovimientos';
import type { RegistrarVentaRepuesto } from '../../aplicacion/inventario/RegistrarVentaRepuesto';
import type { ActualizarDatosFiscales } from '../../aplicacion/fiscal/ActualizarDatosFiscales';
import type { ConsultarDatosFiscales } from '../../aplicacion/fiscal/ConsultarDatosFiscales';
import type { EliminarDatosFiscales } from '../../aplicacion/fiscal/EliminarDatosFiscales';
import type { RegistrarDatosFiscales } from '../../aplicacion/fiscal/RegistrarDatosFiscales';
import type { IniciarSesion } from '../../aplicacion/seguridad/IniciarSesion';
import type { RegistrarCuenta } from '../../aplicacion/seguridad/RegistrarCuenta';
import type { ConsultarCuentas } from '../../aplicacion/seguridad/ConsultarCuentas';
import type { ActualizarCuenta } from '../../aplicacion/seguridad/ActualizarCuenta';
import type { DesactivarCuenta } from '../../aplicacion/seguridad/DesactivarCuenta';
import type { ConsultarPerfiles } from '../../aplicacion/seguridad/ConsultarPerfiles';
import type { ActualizarPerfil } from '../../aplicacion/seguridad/ActualizarPerfil';
import type { EliminarPerfil } from '../../aplicacion/seguridad/EliminarPerfil';
import type { RegistrarPerfil } from '../../aplicacion/seguridad/RegistrarPerfil';
import type { VerificarSesion } from '../../aplicacion/seguridad/VerificarSesion';
import type { ListarVentasMoto } from '../../aplicacion/ventas/ListarVentasMoto';
import type { AsociarClienteVentaMoto } from '../../aplicacion/ventas/AsociarClienteVentaMoto';
import type { EditarVentaMoto } from '../../aplicacion/ventas/EditarVentaMoto';
import type { EliminarVentaMoto } from '../../aplicacion/ventas/EliminarVentaMoto';
import type { RegistrarVentaMoto } from '../../aplicacion/ventas/RegistrarVentaMoto';
import type { ConsultarProformas } from '../../aplicacion/ventas/ConsultarProformas';
import type { ActualizarEmpleado } from '../../aplicacion/personal/ActualizarEmpleado';
import type { ConsultarEmpleados } from '../../aplicacion/personal/ConsultarEmpleados';
import type { EliminarEmpleado } from '../../aplicacion/personal/EliminarEmpleado';
import type { ConsultarSueldos } from '../../aplicacion/personal/ConsultarSueldos';
import type { RegistrarSueldo } from '../../aplicacion/personal/RegistrarSueldo';
import type { ActualizarSueldo } from '../../aplicacion/personal/ActualizarSueldo';
import type { EliminarSueldo } from '../../aplicacion/personal/EliminarSueldo';
import type { ConsultarPagosSueldo } from '../../aplicacion/personal/ConsultarPagosSueldo';
import type { RegistrarPagoSueldo } from '../../aplicacion/personal/RegistrarPagoSueldo';
import type { RegistrarEmpleado } from '../../aplicacion/personal/RegistrarEmpleado';
import type { GestionarProformas } from '../../aplicacion/ventas/GestionarProformas';
import { errorSueldoYaEliminado } from '../../dominio/personal/Sueldo';
import { Modulos } from '../../dominio/seguridad/permisos';
import type { ServicioTokenJwt } from '../seguridad/adaptadores';
import { leerIdOrden } from './esquemas/conformidades';
import { leerCriterio, leerIdCuenta, leerIdEmpleado, leerIdPerfil, leerIdSueldo } from './esquemas/empleados';
import { autenticar, requiereModulo } from './middlewares';

type Manejador = (req: Request, res: Response) => Promise<unknown>;
/** Envía los errores async al manejador central. */
const async = (fn: Manejador) => (req: Request, res: Response, next: NextFunction) => fn(req, res).catch(next);

export interface CasosDeUso {
  iniciarSesion: IniciarSesion;
  registrarVentaMoto: RegistrarVentaMoto;
  listarVentasMoto: ListarVentasMoto;
  asociarCliente: AsociarClienteVentaMoto;
  editarVentaMoto: EditarVentaMoto;
  eliminarVentaMoto: EliminarVentaMoto;
  gestionarProformas: GestionarProformas;
  consultarProformas: ConsultarProformas;
  registrarOrden: RegistrarOrdenServicio;
  actualizarOrden: ActualizarOrdenServicio;
  eliminarOrden: EliminarOrdenServicio;
  gestionarConformidad: GestionarConformidad;
  imputarRepuestos: ImputarRepuestosOrden;
  modificarRepuestos: ModificarRepuestosOrden;
  vincularComprobante: VincularComprobanteOrden;
  consultarOrdenes: ConsultarOrdenes;
  registrarConformidad: RegistrarConformidadServicio;
  consultarConformidades: ConsultarConformidades;
  emitirBoleta: EmitirBoleta;
  emitirFactura: EmitirFactura;
  generarComprobante: GenerarComprobante;
  enviarComprobanteSunat: EnviarComprobanteSunat;
  eliminarComprobantePendiente: EliminarComprobantePendiente;
  generarComprobanteVentaMoto: GenerarComprobanteVentaMoto;
  consultarComprobantes: ConsultarComprobantes;
  reintentarEnvio: ReintentarEnvio;
  registrarProveedor: RegistrarProveedor;
  consultarProveedores: ConsultarProveedores;
  actualizarProveedor: ActualizarProveedor;
  eliminarProveedor: EliminarProveedor;
  registrarTipoTransaccion: RegistrarTipoTransaccion;
  consultarTiposTransaccion: ConsultarTiposTransaccion;
  actualizarTipoTransaccion: ActualizarTipoTransaccion;
  eliminarTipoTransaccion: EliminarTipoTransaccion;
  registrarGasto: RegistrarGasto;
  consultarGastos: ConsultarGastos;
  actualizarGasto: ActualizarGasto;
  eliminarGasto: EliminarGasto;
  registrarIngreso: RegistrarIngreso;
  eliminarIngreso: EliminarIngreso;
  consultarIngresos: ConsultarIngresos;
  calcularUtilidad: CalcularUtilidad;
  generarReporteFinanciero: GenerarReporteFinanciero;
  consultarReportes: ConsultarReportes;
  imprimirReporte: ImprimirReporte;
  exportarReporte: ExportarReporte;
  eliminarReporte: EliminarReporte;
  consultarModelosMasVendidos: ConsultarModelosMasVendidos;
  consultarProductosMasVendidos: ConsultarProductosMasVendidos;
  registrarCliente: RegistrarCliente;
  actualizarCliente: ActualizarCliente;
  inhabilitarCliente: InhabilitarCliente;
  consultarClientes: ConsultarClientes;
  gestionarCategorias: GestionarCategorias;
  registrarMovimientos: RegistrarMovimientos;
  consultarInventario: ConsultarInventario;
  registrarVentaRepuesto: RegistrarVentaRepuesto;
  gestionarAlertasStock: GestionarAlertasStock;
  registrarDatosFiscales: RegistrarDatosFiscales;
  consultarDatosFiscales: ConsultarDatosFiscales;
  actualizarDatosFiscales: ActualizarDatosFiscales;
  eliminarDatosFiscales: EliminarDatosFiscales;
  registrarEmpleado: RegistrarEmpleado;
  consultarEmpleados: ConsultarEmpleados;
  actualizarEmpleado: ActualizarEmpleado;
  eliminarEmpleado: EliminarEmpleado;
  registrarSueldo: RegistrarSueldo;
  actualizarSueldo: ActualizarSueldo;
  eliminarSueldo: EliminarSueldo;
  registrarCuenta: RegistrarCuenta;
  consultarCuentas: ConsultarCuentas;
  actualizarCuenta: ActualizarCuenta;
  desactivarCuenta: DesactivarCuenta;
  registrarPerfil: RegistrarPerfil;
  consultarPerfiles: ConsultarPerfiles;
  actualizarPerfil: ActualizarPerfil;
  eliminarPerfil: EliminarPerfil;
  // CU-SEG-06: revoca las sesiones de cuentas desactivadas.
  verificarSesion: VerificarSesion;
  consultarSueldos: ConsultarSueldos;
  registrarPagoSueldo: RegistrarPagoSueldo;
  consultarPagosSueldo: ConsultarPagosSueldo;
  /** Solo en desarrollo: permite cambiar el modo de la SUNAT simulada. */
  sunatSimulado?: ServicioTributarioSimulado;
}

export function crearRutas(casos: CasosDeUso, tokens: ServicioTokenJwt): Router {
  const r = Router();
  const conSesion = autenticar(tokens, casos.verificarSesion);

  r.get('/salud', (_req, res) => res.json({ estado: 'ok', sistema: 'SIGER' }));

  // ---------------- MOD-01 Seguridad (EDU-0017) ----------------
  r.post(
    '/auth/login',
    async(async (req, res) => {
      const resultado = await casos.iniciarSesion.ejecutar(req.body?.usuario, req.body?.contrasena);
      res.json(resultado);
    }),
  );

  r.get('/auth/yo', conSesion, (req, res) => res.json(req.usuario));

  // ---------------- MOD-01 Gestión de Usuarios (EDU-0017, INT-067; permiso GestionUsuarios = MOD-01) ----------------
  const seguridad = [conSesion, requiereModulo(Modulos.SEGURIDAD)];

  // ILA-0067: TBL-44 con SEL-41 (?q)
  r.get(
    '/cuentas',
    ...seguridad,
    async(async (req, res) => res.json(await casos.consultarCuentas.listar(req.usuario, leerCriterio(req.query.q)))),
  );

  // ILA-0067: empleados sin cuenta y SEL-37
  r.get(
    '/cuentas/opciones',
    ...seguridad,
    async(async (req, res) => res.json(await casos.consultarCuentas.opciones(req.usuario))),
  );

  // ILA-0067: BTN-85 Registrar Usuario
  r.post(
    '/cuentas',
    ...seguridad,
    async(async (req, res) => res.status(201).json(await casos.registrarCuenta.ejecutar(req.body ?? {}, req.usuario))),
  );

  // ILA-0069: BTN-89 Guardar Cambios
  r.put(
    '/cuentas/:id',
    ...seguridad,
    async(async (req, res) =>
      res.json(await casos.actualizarCuenta.ejecutar(leerIdCuenta(req.params.id), req.body ?? {}, req.usuario)),
    ),
  );

  // ILA-0070: BTN-92 Confirmar Desactivación
  r.patch(
    '/cuentas/:id/desactivar',
    ...seguridad,
    async(async (req, res) => res.json(await casos.desactivarCuenta.ejecutar(leerIdCuenta(req.params.id), req.usuario))),
  );

  // ---------------- MOD-01 Gestión de Permisos (EDU-0008, INT-031) ----------------
  // ILA-0031 / ILA-0032: TBL-26 con INP-58 (?q)
  r.get(
    '/perfiles',
    ...seguridad,
    async(async (req, res) => res.json(await casos.consultarPerfiles.listar(req.usuario, leerCriterio(req.query.q)))),
  );

  // ILA-0031: CHK-01 con los módulos de Tab_modulo
  r.get(
    '/perfiles/modulos',
    ...seguridad,
    async(async (req, res) => res.json(await casos.consultarPerfiles.modulos(req.usuario))),
  );

  // ILA-0031: BTN-01 Guardar
  r.post(
    '/perfiles',
    ...seguridad,
    async(async (req, res) => res.status(201).json(await casos.registrarPerfil.ejecutar(req.body ?? {}, req.usuario))),
  );

  // ILA-0033: BTN-01 Guardar en MOD-12
  r.put(
    '/perfiles/:id',
    ...seguridad,
    async(async (req, res) =>
      res.json(await casos.actualizarPerfil.ejecutar(leerIdPerfil(req.params.id), req.body ?? {}, req.usuario)),
    ),
  );

  // ILA-0034: BTN-49 Eliminar (verifica antes de abrir MOD-13)
  r.get(
    '/perfiles/:id/eliminacion',
    ...seguridad,
    async(async (req, res) => res.json(await casos.eliminarPerfil.verificar(leerIdPerfil(req.params.id), req.usuario))),
  );

  // ILA-0034: BTN-50 Confirmar Eliminación
  r.delete(
    '/perfiles/:id',
    ...seguridad,
    async(async (req, res) => res.json(await casos.eliminarPerfil.ejecutar(leerIdPerfil(req.params.id), req.usuario))),
  );

  // ---------------- MOD-04 Ventas: venta de motos (EDU-0004) ----------------
  // TBL-18: listado de ventas (?sinCliente=1 -> pendientes de asociación, ILA-0017)
  r.get(
    '/ventas-moto',
    conSesion,
    requiereModulo(Modulos.VENTAS),
    async(async (req, res) => {
      const texto = typeof req.query.q === 'string' ? req.query.q : undefined;
      const soloSinCliente = req.query.sinCliente === '1' || req.query.sinCliente === 'true';
      res.json(await casos.listarVentasMoto.ejecutar(req.usuario, { texto, soloSinCliente }));
    }),
  );

  // ILA-0013: INP-36/37/38/01 como filtros, LBL-06 (total) y MSG-49/MSG-50
  r.get(
    '/ventas-moto/consulta',
    conSesion,
    requiereModulo(Modulos.VENTAS),
    async(async (req, res) => {
      const { nroVenta, numeroMotor, numeroChasis, cliente } = req.query;
      const soloSinCliente = req.query.sinCliente === '1' || req.query.sinCliente === 'true';
      res.json(await casos.listarVentasMoto.listado(req.usuario, { nroVenta, numeroMotor, numeroChasis, cliente, soloSinCliente }));
    }),
  );

  // ILA-0015: pasos 6 a 8 (MSG-51 o LBL-04) y BTN-29 Confirmar
  r.get(
    '/ventas-moto/:id/eliminacion',
    conSesion,
    requiereModulo(Modulos.VENTAS),
    async(async (req, res) => res.json(await casos.eliminarVentaMoto.verificar(Number(req.params.id), req.usuario))),
  );
  r.delete(
    '/ventas-moto/:id',
    conSesion,
    requiereModulo(Modulos.VENTAS),
    async(async (req, res) => res.json(await casos.eliminarVentaMoto.ejecutar(Number(req.params.id), req.usuario))),
  );

  // ILA-0016: TBL-18 ventas sin comprobante, vista previa (paso 6) y BTN-21 Emitir Comprobante
  r.get(
    '/ventas-moto/sin-comprobante',
    conSesion,
    requiereModulo(Modulos.VENTAS),
    async(async (req, res) => {
      const q = typeof req.query.q === 'string' ? req.query.q : undefined;
      res.json(await casos.consultarComprobantes.pendientes(req.usuario, 'VENTA_MOTO', q));
    }),
  );
  r.get(
    '/ventas-moto/:id/comprobante/vista-previa',
    conSesion,
    requiereModulo(Modulos.VENTAS),
    async(async (req, res) =>
      res.json(await casos.consultarComprobantes.vistaPrevia(req.usuario, 'VENTA_MOTO', 'VENTA_MOTO', req.params.id)),
    ),
  );
  r.post(
    '/ventas-moto/:id/comprobante',
    conSesion,
    requiereModulo(Modulos.VENTAS),
    async(async (req, res) =>
      res.status(201).json(await casos.generarComprobanteVentaMoto.ejecutar({ ventaId: req.params.id }, req.usuario)),
    ),
  );

  // ILA-0017 paso 6: búsqueda de clientes por DNI, RUC o nombres (TBL-12)
  r.get(
    '/ventas-moto/clientes',
    conSesion,
    requiereModulo(Modulos.VENTAS),
    async(async (req, res) => {
      const texto = typeof req.query.q === 'string' ? req.query.q : undefined;
      res.json(await casos.listarVentasMoto.buscarClientes(req.usuario, texto));
    }),
  );

  // CU-VEN-08: BTN-40 Guardar cambios (solo Gerente; el caso de uso lo verifica)
  r.put(
    '/ventas-moto/:id',
    conSesion,
    requiereModulo(Modulos.VENTAS),
    async(async (req, res) =>
      res.json(await casos.editarVentaMoto.ejecutar(Number(req.params.id), req.body ?? {}, req.usuario)),
    ),
  );

  // ILA-0017: BTN-24 Confirmar asociación
  r.put(
    '/ventas-moto/:id/cliente',
    conSesion,
    requiereModulo(Modulos.VENTAS),
    async(async (req, res) =>
      res.json(await casos.asociarCliente.ejecutar(Number(req.params.id), req.body ?? {}, req.usuario)),
    ),
  );

  // ILA-0012: registrar venta de moto
  r.post(
    '/ventas-moto',
    conSesion,
    requiereModulo(Modulos.VENTAS),
    async(async (req, res) => {
      const resultado = await casos.registrarVentaMoto.ejecutar(req.body ?? {}, req.usuario);
      res.status(201).json(resultado);
    }),
  );

  // ---------------- MOD-04 Proformas (EDU-0021, ILA-0083 a ILA-0086) ----------------
  const comercial = [conSesion, requiereModulo(Modulos.VENTAS)];

  // ILA-0084: TBL-14 con INP-25 (?q=) y SEL-09 (?estado=)
  r.get(
    '/proformas',
    ...comercial,
    async(async (req, res) => res.json(await casos.consultarProformas.listar(req.usuario, req.query.q, req.query.estado))),
  );

  // ILA-0083: SEL-04 órdenes presupuestables, clientes, SEL-05 repuestos
  r.get(
    '/proformas/ordenes',
    ...comercial,
    async(async (req, res) => res.json(await casos.consultarProformas.ordenesPresupuestables(req.usuario))),
  );
  r.get(
    '/proformas/clientes',
    ...comercial,
    async(async (req, res) => res.json(await casos.consultarProformas.clientes(req.usuario, req.query.q))),
  );
  r.get(
    '/proformas/repuestos',
    ...comercial,
    async(async (req, res) => res.json(await casos.consultarProformas.catalogoRepuestos(req.usuario))),
  );
  r.get(
    '/proformas/ordenes/:id/repuestos',
    ...comercial,
    async(async (req, res) =>
      res.json(await casos.consultarProformas.repuestosDeOrden(req.usuario, Number(req.params.id))),
    ),
  );

  // ILA-0084: BTN-05 Ver detalle
  r.get(
    '/proformas/:id',
    ...comercial,
    async(async (req, res) => res.json(await casos.consultarProformas.detalle(req.usuario, Number(req.params.id)))),
  );

  // ILA-0083: BTN-01 Guardar
  r.post(
    '/proformas',
    ...comercial,
    async(async (req, res) => res.status(201).json(await casos.gestionarProformas.registrar(req.body ?? {}, req.usuario))),
  );

  // ILA-0085: BTN-01 Guardar (edición)
  r.put(
    '/proformas/:id',
    ...comercial,
    async(async (req, res) =>
      res.json(await casos.gestionarProformas.actualizar(Number(req.params.id), req.body ?? {}, req.usuario)),
    ),
  );

  // ILA-0086: BTN-04 Eliminar (tras la confirmación LBL-04; solo Gerente)
  r.delete(
    '/proformas/:id',
    ...comercial,
    async(async (req, res) => res.json(await casos.gestionarProformas.eliminar(Number(req.params.id), req.usuario))),
  );

  // ---------------- MOD-06 Proveedores (EDU-0006, ILA-0023 a ILA-0026) ----------------
  const proveedores = [conSesion, requiereModulo(Modulos.PROVEEDORES)];

  // ILA-0024: TBL-24 con INP-46 (?q=)
  r.get(
    '/proveedores',
    ...proveedores,
    async(async (req, res) => res.json(await casos.consultarProveedores.listar(req.usuario, req.query.q))),
  );

  // SEL-15: catálogo de rubros (antes de /:id)
  r.get(
    '/proveedores/rubros',
    ...proveedores,
    async(async (req, res) => res.json(await casos.consultarProveedores.rubros(req.usuario))),
  );

  // ILA-0024: BTN-36 Ver Detalle
  r.get(
    '/proveedores/:id',
    ...proveedores,
    async(async (req, res) =>
      res.json(await casos.consultarProveedores.detalle(req.usuario, leerIdProveedor(req.params.id))),
    ),
  );

  // ILA-0023: BTN-01 Guardar
  r.post(
    '/proveedores',
    ...proveedores,
    async(async (req, res) =>
      res.status(201).json(await casos.registrarProveedor.ejecutar(leerCuerpoProveedor(req.body), req.usuario)),
    ),
  );

  // ILA-0025: BTN-01 Guardar (MOD-06 modal)
  r.put(
    '/proveedores/:id',
    ...proveedores,
    async(async (req, res) =>
      res.json(
        await casos.actualizarProveedor.ejecutar(
          leerIdProveedor(req.params.id),
          leerCuerpoProveedor(req.body),
          req.usuario,
        ),
      ),
    ),
  );

  // ILA-0026: BTN-38 Eliminar (verifica dependencias antes de MOD-07)
  r.get(
    '/proveedores/:id/eliminacion',
    ...proveedores,
    async(async (req, res) =>
      res.json(await casos.eliminarProveedor.verificar(leerIdProveedor(req.params.id), req.usuario)),
    ),
  );

  // ILA-0026: BTN-39 Confirmar Eliminación
  r.delete(
    '/proveedores/:id',
    ...proveedores,
    async(async (req, res) =>
      res.json(await casos.eliminarProveedor.ejecutar(leerIdProveedor(req.params.id), req.usuario)),
    ),
  );

  // ---------------- MOD-09 Tipos de transacción (EDU-0003, ILA-0008 a ILA-0011) ----------------
  const finanzas = [conSesion, requiereModulo(Modulos.FINANCIERO)];

  // ILA-0009: TBL-09 con INP-12 (?nombre=) y SEL-07 (?estado=)
  r.get(
    '/tipos-transaccion',
    ...finanzas,
    async(async (req, res) => res.json(await casos.consultarTiposTransaccion.listar(req.usuario, req.query))),
  );

  // ILA-0009: BTN-14 Ver Detalle
  r.get(
    '/tipos-transaccion/:id',
    ...finanzas,
    async(async (req, res) =>
      res.json(await casos.consultarTiposTransaccion.detalle(req.usuario, leerIdTipoTransaccion(req.params.id))),
    ),
  );

  // ILA-0008: BTN-01 Guardar
  r.post(
    '/tipos-transaccion',
    ...finanzas,
    async(async (req, res) =>
      res
        .status(201)
        .json(await casos.registrarTipoTransaccion.ejecutar(leerCuerpoTipoTransaccion(req.body), req.usuario)),
    ),
  );

  // ILA-0010: BTN-01 Guardar
  r.put(
    '/tipos-transaccion/:id',
    ...finanzas,
    async(async (req, res) =>
      res.json(
        await casos.actualizarTipoTransaccion.ejecutar(
          leerIdTipoTransaccion(req.params.id),
          leerCuerpoTipoTransaccion(req.body),
          req.usuario,
        ),
      ),
    ),
  );

  // ILA-0011: BTN-17 Seleccionar (verifica dependencias antes de MOD-04)
  r.get(
    '/tipos-transaccion/:id/eliminacion',
    ...finanzas,
    async(async (req, res) =>
      res.json(await casos.eliminarTipoTransaccion.verificar(leerIdTipoTransaccion(req.params.id), req.usuario)),
    ),
  );

  // ILA-0011: BTN-18 Confirmar Eliminación (motivo y observaciones en el cuerpo)
  r.delete(
    '/tipos-transaccion/:id',
    ...finanzas,
    async(async (req, res) =>
      res.json(
        await casos.eliminarTipoTransaccion.ejecutar(
          leerIdTipoTransaccion(req.params.id),
          leerCuerpoTipoTransaccion(req.body),
          req.usuario,
        ),
      ),
    ),
  );

  // ---------------- MOD-09 Gastos operativos (EDU-0010, ILA-0039 a ILA-0042) ----------------

  // ILA-0040: TBL-32 con SEL-13 (?categoriaId=) y SEL-14 (?desde=&hasta=)
  r.get(
    '/gastos',
    ...finanzas,
    async(async (req, res) => res.json(await casos.consultarGastos.listar(req.usuario, req.query))),
  );

  // SEL-12: catálogo de categorías (antes de /:id)
  r.get(
    '/gastos/categorias',
    ...finanzas,
    async(async (req, res) => res.json(await casos.consultarGastos.categorias(req.usuario))),
  );

  // ILA-0041: BTN-03 Editar
  r.get(
    '/gastos/:id',
    ...finanzas,
    async(async (req, res) => res.json(await casos.consultarGastos.detalle(req.usuario, leerIdGasto(req.params.id)))),
  );

  // ILA-0039: BTN-01 Guardar
  r.post(
    '/gastos',
    ...finanzas,
    async(async (req, res) =>
      res.status(201).json(await casos.registrarGasto.ejecutar(leerCuerpoGasto(req.body), req.usuario)),
    ),
  );

  // ILA-0041: BTN-01 Guardar (MOD-18 modal)
  r.put(
    '/gastos/:id',
    ...finanzas,
    async(async (req, res) =>
      res.json(
        await casos.actualizarGasto.ejecutar(leerIdGasto(req.params.id), leerCuerpoGasto(req.body), req.usuario),
      ),
    ),
  );

  // ILA-0042: BTN-20 Confirmar (MOD-19 modal)
  r.delete(
    '/gastos/:id',
    ...finanzas,
    async(async (req, res) => res.json(await casos.eliminarGasto.ejecutar(leerIdGasto(req.params.id), req.usuario))),
  );

  // ---------------- MOD-09 Ingresos (EDU-0014, ILA-0056, ILA-0057, ILA-0059) ----------------

  // TBL-28 y TBL-31 con INP-69 (?q=)
  r.get(
    '/ingresos',
    ...finanzas,
    async(async (req, res) => res.json(await casos.consultarIngresos.listar(req.usuario, req.query.q))),
  );

  // SEL-20 y SEL-23
  r.get(
    '/ingresos/areas',
    ...finanzas,
    async(async (req, res) => res.json(await casos.consultarIngresos.areas(req.usuario))),
  );

  // SEL-21
  r.get(
    '/ingresos/mecanicos',
    ...finanzas,
    async(async (req, res) => res.json(await casos.consultarIngresos.mecanicos(req.usuario))),
  );

  // ILA-0058: BTN-64 Generar Desglose (?desde=&hasta=&empleadoId=)
  r.get(
    '/ingresos/por-mecanico',
    ...finanzas,
    async(async (req, res) => res.json(await casos.consultarIngresos.porMecanico(req.usuario, req.query))),
  );

  // ILA-0059: BTN-62 Consultar (?desde=&hasta=&areaId=)
  r.get(
    '/ingresos/totales',
    ...finanzas,
    async(async (req, res) => res.json(await casos.consultarIngresos.totales(req.usuario, req.query))),
  );

  // ILA-0056: BTN-61 Registrar Ingreso
  r.post(
    '/ingresos',
    ...finanzas,
    async(async (req, res) =>
      res.status(201).json(await casos.registrarIngreso.ejecutar(leerCuerpoIngreso(req.body), req.usuario)),
    ),
  );

  // ILA-0057: BTN-67 Confirmar Eliminación (motivo en el cuerpo)
  r.delete(
    '/ingresos/:id',
    ...finanzas,
    async(async (req, res) =>
      res.json(
        await casos.eliminarIngreso.ejecutar(leerIdIngreso(req.params.id), leerCuerpoIngreso(req.body), req.usuario),
      ),
    ),
  );

  // ILA-0043: BTN-08 Calcular Utilidad (?desde=&hasta=)
  r.get(
    '/utilidad',
    ...finanzas,
    async(async (req, res) => res.json(await casos.calcularUtilidad.ejecutar(req.usuario, req.query))),
  );

  // ILA-0064: SEL-34 y BTN-79 Generar Estadística (?desde=&hasta=&categoria=)
  r.get(
    '/estadisticas/categorias',
    ...finanzas,
    async(async (req, res) => res.json(await casos.consultarProductosMasVendidos.categorias(req.usuario))),
  );
  r.get(
    '/estadisticas/productos',
    ...finanzas,
    async(async (req, res) => res.json(await casos.consultarProductosMasVendidos.ejecutar(req.usuario, req.query))),
  );

  // ILA-0065: BTN-81 Generar Estadística (?desde=&hasta=)
  r.get(
    '/estadisticas/modelos-motos',
    ...finanzas,
    async(async (req, res) => res.json(await casos.consultarModelosMasVendidos.ejecutar(req.usuario, req.query))),
  );

  // ILA-0061: SEL-31 (?q=&desde=&hasta=) y LBL-36
  r.get(
    '/reportes',
    ...finanzas,
    async(async (req, res) => res.json(await casos.consultarReportes.listar(req.usuario, req.query))),
  );
  r.get(
    '/reportes/:id',
    ...finanzas,
    async(async (req, res) => res.json(await casos.consultarReportes.detalle(req.usuario, leerIdReporte(req.params.id)))),
  );

  // ILA-0061: BTN-71 Imprimir
  r.post(
    '/reportes/:id/impresion',
    ...finanzas,
    async(async (req, res) => res.json(await casos.imprimirReporte.ejecutar(leerIdReporte(req.params.id), req.usuario))),
  );

  // ILA-0061: BTN-70 Exportar PDF
  r.post(
    '/reportes/:id/pdf',
    ...finanzas,
    async(async (req, res) => res.json(await casos.exportarReporte.ejecutar(leerIdReporte(req.params.id), req.usuario))),
  );

  // ILA-0063: BTN-77 Confirmar Eliminación
  r.delete(
    '/reportes/:id',
    ...finanzas,
    async(async (req, res) =>
      res.json(
        await casos.eliminarReporte.ejecutar(leerIdReporte(req.params.id), leerCuerpoReporte(req.body), req.usuario),
      ),
    ),
  );

  // ILA-0060: BTN-68 Generar Reporte
  r.post(
    '/reportes',
    ...finanzas,
    async(async (req, res) =>
      res.status(201).json(await casos.generarReporteFinanciero.ejecutar(leerCuerpoReporte(req.body), req.usuario)),
    ),
  );

  // ---------------- MOD-05 Clientes (EDU-0020, CU-CLI-01 a CU-CLI-05) ----------------
  const clientes = [conSesion, requiereModulo(Modulos.CLIENTES)];

  // CU-CLI-02: TBL-12 con INP-01 (?q=) y SEL-01 (?estado=ACTIVO|INACTIVO)
  r.get(
    '/clientes',
    ...clientes,
    async(async (req, res) => res.json(await casos.consultarClientes.listar(req.usuario, req.query.q, req.query.estado))),
  );

  // CU-CLI-02: BTN-05 Ver detalle
  r.get(
    '/clientes/:id',
    ...clientes,
    async(async (req, res) => res.json(await casos.consultarClientes.detalle(req.usuario, Number(req.params.id)))),
  );

  // CU-CLI-05: BTN-08 Ver historial
  r.get(
    '/clientes/:id/historial',
    ...clientes,
    async(async (req, res) => res.json(await casos.consultarClientes.historial(req.usuario, Number(req.params.id)))),
  );

  // CU-CLI-01: BTN-01 Guardar
  r.post(
    '/clientes',
    ...clientes,
    async(async (req, res) => res.status(201).json(await casos.registrarCliente.ejecutar(req.body ?? {}, req.usuario))),
  );

  // CU-CLI-03: BTN-01 Guardar cambios
  r.put(
    '/clientes/:id',
    ...clientes,
    async(async (req, res) =>
      res.json(await casos.actualizarCliente.ejecutar(Number(req.params.id), req.body ?? {}, req.usuario)),
    ),
  );

  // CU-CLI-04: BTN-04 Inhabilitar (solo Gerente; el caso de uso lo verifica)
  r.post(
    '/clientes/:id/inhabilitar',
    ...clientes,
    async(async (req, res) =>
      res.json(await casos.inhabilitarCliente.inhabilitar(Number(req.params.id), req.body ?? {}, req.usuario)),
    ),
  );

  // Adición: reactivar un cliente inhabilitado (solo Gerente)
  r.post(
    '/clientes/:id/reactivar',
    ...clientes,
    async(async (req, res) =>
      res.json(await casos.inhabilitarCliente.reactivar(Number(req.params.id), req.body ?? {}, req.usuario)),
    ),
  );

  // ---------------- MOD-07 Personal / RR.HH. (EDU-0007, INT-027) ----------------
  const personal = [conSesion, requiereModulo(Modulos.PERSONAL)];

  // ILA-0028: TBL-25; ?q= es INP-55 (BTN-13), sin ?q lista todo (BTN-16)
  r.get(
    '/empleados',
    ...personal,
    async(async (req, res) => res.json(await casos.consultarEmpleados.listar(req.usuario, leerCriterio(req.query.q)))),
  );

  // ILA-0028: BTN-42 Ver detalle (MOD-08)
  r.get(
    '/empleados/:id',
    ...personal,
    async(async (req, res) => res.json(await casos.consultarEmpleados.detalle(req.usuario, leerIdEmpleado(req.params.id)))),
  );

  // ILA-0027: BTN-01 Guardar
  r.post(
    '/empleados',
    ...personal,
    async(async (req, res) => res.status(201).json(await casos.registrarEmpleado.ejecutar(req.body ?? {}, req.usuario))),
  );

  // ILA-0029: BTN-01 Guardar en MOD-09
  r.put(
    '/empleados/:id',
    ...personal,
    async(async (req, res) =>
      res.json(await casos.actualizarEmpleado.ejecutar(leerIdEmpleado(req.params.id), req.body ?? {}, req.usuario)),
    ),
  );

  // ILA-0030: BTN-45 Confirmar eliminación en MOD-10
  r.delete(
    '/empleados/:id',
    ...personal,
    async(async (req, res) => res.json(await casos.eliminarEmpleado.ejecutar(leerIdEmpleado(req.params.id), req.usuario))),
  );

  // ---------------- MOD-07 Sueldos (EDU-0011, INT-044; solo el Gerente) ----------------
  // ILA-0044: TBL-33
  r.get('/sueldos', ...personal, async(async (req, res) => res.json(await casos.consultarSueldos.listar(req.usuario))));

  // ILA-0044: SEL-26
  r.get(
    '/sueldos/empleados',
    ...personal,
    async(async (req, res) => res.json(await casos.consultarSueldos.empleados(req.usuario))),
  );

  // ILA-0044: BTN-01 Guardar
  r.post(
    '/sueldos',
    ...personal,
    async(async (req, res) => res.status(201).json(await casos.registrarSueldo.ejecutar(req.body ?? {}, req.usuario))),
  );

  // ILA-0046: BTN-01 Guardar en MOD-20
  r.put(
    '/sueldos/:id',
    ...personal,
    async(async (req, res) =>
      res.json(await casos.actualizarSueldo.ejecutar(leerIdSueldo(req.params.id), req.body ?? {}, req.usuario)),
    ),
  );

  // ILA-0047: BTN-20 Confirmar eliminación en MOD-21
  r.delete(
    '/sueldos/:id',
    ...personal,
    async(async (req, res) =>
      res.json(await casos.eliminarSueldo.ejecutar(leerIdSueldo(req.params.id, errorSueldoYaEliminado), req.usuario)),
    ),
  );

  // ILA-0045: TBL-34 con SEL-26 (?empleadoId) y SEL-14 (?desde, ?hasta), todos opcionales
  r.get(
    '/pagos-sueldo',
    ...personal,
    async(async (req, res) =>
      res.json(
        await casos.consultarPagosSueldo.listar(req.usuario, {
          empleadoId: leerCriterio(req.query.empleadoId),
          desde: leerCriterio(req.query.desde),
          hasta: leerCriterio(req.query.hasta),
        }),
      ),
    ),
  );

  // ILA-0048: SEL-26 con sueldo vigente para LBL-32
  r.get(
    '/pagos-sueldo/empleados',
    ...personal,
    async(async (req, res) => res.json(await casos.consultarPagosSueldo.empleadosConSueldo(req.usuario))),
  );

  // ILA-0048: BTN-01 Guardar
  r.post(
    '/pagos-sueldo',
    ...personal,
    async(async (req, res) => res.status(201).json(await casos.registrarPagoSueldo.ejecutar(req.body ?? {}, req.usuario))),
  );

  // ---------------- MOD-03 Inventario y Repuestos (EDU-0009, EDU-0013) ----------------
  const almacen = [conSesion, requiereModulo(Modulos.INVENTARIO)];

  // TBL-27: categorías (también alimenta SEL-41 y SEL-42)
  r.get('/inventario/categorias', ...almacen, async(async (req, res) => res.json(await casos.consultarInventario.categorias(req.usuario))));

  // CU-INV-01 / CU-INV-02 / CU-INV-03 (solo el administrador; el caso de uso lo verifica)
  r.post(
    '/inventario/categorias',
    ...almacen,
    async(async (req, res) => res.status(201).json(await casos.gestionarCategorias.registrar(req.body ?? {}, req.usuario))),
  );
  r.put(
    '/inventario/categorias/:id',
    ...almacen,
    async(async (req, res) =>
      res.json(await casos.gestionarCategorias.actualizar(Number(req.params.id), req.body ?? {}, req.usuario)),
    ),
  );
  r.delete(
    '/inventario/categorias/:id',
    ...almacen,
    async(async (req, res) => res.json(await casos.gestionarCategorias.eliminar(Number(req.params.id), req.usuario))),
  );

  // CU-INV-06: TBL-47 con INP-96 (?q=) y SEL-42 (?categoriaId=)
  r.get(
    '/inventario/productos',
    ...almacen,
    async(async (req, res) =>
      res.json(await casos.consultarInventario.productos(req.usuario, req.query.q, req.query.categoriaId)),
    ),
  );

  // CU-INV-06: BTN-96 Ver historial (kardex, TBL-48)
  r.get(
    '/inventario/productos/:id/kardex',
    ...almacen,
    async(async (req, res) => res.json(await casos.consultarInventario.kardex(req.usuario, Number(req.params.id)))),
  );

  // CU-INV-05: SEL-44 nómina de destinatarios (?tipo=MECANICO|CLIENTE)
  r.get(
    '/inventario/destinatarios',
    ...almacen,
    async(async (req, res) => res.json(await casos.consultarInventario.destinatarios(req.usuario, req.query.tipo))),
  );

  // CU-INV-04: BTN-94 Registrar entrada (producto existente o nuevo)
  r.post(
    '/inventario/entradas',
    ...almacen,
    async(async (req, res) => res.status(201).json(await casos.registrarMovimientos.entrada(req.body ?? {}, req.usuario))),
  );

  // CU-INV-05: BTN-95 Registrar salida
  r.post(
    '/inventario/salidas',
    ...almacen,
    async(async (req, res) => res.status(201).json(await casos.registrarMovimientos.salida(req.body ?? {}, req.usuario))),
  );

  // Venta de repuestos (D4): salida a cliente con precio; MOD-08 la liquida con su comprobante
  r.post(
    '/inventario/ventas-repuesto',
    ...almacen,
    async(async (req, res) => res.status(201).json(await casos.registrarVentaRepuesto.ejecutar(req.body ?? {}, req.usuario))),
  );

  // ILA-0049, ILA-0051: TBL-35 con SEL-28 (?color=) y configuración del umbral
  r.get(
    '/inventario/umbrales',
    ...almacen,
    async(async (req, res) => res.json(await casos.gestionarAlertasStock.estado(req.usuario, req.query.color))),
  );
  r.put(
    '/inventario/umbrales',
    ...almacen,
    async(async (req, res) => res.json(await casos.gestionarAlertasStock.configurar(req.body ?? {}, req.usuario))),
  );

  // ILA-0050, ILA-0052: TBL-36 historial de alertas
  r.get(
    '/inventario/alertas',
    ...almacen,
    async(async (req, res) => res.json(await casos.gestionarAlertasStock.alertas(req.usuario))),
  );

  const taller = [conSesion, requiereModulo(Modulos.ORDENES_SERVICIO)];

  // ---------------- MOD-02 Órdenes de servicio (EDU-0001, INT-001) ----------------
  r.get(
    '/ordenes',
    ...taller,
    async(async (req, res) => {
      const q = typeof req.query.q === 'string' ? req.query.q : undefined;
      res.json(await casos.consultarOrdenes.listar(req.usuario, q));
    }),
  );

  // Paso 2: N.° referencial y fecha al abrir el formulario (BTN-06 Nuevo registro)
  r.get(
    '/ordenes/proximo-numero',
    ...taller,
    async(async (req, res) => res.json(await casos.consultarOrdenes.proximoNumero(req.usuario))),
  );

  // ---------------- ILA-0007 / CU-TAL-08: vincular comprobante (INT-007) ----------------
  // SEL-04: órdenes Finalizado sin comprobante vinculado
  r.get(
    '/ordenes/por-vincular',
    ...taller,
    async(async (req, res) => res.json(await casos.vincularComprobante.porVincular(req.usuario))),
  );

  // Paso 2: TBL-05 / TBL-06 / TBL-07 / TBL-02
  r.get(
    '/ordenes/:id/vinculacion',
    ...taller,
    async(async (req, res) => res.json(await casos.vincularComprobante.detalle(req.usuario, Number(req.params.id)))),
  );

  // BTN-10 Vincular comprobante: LBL-05 vista previa del comprobante emitido
  r.get(
    '/ordenes/:id/vinculacion/comprobante',
    ...taller,
    async(async (req, res) =>
      res.json(await casos.vincularComprobante.buscarComprobante(req.usuario, Number(req.params.id))),
    ),
  );

  // BTN-11 Confirmar vinculación
  r.post(
    '/ordenes/:id/vinculacion',
    ...taller,
    async(async (req, res) =>
      res.json(await casos.vincularComprobante.confirmar(req.usuario, Number(req.params.id), req.body ?? {})),
    ),
  );

  // ILA-0005: SEL-05 repuestos y accesorios del almacén (?q=)
  r.get(
    '/ordenes/catalogo-repuestos',
    ...taller,
    async(async (req, res) => res.json(await casos.consultarOrdenes.catalogoRepuestos(req.usuario, req.query.q))),
  );

  // ILA-0005 / INT-005: repuestos asignados a la orden (tab_DOR)
  r.get(
    '/ordenes/:id/repuestos',
    ...taller,
    async(async (req, res) => res.json(await casos.consultarOrdenes.repuestos(req.usuario, Number(req.params.id)))),
  );

  // ILA-0005 / CU-TAL-05: BTN-13 Guardar repuestos (descuenta stock con CU-TAL-09)
  r.post(
    '/ordenes/:id/repuestos',
    ...taller,
    async(async (req, res) =>
      res.status(201).json(await casos.imputarRepuestos.ejecutar(Number(req.params.id), req.body ?? {}, req.usuario)),
    ),
  );

  // ILA-0006 / CU-TAL-06: Guardar cambios (ajusta o retira repuestos y concilia el stock)
  r.put(
    '/ordenes/:id/repuestos',
    ...taller,
    async(async (req, res) =>
      res.json(await casos.modificarRepuestos.ejecutar(Number(req.params.id), req.body ?? {}, req.usuario)),
    ),
  );

  // INT-003: detalle de la orden para editar (con SEL-02 permitido e historial)
  r.get(
    '/ordenes/:id',
    ...taller,
    async(async (req, res) => res.json(await casos.consultarOrdenes.detalle(req.usuario, Number(req.params.id)))),
  );

  // CU-TAL-03: BTN-01 Confirmar
  r.put(
    '/ordenes/:id',
    ...taller,
    async(async (req, res) =>
      res.json(await casos.actualizarOrden.ejecutar(Number(req.params.id), req.body ?? {}, req.usuario)),
    ),
  );

  // ILA-0004: LBL-03 / LBL-04 y bloqueos MSG-33 / MSG-34 antes de pedir el motivo
  r.get(
    '/ordenes/:id/eliminacion',
    ...taller,
    async(async (req, res) => res.json(await casos.eliminarOrden.verificar(leerIdOrden(req.params.id), req.usuario))),
  );

  // ILA-0004: BTN-04 Eliminar (motivo SEL-03 obligatorio)
  r.delete(
    '/ordenes/:id',
    ...taller,
    async(async (req, res) =>
      res.json(await casos.eliminarOrden.ejecutar(leerIdOrden(req.params.id), req.body ?? {}, req.usuario)),
    ),
  );

  // ILA-0001: BTN-01 Guardar
  r.post(
    '/ordenes',
    ...taller,
    async(async (req, res) => {
      res.status(201).json(await casos.registrarOrden.ejecutar(req.body ?? {}, req.usuario));
    }),
  );

  // ---------------- MOD-02 Conformidad de servicio (EDU-0019, INT-075) ----------------

  // SEL-04: órdenes aptas para conformidad
  r.get(
    '/conformidades/ordenes-aptas',
    ...taller,
    async(async (req, res) => res.json(await casos.consultarConformidades.ordenesAptas(req.usuario))),
  );

  // TBL-05 / TBL-06 / TBL-07: resumen de solo lectura de la orden
  r.get(
    '/conformidades/ordenes/:id',
    ...taller,
    async(async (req, res) =>
      res.json(await casos.consultarConformidades.resumenOrden(req.usuario, leerIdOrden(req.params.id))),
    ),
  );

  r.get(
    '/conformidades',
    ...taller,
    async(async (req, res) =>
      res.json(
        await casos.consultarConformidades.listar(req.usuario, {
          texto: req.query.q,
          desde: req.query.desde,
          hasta: req.query.hasta,
        }),
      ),
    ),
  );

  // ILA-0076 paso 9: documento completo en solo lectura
  r.get(
    '/conformidades/:id',
    ...taller,
    async(async (req, res) => res.json(await casos.consultarConformidades.detalle(req.usuario, leerIdOrden(req.params.id)))),
  );

  // ILA-0077: BTN-01 Guardar (solo kilometraje y observaciones)
  r.put(
    '/conformidades/:id',
    ...taller,
    async(async (req, res) =>
      res.json(await casos.gestionarConformidad.actualizar(leerIdOrden(req.params.id), req.body ?? {}, req.usuario)),
    ),
  );

  // ILA-0078: LBL-04 y bloqueo por comprobante vinculado
  r.get(
    '/conformidades/:id/eliminacion',
    ...taller,
    async(async (req, res) =>
      res.json(await casos.gestionarConformidad.verificarEliminacion(leerIdOrden(req.params.id), req.usuario)),
    ),
  );

  // ILA-0078: BTN-04 Eliminar
  r.delete(
    '/conformidades/:id',
    ...taller,
    async(async (req, res) => res.json(await casos.gestionarConformidad.eliminar(leerIdOrden(req.params.id), req.usuario))),
  );

  r.get(
    '/conformidades/:id/firma',
    ...taller,
    async(async (req, res) => {
      const png = await casos.consultarConformidades.firma(req.usuario, Number(req.params.id));
      res.type('image/png').send(png);
    }),
  );

  // ---------------- MOD-08 Comprobantes de pago (EDU-0005, INT-018) ----------------
  const caja = [conSesion, requiereModulo(Modulos.COMPROBANTES)];

  // TBL-19: transacciones pendientes de boleta (INP-36 / INP-01 + BTN-28 Buscar -> ?q=)
  r.get(
    '/comprobantes/transacciones-pendientes',
    ...caja,
    async(async (req, res) => {
      const q = typeof req.query.q === 'string' ? req.query.q : undefined;
      res.json(await casos.consultarComprobantes.pendientes(req.usuario, leerFlujo(req.query.flujo ?? 'BOLETA'), q));
    }),
  );

  // Paso 6: vista previa (BTN-21 Emitir Boleta)
  r.get(
    '/comprobantes/vista-previa',
    ...caja,
    async(async (req, res) =>
      res.json(
        await casos.consultarComprobantes.vistaPrevia(req.usuario, leerFlujo(req.query.flujo ?? 'BOLETA'), req.query.tipo, req.query.id),
      ),
    ),
  );

  // ILA-0018: BTN-31 Confirmar emisión. 201 si SUNAT la aceptó; 202 si quedó pendiente.
  r.post(
    '/comprobantes/boletas',
    ...caja,
    async(async (req, res) => {
      const resultado = await casos.emitirBoleta.ejecutar(req.body ?? {}, req.usuario);
      res.status(resultado.emitido ? 201 : 202).json(resultado);
    }),
  );

  // EDU-0018 (ILA-0071 a ILA-0074): datos fiscales, solo Gerente (el caso de uso valida el rol)
  r.get('/datos-fiscales', ...caja, async(async (req, res) => res.json(await casos.consultarDatosFiscales.ejecutar(req.usuario))));
  r.post(
    '/datos-fiscales',
    ...caja,
    async(async (req, res) => res.status(201).json(await casos.registrarDatosFiscales.ejecutar(req.body ?? {}, req.usuario))),
  );
  r.put(
    '/datos-fiscales',
    ...caja,
    async(async (req, res) => res.json(await casos.actualizarDatosFiscales.ejecutar(req.body ?? {}, req.usuario))),
  );
  r.delete('/datos-fiscales', ...caja, async(async (req, res) => res.json(await casos.eliminarDatosFiscales.ejecutar(req.usuario))));

  // ILA-0019 y ILA-0020: mismo flujo con otra regla (201 si SUNAT la aceptó; 202 si quedó pendiente)
  r.post(
    '/comprobantes/facturas',
    ...caja,
    async(async (req, res) => {
      const resultado = await casos.emitirFactura.ejecutar(req.body ?? {}, req.usuario);
      res.status(resultado.emitido ? 201 : 202).json(resultado);
    }),
  );
  r.post(
    '/comprobantes/generar',
    ...caja,
    async(async (req, res) => {
      const resultado = await casos.generarComprobante.ejecutar(req.body ?? {}, req.usuario);
      res.status(resultado.emitido ? 201 : 202).json(resultado);
    }),
  );

  // ILA-0021 y ILA-0022: comprobantes aún sin numeración oficial (TBL-22 y TBL-23)
  r.get(
    '/comprobantes/sin-numerar',
    ...caja,
    async(async (req, res) => {
      const q = typeof req.query.q === 'string' ? req.query.q : undefined;
      res.json(await casos.consultarComprobantes.sinNumerar(req.usuario, req.query.solo === 'listos', q));
    }),
  );
  r.get(
    '/comprobantes/:id/vista-envio',
    ...caja,
    async(async (req, res) => res.json(await casos.consultarComprobantes.vistaEnvio(req.usuario, Number(req.params.id)))),
  );
  r.post(
    '/comprobantes/:id/enviar',
    ...caja,
    async(async (req, res) => {
      const resultado = await casos.enviarComprobanteSunat.ejecutar(Number(req.params.id), req.usuario);
      res.status(resultado.emitido ? 201 : 202).json(resultado);
    }),
  );
  r.get(
    '/comprobantes/:id/eliminacion',
    ...caja,
    async(async (req, res) => res.json(await casos.eliminarComprobantePendiente.verificar(Number(req.params.id), req.usuario))),
  );
  r.delete(
    '/comprobantes/:id',
    ...caja,
    async(async (req, res) => res.json(await casos.eliminarComprobantePendiente.ejecutar(Number(req.params.id), req.usuario))),
  );

  r.get(
    '/comprobantes',
    ...caja,
    async(async (req, res) => res.json(await casos.consultarComprobantes.listar(req.usuario))),
  );

  // BTN-22 Imprimir o Descargar
  r.get(
    '/comprobantes/:id',
    ...caja,
    async(async (req, res) =>
      res.json(await casos.consultarComprobantes.documento(req.usuario, Number(req.params.id))),
    ),
  );

  r.post(
    '/comprobantes/:id/reintentar',
    ...caja,
    async(async (req, res) => res.json(await casos.reintentarEnvio.ejecutar(req.usuario, Number(req.params.id)))),
  );

  // Solo desarrollo: cambiar el modo de la SUNAT simulada para demostrar fallas.
  if (casos.sunatSimulado) {
    const sunat = casos.sunatSimulado;
    const soloGerente = [conSesion, requiereModulo(Modulos.FINANCIERO)];
    r.get('/dev/sunat-simulado', ...soloGerente, (_req, res) => res.json({ modo: sunat.modo, modos: MODOS_SUNAT }));
    r.put('/dev/sunat-simulado', ...soloGerente, (req, res) => {
      const modo = req.body?.modo;
      if (!MODOS_SUNAT.includes(modo)) {
        return res.status(400).json({ mensaje: `Modo inválido. Use: ${MODOS_SUNAT.join(', ')}` });
      }
      sunat.modo = modo;
      console.log(`[SIGER] SUNAT simulada en modo ${modo}`);
      res.json({ modo });
    });
  }

  // ILA-0075: registrar conformidad (INSERT tab_CS + UPDATE tab_OS en una transacción)
  r.post(
    '/conformidades',
    ...taller,
    async(async (req, res) => {
      const resultado = await casos.registrarConformidad.ejecutar(req.body ?? {}, req.usuario);
      res.status(201).json(resultado);
    }),
  );

  return r;
}
