import { ErrorAutorizacion, ErrorConflicto, ErrorDominio } from '../compartido/errores';
import { Rol, type UsuarioAutenticado } from '../seguridad/permisos';

// MOD-07 Sueldos (EDU-0011, Vista Lógica Fig08: SueldoEmpleado, un único sueldo vigente por empleado).

export interface DatosRegistroSueldo {
  empleadoId: number;
  monto: number;
  fechaVigencia: string; // AAAA-MM-DD
}

// Fila de TBL-33 (Empleado, Monto, Fecha de vigencia, Acciones).
export interface FilaSueldo {
  id: number;
  empleadoId: number;
  codigoEmpleado: string;
  empleado: string;
  monto: number;
  fechaVigencia: string;
}

// Opción de SEL-26; tieneSueldoVigente permite avisar antes de MSG-124.
export interface OpcionEmpleado {
  id: number;
  codigo: string;
  nombreCompleto: string;
  tieneSueldoVigente: boolean;
}

// EDU-0011 / RN-PER-07: los sueldos son confidenciales y exclusivos del perfil Gerente.
export function exigirGerente(usuario: UsuarioAutenticado, mensaje: string): void {
  if (usuario.rol !== Rol.GERENTE) throw new ErrorAutorizacion(mensaje);
}

const texto = (v: unknown) => (typeof v === 'string' ? v.trim() : v == null ? '' : String(v).trim());

const obligatorio = (etiqueta: string, campo: string) =>
  new ErrorDominio('MSG-122', `El campo ${etiqueta} es obligatorio. Por favor, complételo para continuar.`, campo);

// MSG-123: número positivo con a lo sumo dos decimales.
function validarMonto(valor: unknown): number {
  const monto = typeof valor === 'number' ? valor : Number(texto(valor));
  if (!Number.isFinite(monto) || monto <= 0 || monto >= 1e8 || !/^\d+(\.\d{1,2})?$/.test(String(monto))) {
    throw new ErrorDominio('MSG-123', 'El monto ingresado no es válido. Debe ser un valor numérico mayor a cero.', 'monto');
  }
  return monto;
}

// Fecha de calendario real en formato AAAA-MM-DD (rechaza 2026-02-30).
export function esFechaValida(valor: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
  const fecha = new Date(`${valor}T00:00:00Z`);
  return !Number.isNaN(fecha.getTime()) && fecha.toISOString().slice(0, 10) === valor;
}

// ILA-0044 pasos 5 y 6: obligatorios (MSG-122) y monto (MSG-123).
export function validarRegistroSueldo(entrada: Record<string, unknown>): DatosRegistroSueldo {
  const empleado = texto(entrada.empleadoId);
  const monto = texto(entrada.monto);
  const fechaVigencia = texto(entrada.fechaVigencia);

  if (!empleado) throw obligatorio('Empleado', 'empleadoId');
  if (!monto) throw obligatorio('Monto', 'monto');
  if (!fechaVigencia) throw obligatorio('Fecha de vigencia', 'fechaVigencia');

  const empleadoId = Number(empleado);
  if (!Number.isInteger(empleadoId) || empleadoId <= 0 || empleadoId > 2147483647) throw errorEmpleadoInexistente();
  const valor = validarMonto(entrada.monto);
  if (!esFechaValida(fechaVigencia)) {
    throw new ErrorDominio('VAL-SUELDO', 'Ingrese una fecha de vigencia válida (día/mes/año).', 'fechaVigencia');
  }
  return { empleadoId, monto: valor, fechaVigencia };
}

// ---------------- ILA-0046 Actualizar sueldo de empleado ----------------

// MOD-20: el empleado (SEL-26) no se edita; solo monto y fecha de vigencia.
export interface DatosActualizacionSueldo {
  monto: number;
  fechaVigencia: string; // AAAA-MM-DD
}

// Valores del registro bloqueado, para la auditoría.
export interface SueldoRegistrado extends DatosActualizacionSueldo {
  id: number;
  empleadoId: number;
}

// ILA-0046 pasos 6 y 7: obligatorios (MSG-122) y monto (MSG-123).
export function validarActualizacionSueldo(entrada: Record<string, unknown>): DatosActualizacionSueldo {
  const monto = texto(entrada.monto);
  const fechaVigencia = texto(entrada.fechaVigencia);

  if (!monto) throw obligatorio('Monto', 'monto');
  if (!fechaVigencia) throw obligatorio('Fecha de vigencia', 'fechaVigencia');

  const valor = validarMonto(entrada.monto);
  if (!esFechaValida(fechaVigencia)) {
    throw new ErrorDominio('VAL-SUELDO', 'Ingrese una fecha de vigencia válida (día/mes/año).', 'fechaVigencia');
  }
  return { monto: valor, fechaVigencia };
}

// MSG-115: el sueldo fue eliminado (ILA-0047) por otra sesión.
export const errorSueldoInexistente = () =>
  new ErrorConflicto(
    'MSG-115',
    'El registro de sueldo que intenta actualizar ya no existe. Puede haber sido eliminado previamente.',
  );

