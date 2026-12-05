import { Campo } from '@/componentes/Campo';
import { Codigo } from '@/componentes/celdas';
import { ConfirmDialog } from '@/componentes/ConfirmDialog';
import { Mensaje } from '@/componentes/Mensaje';
import { DetailList, DetailSheet } from '@/componentes/SidePanel';
import { Button } from '@/componentes/ui/button';
import { NativeSelect } from '@/componentes/ui/native-select';
import { Textarea } from '@/componentes/ui/textarea';
import { useState } from 'react';
import type { ErrorApi } from '../api/cliente';
import type { TipoTransaccionNegocio } from '../tipos';

export const nombreEstado = (estado: TipoTransaccionNegocio['estado']) => (estado === 'ACTIVO' ? 'Activo' : 'Inactivo');

// SEL-11: mismas opciones que el dominio del backend.
const MOTIVOS = ['Registrado por error', 'Registro duplicado', 'Línea de negocio descontinuada', 'Otro'];

const datosDe = (tipo: TipoTransaccionNegocio) => [
  { etiqueta: 'Código', valor: <Codigo>{tipo.codigo}</Codigo> },
  { etiqueta: 'Nombre', valor: tipo.nombre },
  { etiqueta: 'Descripción', valor: tipo.descripcion ?? '—' },
  { etiqueta: 'Estado', valor: nombreEstado(tipo.estado) },
  { etiqueta: 'Fecha de creación', valor: new Date(tipo.fechaCreacion).toLocaleString('es-PE') },
];

// ILA-0009: detalle de solo lectura en el panel lateral.
export function DetalleTipo({ tipo, cerrar }: { tipo: TipoTransaccionNegocio; cerrar: () => void }) {
  return (
    <DetailSheet
      abierto
      titulo="Detalle del tipo de transacción"
      alCerrar={cerrar}
      acciones={<Button type="button" onClick={cerrar}>Cerrar</Button>}
    >
      <DetailList datos={datosDe(tipo)} />
    </DetailSheet>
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

  return (
    <ConfirmDialog
      abierto
      titulo="Eliminar tipo de transacción"
      descripcion="Advertencia: la operación de eliminación es permanente e irreversible. El registro será dado de baja de forma definitiva de db_siger."
      textoConfirmar="Confirmar Eliminación"
      textoOcupado="Eliminando…"
      ocupado={eliminando}
      destructivo
      alConfirmar={() => confirmar({ motivo, observaciones })}
      alCancelar={cancelar}
    >
      <div className="flex flex-col gap-field">
        <DetailList datos={datosDe(tipo)} />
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
      </div>
    </ConfirmDialog>
  );
}
