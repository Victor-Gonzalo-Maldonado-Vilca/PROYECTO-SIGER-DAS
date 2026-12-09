import { TagsIcon } from 'lucide-react';
import { useState } from 'react';
import { Alerta } from '@/componentes/Alerta';
import { Campo } from '@/componentes/Campo';
import { DialogoConfirmacion } from '@/componentes/DialogoConfirmacion';
import { DialogoDetalle } from '@/componentes/DialogoDetalle';
import { EtiquetaEstado } from '@/componentes/EtiquetaEstado';
import { NativeSelect } from '@/componentes/ui/native-select';
import { Textarea } from '@/componentes/ui/textarea';
import type { ErrorApi } from '../api/cliente';
import type { TipoTransaccionNegocio } from '../tipos';

export const nombreEstado = (estado: TipoTransaccionNegocio['estado']) => (estado === 'ACTIVO' ? 'Activo' : 'Inactivo');

const EstadoTipo = ({ estado }: { estado: TipoTransaccionNegocio['estado'] }) => (
  <EtiquetaEstado tono={estado === 'ACTIVO' ? 'verde' : 'gris'} punto>
    {nombreEstado(estado)}
  </EtiquetaEstado>
);

// Mismas opciones que el dominio del backend.
const MOTIVOS = ['Registrado por error', 'Registro duplicado', 'Línea de negocio descontinuada', 'Otro'];

const campos = (tipo: TipoTransaccionNegocio) => [
  { etiqueta: 'Código', valor: tipo.codigo },
  { etiqueta: 'Nombre', valor: tipo.nombre },
  { etiqueta: 'Descripción', valor: tipo.descripcion, completo: true },
  { etiqueta: 'Fecha de creación', valor: new Date(tipo.fechaCreacion).toLocaleString('es-PE') },
];

// Detalle de solo lectura del tipo de transacción.
export function DetalleTipo({ tipo, cerrar }: { tipo: TipoTransaccionNegocio; cerrar: () => void }) {
  return (
    <DialogoDetalle
      icono={TagsIcon}
      titulo="Detalle del tipo de transacción"
      subtitulo={tipo.nombre}
      estado={<EstadoTipo estado={tipo.estado} />}
      secciones={[{ campos: campos(tipo) }]}
      alCerrar={cerrar}
    />
  );
}

interface Baja {
  tipo: TipoTransaccionNegocio;
  error: ErrorApi | null;
  eliminando: boolean;
  cancelar: () => void;
  confirmar: (datos: { motivo: string; observaciones: string }) => void;
}

// Confirmación de la baja: motivo obligatorio, observaciones opcionales y advertencia de irreversibilidad.
export function EliminarTipo({ tipo, error, eliminando, cancelar, confirmar }: Baja) {
  const [motivo, setMotivo] = useState('');
  const [observaciones, setObservaciones] = useState('');

  return (
    <DialogoConfirmacion
      titulo="Eliminar tipo de transacción"
      descripcion={`Se dará de baja «${tipo.nombre}» (${tipo.codigo}).`}
      etiquetaConfirmar="Confirmar Eliminación"
      procesando={eliminando}
      error={error && error.campo !== 'motivo' ? error.mensaje : null}
      alConfirmar={() => confirmar({ motivo, observaciones })}
      alCerrar={cancelar}
    >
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
    </DialogoConfirmacion>
  );
}
