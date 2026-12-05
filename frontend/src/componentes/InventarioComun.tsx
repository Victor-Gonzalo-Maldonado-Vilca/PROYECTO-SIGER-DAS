import { Mensaje } from '@/componentes/Mensaje';
import type { ErrorApi } from '../api/cliente';
import type { NivelSemaforo, TipoCategoria } from '../tipos';

export const TIPOS: Record<TipoCategoria, string> = {
  MOTOS: 'Motos',
  REPUESTOS: 'Repuestos',
  ACCESORIOS: 'Accesorios',
  SERVICIOS_TALLER: 'Servicios de taller',
};
export const SEMAFORO: Record<NivelSemaforo, string> = {
  VERDE: 'Óptimo',
  AMBAR: 'Preventivo',
  ROJO: 'Crítico',
  SIN_CONFIGURAR: 'Sin configurar',
};
export const conSub = (t: string) => t === 'REPUESTOS' || t === 'ACCESORIOS';

export const Opcional = ({ texto = '(opcional)' }: { texto?: string }) => (
  <span className="font-normal text-muted-foreground">{texto}</span>
);

export function MensajeError({ error }: { error: ErrorApi | null }) {
  if (!error) return null;
  return (
    <Mensaje tono="error">
      {error.codigo && <strong>{error.codigo}: </strong>}
      {error.mensaje}
    </Mensaje>
  );
}
