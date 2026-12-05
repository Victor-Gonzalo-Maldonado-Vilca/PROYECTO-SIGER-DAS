import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Campo } from '@/componentes/Campo';
import { Mensaje } from '@/componentes/Mensaje';
import { alternarModulo, ROLES, type FilaPerfil, type Modulo } from '@/componentes/PerfilesComun';
import { CasillasModulos } from '@/componentes/PerfilesModulos';
import { Sutil } from '@/componentes/PersonalSutil';
import { FormSheet } from '@/componentes/SidePanel';
import { Input } from '@/componentes/ui/input';
import { Textarea } from '@/componentes/ui/textarea';
import { api, leerErrorApi } from '../api/cliente';

// MOD-12 (ILA-0033 / CU-SEG-09): el rol SEL-17 es de solo lectura (RN-SEG-14).
export function PerfilesEdicion(props: {
  perfil: FilaPerfil;
  modulos: Modulo[];
  alCerrar: () => void;
  alGuardar: (mensaje: string) => void;
}) {
  const { perfil } = props;
  const [datos, setDatos] = useState({
    nombre: perfil.nombre,
    descripcion: perfil.descripcion ?? '',
    modulos: perfil.modulos,
  });
  const consultas = useQueryClient();

  // BTN-01: el backend valida MSG-94, MSG-95, MSG-96, la versión, los módulos restringidos y el acceso a Seguridad.
  const edicion = useMutation({
    mutationFn: async () =>
      (await api.put<{ mensaje: string }>(`/perfiles/${perfil.id}`, { ...datos, version: perfil.version })).data,
    onSuccess: async (r) => {
      await consultas.invalidateQueries({ queryKey: ['perfiles'] });
      await consultas.invalidateQueries({ queryKey: ['cuentas', 'opciones'] });
      props.alGuardar(r.mensaje); // MSG-100
    },
  });
  const guardando = edicion.isPending;
  const error = edicion.error ? leerErrorApi(edicion.error) : null;
  const invalido = (campo: string) => error?.campo === campo;

  return (
    <FormSheet
      abierto
      titulo="Editar perfil de permisos"
      descripcion={perfil.codigo}
      alCerrar={props.alCerrar}
      alEnviar={() => edicion.mutate()}
      etiquetaEnviar="Guardar cambios"
      ocupado={guardando}
    >
      <div className="flex flex-col gap-field">
        <Campo etiqueta={<>Nombre del perfil <Sutil>(INP-56)</Sutil></>}>
          <Input
            maxLength={60}
            value={datos.nombre}
            onChange={(e) => setDatos((d) => ({ ...d, nombre: e.target.value }))}
            aria-invalid={invalido('nombre')}
            disabled={guardando}
          />
        </Campo>
        <Campo etiqueta={<>Rol asociado <Sutil>(SEL-17)</Sutil></>}>
          <Input value={ROLES[perfil.rol]} disabled />
        </Campo>
        <Campo etiqueta={<>Descripción del perfil <Sutil>(INP-57)</Sutil></>}>
          <Textarea
            rows={2}
            maxLength={200}
            value={datos.descripcion}
            onChange={(e) => setDatos((d) => ({ ...d, descripcion: e.target.value }))}
            aria-invalid={invalido('descripcion')}
            disabled={guardando}
          />
        </Campo>
      </div>
      <CasillasModulos
        modulos={props.modulos}
        cargando={false}
        elegidos={datos.modulos}
        rol={perfil.rol}
        invalido={invalido('modulos')}
        deshabilitado={guardando}
        alAlternar={(codigo) => setDatos((d) => ({ ...d, modulos: alternarModulo(d.modulos, codigo) }))}
      />
      <p data-slot="texto" className="text-sm text-muted-foreground">
        Para cambiar el rol, registre un perfil nuevo. Los cambios se aplican a las cuentas con este perfil.
      </p>

      {error && <Mensaje tono="error">{error.mensaje}</Mensaje>}
    </FormSheet>
  );
}