// MSG-127 (ILA-0047): el sueldo ya fue eliminado por otra sesión.
export const errorSueldoYaEliminado = () =>
  new ErrorConflicto('MSG-127', 'El registro ya no existe o fue eliminado previamente.');

// ---------------- ILA-0048 Registrar pago de sueldo ----------------

export interface DatosRegistroPago {
  empleadoId: number;
  monto: number;
  fechaPago: string; // AAAA-MM-DD
}

// Fila de TBL-34 (Empleado, Monto, Fecha de pago, Acciones).
export interface FilaPago {
  id: number;
  empleadoId: number;
  codigoEmpleado: string;
  empleado: string;
  monto: number;
  fechaPago: string;
}

// Opción de SEL-26 en ILA-0048, con el sueldo vigente para LBL-32.
export interface EmpleadoConSueldo {
  id: number;
  codigo: string;
  nombreCompleto: string;
  sueldo: number;
}

// Fecha de hoy en Perú (AAAA-MM-DD), sin depender de la zona del servidor.
export const hoyEnPeru = (): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit' }).format(
    new Date(),
  );

const obligatorioPago = (etiqueta: string, campo: string) =>
  new ErrorDominio('MSG-129', `El campo ${etiqueta} es obligatorio. Por favor, complételo para continuar.`, campo);

// ILA-0048 pasos 6 a 8: obligatorios (MSG-129), monto (MSG-130) y fecha no futura (MSG-131).
export function validarRegistroPago(entrada: Record<string, unknown>, hoy: string = hoyEnPeru()): DatosRegistroPago {
  const empleado = texto(entrada.empleadoId);
  const montoTexto = texto(entrada.monto);
  const fechaPago = texto(entrada.fechaPago);

  if (!empleado) throw obligatorioPago('Empleado', 'empleadoId');
  if (!montoTexto) throw obligatorioPago('Monto', 'monto');
  if (!fechaPago) throw obligatorioPago('Fecha de pago', 'fechaPago');

  const empleadoId = Number(empleado);
  if (!Number.isInteger(empleadoId) || empleadoId <= 0 || empleadoId > 2147483647) throw errorEmpleadoInexistente();
  let monto: number;
  try {
    monto = validarMonto(entrada.monto);
  } catch {
    throw new ErrorDominio('MSG-130', 'El monto ingresado no es válido. Debe ser un valor numérico mayor a cero.', 'monto');
  }
  // Las fechas AAAA-MM-DD se comparan bien como texto.
  if (!esFechaValida(fechaPago) || fechaPago > hoy) {
    throw new ErrorDominio(
      'MSG-131',
      'La fecha de pago no es válida. Verifique que no corresponda a una fecha futura.',
      'fechaPago',
    );
  }
  return { empleadoId, monto, fechaPago };
}

// ---------------- ILA-0045 Consultar historial de pagos ----------------

// Filtros opcionales y combinables de TBL-34: SEL-26 (empleado) y SEL-14 (período).
export interface FiltroPagos {
  empleadoId?: number;
  desde?: string; // AAAA-MM-DD
  hasta?: string; // AAAA-MM-DD
}

export const MSG_113 = 'El periodo seleccionado no es válido. La fecha inicial no puede ser posterior a la fecha final.';

// ILA-0045 paso 6: fechas reales y fecha inicial no posterior a la final (MSG-113).
export function validarFiltroPagos(entrada: Record<string, unknown>): FiltroPagos {
  const empleado = texto(entrada.empleadoId);
  const desde = texto(entrada.desde);
  const hasta = texto(entrada.hasta);
  const filtro: FiltroPagos = {};

  if (empleado) {
    const empleadoId = Number(empleado);
    if (!Number.isInteger(empleadoId) || empleadoId <= 0 || empleadoId > 2147483647) throw errorEmpleadoInexistente();
    filtro.empleadoId = empleadoId;
  }
  for (const [campo, valor] of [['desde', desde], ['hasta', hasta]] as const) {
    if (!valor) continue;
    if (!esFechaValida(valor)) throw new ErrorDominio('MSG-113', MSG_113, campo);
    filtro[campo] = valor;
  }
  if (filtro.desde && filtro.hasta && filtro.desde > filtro.hasta) throw new ErrorDominio('MSG-113', MSG_113, 'desde');
  return filtro;
}

// ESP-0048: el pago se referencia al sueldo vigente; la ficha no le asigna código.
export const errorSinSueldoVigente = () =>
  new ErrorConflicto(
    'SIN-SUELDO-VIGENTE',
    'El empleado seleccionado no tiene un sueldo base vigente. Registre un sueldo base antes de continuar.',
    'empleadoId',
  );

export const errorEmpleadoInexistente = () =>
  new ErrorDominio('NO-ENCONTRADO', 'El empleado seleccionado no existe.', 'empleadoId');

// MSG-124 (RN-PER-08).
export const errorSueldoVigenteDuplicado = () =>
  new ErrorConflicto(
    'MSG-124',
    'El empleado seleccionado ya cuenta con un sueldo base vigente. Utilice la opción Actualizar para modificarlo.',
    'empleadoId',
  );
