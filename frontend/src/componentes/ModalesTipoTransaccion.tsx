import { Campo } from '@/componentes/Campo';
import { Mensaje } from '@/componentes/Mensaje';
import { Modal } from '@/componentes/Modal';
import { Acciones, Ficha } from '@/componentes/Panel';
import { Button } from '@/componentes/ui/button';
import { NativeSelect } from '@/componentes/ui/native-select';
import { Textarea } from '@/componentes/ui/textarea';
import { useState, type FormEvent } from 'react';
import type { ErrorApi } from '../api/cliente';
import type { TipoTransaccionNegocio } from '../tipos';

export const nombreEstado = (estado: TipoTransaccionNegocio['estado']) => (estado === 'ACTIVO' ? 'Activo' : 'Inactivo');

// SEL-11: mismas opciones que el dominio del backend.
const MOTIVOS = ['Registrado por error', 'Registro duplicado', 'Línea de negocio descontinuada', 'Otro'];

const filasDe = (tipo: TipoTransaccionNegocio) =>
  [
    ['Código', tipo.codigo],
    ['Nombre', tipo.nombre],
    ['Descripción', tipo.descripcion ?? '—'],
    ['Estado', nombreEstado(tipo.estado)],
    ['Fecha de creación', new Date(tipo.fechaCreacion).toLocaleString('es-PE')],
  ] as const;

// ILA-0009: MOD-01 (modal) de solo lectura.
export function DetalleTipo({ tipo, cerrar }: { tipo: TipoTransaccionNegocio; cerrar: () => void }) {
  return (
    <Modal titulo="Detalle del tipo de transacción" alCerrar={cerrar} soloLectura>
      <Ficha filas={filasDe(tipo)} />
      <Acciones>
        <Button type="button" onClick={cerrar}>Cerrar</Button>
      </Acciones>
    </Modal>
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
    <Modal titulo="Eliminar tipo de transacción" alCerrar={cancelar} ocupado={eliminando}>
      <form className="flex flex-col gap-4" onSubmit={enviar} noValidate>
        <Ficha filas={filasDe(tipo)} />
        <p data-slot="texto" className="text-sm">
          Advertencia: la operación de eliminación es permanente e irreversible. El registro será dado de baja de forma
          definitiva de db_siger.
        </p>
        <Campo etiqueta="Motivo de eliminación">
          <NativeSelect value={motivo} onChange={(e) => setMotivo(e.target.value)} aria-invalid={error?.campo === 'motivo'}>
            <option value="">Seleccione un motivo…</option>
            {MOTIVOS.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </NativeSelect>
        </Campo>
        <Campo
          etiqueta={
            <>
              Observaciones <span className="font-normal text-muted-foreground">(opcional)</span>
            </>
          }
        >
          <Textarea rows={2} maxLength={300} value={observaciones} onChange={(e) => setObservaciones(e.target.value)} />
        </Campo>
        {error && <Mensaje tono="error">{error.mensaje}</Mensaje>}
        <Acciones>
          <Button type="button" variant="outline" disabled={eliminando} onClick={cancelar}>
            Cancelar
          </Button>
          <Button type="submit" variant="destructive" disabled={eliminando}>
            {eliminando ? 'Eliminando…' : 'Confirmar Eliminación'}
          </Button>
        </Acciones>
      </form>
    </Modal>
  );
}
