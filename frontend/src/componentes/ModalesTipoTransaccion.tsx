import { useState, type FormEvent } from 'react';
import { Alerta } from '@/componentes/Alerta';
import { Campo } from '@/componentes/Campo';
import { Dialogo } from '@/componentes/Dialogo';
import { EtiquetaEstado } from '@/componentes/EtiquetaEstado';
import { Button } from '@/componentes/ui/button';
import { NativeSelect } from '@/componentes/ui/native-select';
import { Textarea } from '@/componentes/ui/textarea';
import type { ErrorApi } from '../api/cliente';
import type { TipoTransaccionNegocio } from '../tipos';

export const nombreEstado = (estado: TipoTransaccionNegocio['estado']) => (estado === 'ACTIVO' ? 'Activo' : 'Inactivo');

// SEL-11: mismas opciones que el dominio del backend.
const MOTIVOS = ['Registrado por error', 'Registro duplicado', 'Línea de negocio descontinuada', 'Otro'];

function Ficha({ tipo }: { tipo: TipoTransaccionNegocio }) {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
      <dt className="text-muted-foreground">Código</dt>
      <dd>{tipo.codigo}</dd>
      <dt className="text-muted-foreground">Nombre</dt>
      <dd>{tipo.nombre}</dd>
      <dt className="text-muted-foreground">Descripción</dt>
      <dd>{tipo.descripcion ?? '—'}</dd>
      <dt className="text-muted-foreground">Estado</dt>
      <dd>
        <EtiquetaEstado tono={tipo.estado === 'ACTIVO' ? 'verde' : 'gris'}>{nombreEstado(tipo.estado)}</EtiquetaEstado>
      </dd>
      <dt className="text-muted-foreground">Fecha de creación</dt>
      <dd>{new Date(tipo.fechaCreacion).toLocaleString('es-PE')}</dd>
    </dl>
  );
}

// ILA-0009: MOD-01 (modal) de solo lectura.
export function DetalleTipo({ tipo, cerrar }: { tipo: TipoTransaccionNegocio; cerrar: () => void }) {
  return (
    <Dialogo
      titulo="Detalle del tipo de transacción"
      alCerrar={cerrar}
      pie={<Button onClick={cerrar}>Cerrar</Button>}
    >
      <Ficha tipo={tipo} />
    </Dialogo>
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
    <Dialogo titulo="Eliminar tipo de transacción" alCerrar={cancelar}>
      <form className="flex flex-col gap-4" onSubmit={enviar} noValidate>
        <Ficha tipo={tipo} />
        <Alerta tono="aviso">
          Advertencia: la operación de eliminación es permanente e irreversible. El registro será dado de baja de forma
          definitiva de db_siger.
        </Alerta>
        <Campo id="tipo-motivo" etiqueta="Motivo de eliminación" error={error?.campo === 'motivo' ? error.mensaje : undefined}>
          <NativeSelect value={motivo} onChange={(e) => setMotivo(e.target.value)}>
            <option value="">Seleccione un motivo…</option>
            {MOTIVOS.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </NativeSelect>
        </Campo>
        <Campo id="tipo-observaciones" etiqueta="Observaciones (opcional)">
          <Textarea rows={2} maxLength={300} value={observaciones} onChange={(e) => setObservaciones(e.target.value)} />
        </Campo>
        {error && error.campo !== 'motivo' && <Alerta tono="error">{error.mensaje}</Alerta>}
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="secondary" disabled={eliminando} onClick={cancelar}>
            Cancelar
          </Button>
          <Button type="submit" variant="destructive" disabled={eliminando}>
            {eliminando ? 'Eliminando…' : 'Confirmar Eliminación'}
          </Button>
        </div>
      </form>
    </Dialogo>
  );
}
