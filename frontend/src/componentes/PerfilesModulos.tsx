import { Cargando, Sutil } from '@/componentes/PersonalSutil';
import type { Modulo, Rol } from '@/componentes/PerfilesComun';
import { StatusBadge } from '@/componentes/StatusBadge';
import { Checkbox } from '@/componentes/ui/checkbox';
import { FieldLegend, FieldSet } from '@/componentes/ui/field';
import { cn } from '@/lib/utils';

// CHK-01 (ILA-0031 e ILA-0033): sin rol Gerente, los módulos restringidos quedan deshabilitados.
export function CasillasModulos(props: {
  modulos: Modulo[];
  cargando: boolean;
  elegidos: string[];
  rol: Rol | '';
  invalido: boolean;
  deshabilitado: boolean;
  alAlternar: (codigo: string) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <FieldSet
        className={cn('gap-2', props.invalido && 'rounded-md border border-destructive bg-destructive-soft p-4')}
        aria-invalid={props.invalido}
        disabled={props.deshabilitado}
      >
        <FieldLegend variant="label" className="mb-0">
          Módulos habilitados <Sutil>(CHK-01)</Sutil>
        </FieldLegend>
        <div className="grid gap-x-4 gap-y-2 sm:grid-cols-2">
          {props.cargando && <Cargando />}
          {props.modulos.map((m) => {
            const bloqueado = m.soloGerente && props.rol !== 'GERENTE';
            return (
              <label key={m.codigo} data-slot="casilla-modulo" className={cn('flex items-center gap-2 text-sm', bloqueado && 'text-muted-foreground')}>
                <Checkbox
                  checked={props.elegidos.includes(m.codigo)}
                  onCheckedChange={() => props.alAlternar(m.codigo)}
                  disabled={bloqueado}
                  aria-invalid={props.invalido}
                />
                {m.nombre}
                {m.soloGerente && <StatusBadge estado="SOLO_GERENTE">Solo Gerente</StatusBadge>}
              </label>
            );
          })}
        </div>
      </FieldSet>
      <p data-slot="texto" className="text-sm text-muted-foreground">
        Los módulos financieros (Personal / RR.HH. y Financiero) y el de Seguridad y Permisos solo se habilitan para el rol Gerente.
      </p>
    </div>
  );
}
