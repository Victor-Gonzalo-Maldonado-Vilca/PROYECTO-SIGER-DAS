import { useState, type FormEvent } from 'react';
import type { ErrorApi } from '../api/cliente';
import type { TipoTransaccionNegocio } from '../tipos';

export const nombreEstado = (estado: TipoTransaccionNegocio['estado']) => (estado === 'ACTIVO' ? 'Activo' : 'Inactivo');

// SEL-11: mismas opciones que el dominio del backend.
const MOTIVOS = ['Registrado por error', 'Registro duplicado', 'Línea de negocio descontinuada', 'Otro'];

function Ficha({ tipo }: { tipo: TipoTransaccionNegocio }) {
  return (
    <dl className="ficha">
      <dt>Código</dt>
      <dd>{tipo.codigo}</dd>
      <dt>Nombre</dt>
      <dd>{tipo.nombre}</dd>
      <dt>Descripción</dt>
      <dd>{tipo.descripcion ?? '—'}</dd>
      <dt>Estado</dt>
      <dd>{nombreEstado(tipo.estado)}</dd>
      <dt>Fecha de creación</dt>
      <dd>{new Date(tipo.fechaCreacion).toLocaleString('es-PE')}</dd>
    </dl>
  );
}

// ILA-0009: MOD-01 (modal) de solo lectura.
export function DetalleTipo({ tipo, cerrar }: { tipo: TipoTransaccionNegocio; cerrar: () => void }) {
  return (
    <div className="fondo-modal" onClick={cerrar}>
      <div className="modal" role="dialog" aria-label="Detalle del tipo de transacción" onClick={(e) => e.stopPropagation()}>
        <h3>Detalle del tipo de transacción</h3>
        <Ficha tipo={tipo} />
        <div className="acciones">
          <button onClick={cerrar}>Cerrar</button>
        </div>
      </div>
    </div>
  );
}

interface Baja {
  tipo: TipoTransaccionNegocio;
  error: ErrorApi | null;
  eliminando: boolean;
  cancelar: () => void;
  confirmar: (datos: { motivo: string; observaciones: string }) => void;
}

// ILA-0011: LBL-08, MSG-42, SEL-11 e INP-29.
export function EliminarTipo({ tipo, error, eliminando, cancelar, confirmar }: Baja) {
  const [motivo, setMotivo] = useState('');
  const [observaciones, setObservaciones] = useState('');

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    confirmar({ motivo, observaciones });
  };

  return (
    <div className="fondo-modal">
      <form className="modal" role="dialog" aria-label="Eliminar tipo de transacción" onSubmit={enviar} noValidate>
        <h3>Eliminar tipo de transacción</h3>
        <Ficha tipo={tipo} />
        <p>
          Advertencia: la operación de eliminación es permanente e irreversible. El registro será dado de baja de forma
          definitiva de db_siger.
        </p>
        <label className={error?.campo === 'motivo' ? 'invalido' : ''}>
          Motivo de eliminación
          <select value={motivo} onChange={(e) => setMotivo(e.target.value)} aria-invalid={error?.campo === 'motivo'}>
            <option value="">Seleccione un motivo…</option>
            {MOTIVOS.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </label>
        <label className="ancho">
          <span>
            Observaciones <span className="sutil">(opcional)</span>
          </span>
          <textarea rows={2} maxLength={300} value={observaciones} onChange={(e) => setObservaciones(e.target.value)} />
        </label>
        {error && <p className="mensaje error">{error.mensaje}</p>}
        <div className="acciones">
          <button type="button" className="secundario" disabled={eliminando} onClick={cancelar}>
            Cancelar
          </button>
          <button type="submit" disabled={eliminando}>
            {eliminando ? 'Eliminando…' : 'Confirmar Eliminación'}
          </button>
        </div>
      </form>
    </div>
  );
}
