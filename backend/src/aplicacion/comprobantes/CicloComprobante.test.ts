import { beforeEach, describe, expect, it } from 'vitest';
import type { EntradaAuditoria } from '../../dominio/auditoria/RepositorioAuditoria';
import { ErrorAutorizacion, ErrorConflicto, ErrorDominio } from '../../dominio/compartido/errores';
import { EstadoComprobante, EstadoPendiente, TipoComprobante } from '../../dominio/comprobantes/Comprobante';
import type { ComprobanteBloqueado, NuevoComprobante } from '../../dominio/comprobantes/repositorios';
import { TipoTransaccion, type TransaccionFacturable } from '../../dominio/comprobantes/TransaccionFacturable';
import { Modulos, Rol, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import { GenerarComprobanteVentaMoto } from '../ventas/GenerarComprobanteVentaMoto';
import type { RepositoriosTransaccionales, UnidadDeTrabajo } from '../puertos/UnidadDeTrabajo';
import { EliminarComprobantePendiente } from './EliminarComprobantePendiente';
import { EmitirBoleta } from './EmitirBoleta';
import { EmitirFactura } from './EmitirFactura';
import { EnviarComprobanteSunat } from './EnviarComprobanteSunat';
import { GenerarComprobante } from './GenerarComprobante';
import type { ProcesarPendientesSunat, ResultadoProcesamiento } from './ProcesarPendientesSunat';

interface Guardado extends ComprobanteBloqueado {
  detalleTotal: number;
}

class BaseFalsa {
  transacciones = new Map<number, TransaccionFacturable>();
  comprobantes: Guardado[] = [];
  contadores: Record<string, number> = { B001: 0, F001: 0 };
  pendientes: string[] = [];
  auditoria: EntradaAuditoria[] = [];
  hayEmisor = true;
}

// Confirma los cambios solo si el caso de uso termina sin error (COMMIT/ROLLBACK).
class UnidadDeTrabajoFalsa implements UnidadDeTrabajo {
  constructor(private readonly bd: BaseFalsa) {}

  async ejecutar<T>(trabajo: (repos: RepositoriosTransaccionales) => Promise<T>): Promise<T> {
    const tx = {
      comprobantes: this.bd.comprobantes.map((c) => ({ ...c })),
      contadores: { ...this.bd.contadores },
      pendientes: [...this.bd.pendientes],
      auditoria: [...this.bd.auditoria],
    };
    const repos = {
      transacciones: {
        bloquear: async (tipo: TipoTransaccion, id: number) => {
          const t = this.bd.transacciones.get(id);
          if (!t || t.tipo !== tipo) return null;
          return { ...t, tieneComprobante: tx.comprobantes.some((c) => c.tipoTransaccion === tipo && c.transaccionId === id) };
        },
      },
      comprobantes: {
        emisor: async () => {
          if (!this.bd.hayEmisor) throw new ErrorDominio('SIN-EMISOR', 'No hay datos fiscales de la empresa registrados.');
          return { id: 1, ruc: '20123456789', razonSocial: 'Rider', direccionFiscal: 'Arequipa' };
        },
        siguienteNumero: async (_t: TipoComprobante, serie: string) => (tx.contadores[serie] += 1),
        guardar: async (c: NuevoComprobante) => {
          const id = tx.comprobantes.length + 1;
          tx.comprobantes.push({
            id,
            tipo: c.tipo,
            estado: c.estado ?? EstadoComprobante.GENERADO,
            serie: c.serie,
            numero: c.numero,
            clienteId: c.clienteId,
            cliente: 'Cliente',
            total: c.total,
            tipoTransaccion: c.tipoTransaccion,
            transaccionId: c.transaccionId,
            detalleTotal: c.total,
          });
          return { id, fechaEmision: new Date() };
        },
        bloquearPorId: async (id: number) => {
          const c = tx.comprobantes.find((x) => x.id === id);
          return c ? { ...c } : null;
        },
        asignarNumero: async (id: number, serie: string, numero: number) => {
          const c = tx.comprobantes.find((x) => x.id === id);
          if (!c || c.estado !== EstadoComprobante.LISTO) return false;
          Object.assign(c, { serie, numero, estado: EstadoComprobante.GENERADO });
          return true;
        },
        eliminar: async (id: number) => void (tx.comprobantes = tx.comprobantes.filter((c) => c.id !== id)),
      },
      pendientes: { crear: async (_id: number, clave: string) => tx.pendientes.push(clave) },
      auditoria: { registrar: async (e: EntradaAuditoria) => void tx.auditoria.push(e) },
    };
    const resultado = await trabajo(repos as unknown as RepositoriosTransaccionales);
    Object.assign(this.bd, tx);
    return resultado;
  }
}

/** SUNAT simulada: responde con el estado indicado en cada envío. */
const procesador = (estado: EstadoPendiente, detalle = 'ok'): ProcesarPendientesSunat =>
  ({
    procesarSiguiente: async (comprobanteId: number): Promise<ResultadoProcesamiento> => ({
      pendienteId: 1,
      comprobanteId,
      estado,
      detalle,
    }),
  }) as unknown as ProcesarPendientesSunat;

const usuario = (rol: Rol, modulos: UsuarioAutenticado['modulos']): UsuarioAutenticado => ({
  id: 1,
  usuario: rol.toLowerCase(),
  nombreCompleto: rol,
  rol,
  modulos,
});
const caja = usuario(Rol.GERENTE, [Modulos.COMPROBANTES, Modulos.VENTAS]);
const sinPermiso = usuario(Rol.MECANICO, [Modulos.ORDENES_SERVICIO]);

const transaccion = (id: number, tipoDocumento: 'DNI' | 'RUC' | null, extra: Partial<TransaccionFacturable> = {}): TransaccionFacturable => ({
  tipo: TipoTransaccion.VENTA_MOTO,
  id,
  referencia: `VM-2026-000${id}`,
  fecha: new Date(),
  cliente: { id: id, tipoDocumento, numeroDocumento: tipoDocumento === 'RUC' ? '20555555551' : '12345678', nombre: 'Cliente' },
  items: [{ descripcion: 'Moto', cantidad: 1, importe: 118 }],
  total: 118,
  listaParaComprobante: true,
  tieneComprobante: false,
  ...extra,
});

let bd: BaseFalsa;
let uow: UnidadDeTrabajoFalsa;
const entrada = (id: number, tipoTransaccion = TipoTransaccion.VENTA_MOTO) => ({ tipoTransaccion, transaccionId: id });

beforeEach(() => {
  bd = new BaseFalsa();
  bd.transacciones.set(1, transaccion(1, 'DNI'));
  bd.transacciones.set(2, transaccion(2, 'RUC'));
  bd.transacciones.set(3, transaccion(3, null));
  uow = new UnidadDeTrabajoFalsa(bd);
});

describe('ILA-0018 Emitir boleta: textos literales', () => {
  it('MSG-62 literal y número B001', async () => {
    const r = await new EmitirBoleta(uow, procesador(EstadoPendiente.CONFIRMADO)).ejecutar(entrada(1), caja);
    expect(r).toMatchObject({
      codigo: 'MSG-62',
      mensaje: 'La boleta de venta ha sido emitida y registrada exitosamente en la SUNAT.',
      numeroCompleto: 'B001-00000001',
      emitido: true,
    });
  });

  it('MSG-61 literal con el detalle del error', async () => {
    const r = await new EmitirBoleta(uow, procesador(EstadoPendiente.PENDIENTE, 'tiempo agotado')).ejecutar(entrada(1), caja);
    expect(r.codigo).toBe('MSG-61');
    expect(r.mensaje).toBe(
      'Error de comunicación con la plataforma de la SUNAT: tiempo agotado. El comprobante no fue emitido. Verifique la conectividad e intente nuevamente.',
    );
    expect(bd.comprobantes).toHaveLength(1); // queda numerado y pendiente de reintento
  });

  it('rechaza a una persona jurídica', async () => {
    await expect(new EmitirBoleta(uow, procesador(EstadoPendiente.CONFIRMADO)).ejecutar(entrada(2), caja)).rejects.toBeInstanceOf(ErrorDominio);
    expect(bd.comprobantes).toHaveLength(0);
  });
});

describe('ILA-0019 Emitir factura', () => {
  it('emite con serie F001 y MSG-62 de factura', async () => {
    const r = await new EmitirFactura(uow, procesador(EstadoPendiente.CONFIRMADO)).ejecutar(entrada(2), caja);
    expect(r).toMatchObject({
      codigo: 'MSG-62',
      tipo: TipoComprobante.FACTURA,
      numeroCompleto: 'F001-00000001',
      mensaje: 'La factura ha sido emitida y registrada exitosamente en la SUNAT.',
    });
    expect(bd.pendientes[0]).toBe('20123456789-01-F001-1');
  });

  it('MSG-61 menciona la factura', async () => {
    const r = await new EmitirFactura(uow, procesador(EstadoPendiente.POR_CONCILIAR, 'sin respuesta')).ejecutar(entrada(2), caja);
    expect(r.mensaje).toContain('La factura no fue emitida.');
  });

  it.each([[1], [3]])('rechaza al cliente sin RUC (transacción %i)', async (id) => {
    await expect(new EmitirFactura(uow, procesador(EstadoPendiente.CONFIRMADO)).ejecutar(entrada(id), caja)).rejects.toMatchObject({
      codigo: 'VAL-FACTURA',
    });
    expect(bd.comprobantes).toHaveLength(0);
  });

  it('una segunda factura de la misma transacción es un conflicto', async () => {
    const caso = new EmitirFactura(uow, procesador(EstadoPendiente.CONFIRMADO));
    await caso.ejecutar(entrada(2), caja);
    await expect(caso.ejecutar(entrada(2), caja)).rejects.toBeInstanceOf(ErrorConflicto);
    expect(bd.contadores.F001).toBe(1);
  });

  it('sin datos fiscales no emite ni toma número', async () => {
    bd.hayEmisor = false;
    await expect(new EmitirFactura(uow, procesador(EstadoPendiente.CONFIRMADO)).ejecutar(entrada(2), caja)).rejects.toMatchObject({
      codigo: 'SIN-EMISOR',
    });
    expect(bd.contadores.F001).toBe(0);
  });

  it('exige permiso de MOD-08', async () => {
    await expect(new EmitirFactura(uow, procesador(EstadoPendiente.CONFIRMADO)).ejecutar(entrada(2), sinPermiso)).rejects.toBeInstanceOf(
      ErrorAutorizacion,
    );
  });
});

describe('ILA-0020 Generar comprobante: tipo por personería', () => {
  it('DNI -> boleta y RUC -> factura', async () => {
    const caso = new GenerarComprobante(uow, procesador(EstadoPendiente.CONFIRMADO));
    expect((await caso.ejecutar(entrada(1), caja)).tipo).toBe(TipoComprobante.BOLETA);
    expect((await caso.ejecutar(entrada(2), caja)).tipo).toBe(TipoComprobante.FACTURA);
  });

  it('MSG-62 genérico', async () => {
    const r = await new GenerarComprobante(uow, procesador(EstadoPendiente.CONFIRMADO)).ejecutar(entrada(1), caja);
    expect(r.mensaje).toBe('El comprobante ha sido emitido y registrado exitosamente en la SUNAT.');
  });

  it('sin documento o sin estar lista, no genera', async () => {
    bd.transacciones.set(4, transaccion(4, 'DNI', { listaParaComprobante: false }));
    const caso = new GenerarComprobante(uow, procesador(EstadoPendiente.CONFIRMADO));
    await expect(caso.ejecutar(entrada(3), caja)).rejects.toBeInstanceOf(ErrorDominio);
    await expect(caso.ejecutar(entrada(4), caja)).rejects.toBeInstanceOf(ErrorDominio);
    expect(bd.comprobantes).toHaveLength(0);
  });
});

describe('ILA-0016 Comprobante de venta de moto (D3)', () => {
  it('crea el comprobante LISTO sin serie ni número y sin tocar la serie', async () => {
    const r = await new GenerarComprobanteVentaMoto(uow).ejecutar({ ventaId: 2 }, caja);
    expect(r).toMatchObject({
      codigo: 'MSG-55',
      mensaje: 'El comprobante de venta ha sido emitido y registrado exitosamente en el sistema.',
      numeroInterno: 'COMP-00000001',
    });
    expect(bd.comprobantes[0]).toMatchObject({ estado: 'LISTO', serie: null, numero: null, tipo: 'FACTURA' });
    expect(bd.contadores).toEqual({ B001: 0, F001: 0 });
  });

  it('una venta con comprobante no genera otro', async () => {
    const caso = new GenerarComprobanteVentaMoto(uow);
    await caso.ejecutar({ ventaId: 1 }, caja);
    await expect(caso.ejecutar({ ventaId: 1 }, caja)).rejects.toBeInstanceOf(ErrorConflicto);
  });
});

describe('ILA-0022 Enviar comprobante a SUNAT', () => {
  beforeEach(async () => {
    await new GenerarComprobanteVentaMoto(uow).ejecutar({ ventaId: 1 }, caja);
  });

  it('toma el número al confirmar y responde MSG-73 con la serie asignada', async () => {
    const r = await new EnviarComprobanteSunat(uow, procesador(EstadoPendiente.CONFIRMADO)).ejecutar(1, caja);
    expect(r).toMatchObject({
      codigo: 'MSG-73',
      emitido: true,
      numeroCompleto: 'B001-00000001',
      mensaje: 'El comprobante ha sido registrado exitosamente ante la SUNAT. Número de serie oficial asignado: B001-00000001.',
    });
    expect(bd.comprobantes[0]).toMatchObject({ estado: 'GENERADO', serie: 'B001', numero: 1 });
    expect(bd.pendientes).toEqual(['20123456789-03-B001-1']);
  });

  it('MSG-61 de la ilación si SUNAT no responde', async () => {
    const r = await new EnviarComprobanteSunat(uow, procesador(EstadoPendiente.PENDIENTE, 'sin conexión')).ejecutar(1, caja);
    expect(r.codigo).toBe('MSG-61');
    expect(r.mensaje).toContain('Puede reintentar el envío mediante BTN-22 (Reintentar) o volver al listado.');
  });

  it('no reenvía uno que ya no está LISTO y no consume otro número', async () => {
    const caso = new EnviarComprobanteSunat(uow, procesador(EstadoPendiente.CONFIRMADO));
    await caso.ejecutar(1, caja);
    await expect(caso.ejecutar(1, caja)).rejects.toMatchObject({ codigo: 'COMPROBANTE-NO-LISTO' });
    expect(bd.contadores.B001).toBe(1);
  });

  it('sin emisor activo no toma número', async () => {
    bd.hayEmisor = false;
    await expect(new EnviarComprobanteSunat(uow, procesador(EstadoPendiente.CONFIRMADO)).ejecutar(1, caja)).rejects.toMatchObject({
      codigo: 'SIN-EMISOR',
    });
    expect(bd.contadores.B001).toBe(0);
    expect(bd.comprobantes[0].estado).toBe('LISTO');
  });

  it('comprobante inexistente', async () => {
    await expect(new EnviarComprobanteSunat(uow, procesador(EstadoPendiente.CONFIRMADO)).ejecutar(99, caja)).rejects.toBeInstanceOf(ErrorDominio);
  });
});

describe('ILA-0021 Eliminar comprobante pendiente', () => {
  beforeEach(async () => {
    await new GenerarComprobanteVentaMoto(uow).ejecutar({ ventaId: 1 }, caja);
  });

  it('elimina un LISTO, audita y deja libre la transacción', async () => {
    const r = await new EliminarComprobantePendiente(uow).ejecutar(1, caja);
    expect(r.codigo).toBe('MSG-70');
    expect(bd.comprobantes).toHaveLength(0);
    expect(bd.auditoria.map((a) => a.accion)).toContain('ELIMINAR_COMPROBANTE_PENDIENTE');
    // La venta vuelve a poder generar su comprobante.
    await expect(new GenerarComprobanteVentaMoto(uow).ejecutar({ ventaId: 1 }, caja)).resolves.toMatchObject({ codigo: 'MSG-55' });
  });

  it('eliminar un LISTO no deja huecos en la serie', async () => {
    await new EliminarComprobantePendiente(uow).ejecutar(1, caja);
    expect(bd.contadores.B001).toBe(0);
  });

  it('MSG-69 si ya tiene número oficial y nada se borra', async () => {
    await new EnviarComprobanteSunat(uow, procesador(EstadoPendiente.PENDIENTE)).ejecutar(1, caja);
    await expect(new EliminarComprobantePendiente(uow).ejecutar(1, caja)).rejects.toMatchObject({ codigo: 'MSG-69' });
    expect(bd.comprobantes).toHaveLength(1);
  });

  it('verificar devuelve los datos de LBL-14', async () => {
    expect(await new EliminarComprobantePendiente(uow).verificar(1, caja)).toMatchObject({ numeroInterno: 'COMP-00000001', tipo: 'BOLETA' });
  });

  it('comprobante inexistente', async () => {
    await expect(new EliminarComprobantePendiente(uow).ejecutar(50, caja)).rejects.toBeInstanceOf(ErrorDominio);
  });
});
