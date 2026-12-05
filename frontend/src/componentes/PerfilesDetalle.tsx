import { Pencil } from 'lucide-react';
import { ROLES, type FilaPerfil, type Modulo } from '@/componentes/PerfilesComun';
import { Codigo } from '@/componentes/celdas';
import { DetailList, DetailSheet } from '@/componentes/SidePanel';
import { StatusBadge } from '@/componentes/StatusBadge';
import { Button } from '@/componentes/ui/button';
import { cn } from '@/lib/utils';

// MOD-11 (ILA-0032): detalle del perfil en solo lectura, con sus módulos.
export function DetallePerfil(props: { perfil: FilaPerfil; modulos: Modulo[]; alCerrar: () => void; alEditar: () => void }) {
  const { perfil } = props;
  return (
    <DetailSheet
      abierto
      titulo="Detalle del perfil de permisos"
      descripcion={perfil.nombre}
      alCerrar={props.alCerrar}
      acciones={
        <Button type="button" variant="outline" onClick={props.alEditar}>
          <Pencil data-icon="inline-start" />
          Editar
        </Button>
      }
    >
      <DetailList
        datos={[
          { etiqueta: 'Código', valor: <Codigo>{perfil.codigo}</Codigo> },
          { etiqueta: 'Nombre del perfil', valor: perfil.nombre },
          { etiqueta: 'Rol asociado', valor: ROLES[perfil.rol] },
          { etiqueta: 'Descripción', valor: perfil.descripcion ?? 'Sin descripción' },
        ]}
      />
      <h3 data-slot="titulo-bloque" className="text-base font-semibold">
        Módulos
      </h3>
      {/* Pasos 12 y 13 / RN-SEG-13: habilitados con su nombre completo y los restringidos resaltados. */}
      <ul data-slot="lista" className="flex flex-col gap-2 text-sm">
        {props.modulos.map((m) => {
          const habilitado = perfil.modulos.includes(m.codigo);
          const bloqueadoPorRol = m.soloGerente && perfil.rol !== 'GERENTE';
          return (
            <li key={m.codigo} className={cn('flex flex-wrap items-center gap-2', !habilitado && 'text-muted-foreground')}>
              <StatusBadge estado={habilitado ? 'ACTIVA' : 'NO_HABILITADO'}>{habilitado ? 'Habilitado' : 'No habilitado'}</StatusBadge>
              {m.nombre}
              {m.soloGerente && (
                <StatusBadge estado="SOLO_GERENTE">
                  {m.esFinanciero ? 'Financiero' : 'Seguridad'}, {bloqueadoPorRol ? 'bloqueado para este rol' : 'solo Gerente'}
                </StatusBadge>
              )}
            </li>
          );
        })}
      </ul>
    </DetailSheet>
  );
}
