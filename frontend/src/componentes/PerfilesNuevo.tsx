import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Campo } from '@/componentes/Campo';
import { Mensaje } from '@/componentes/Mensaje';
import { alternarModulo, ROLES, type Modulo, type Rol } from '@/componentes/PerfilesComun';
import { CasillasModulos } from '@/componentes/PerfilesModulos';
import { Sutil } from '@/componentes/PersonalSutil';
import { FormSheet } from '@/componentes/SidePanel';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import { Textarea } from '@/componentes/ui/textarea';
import { api, leerErrorApi } from '../api/cliente';

const VACIO = { nombre: '', rol: '' as Rol | '', descripcion: '', modulos: [] as string[] };

// INT-031 (ILA-0031 / CU-SEG-07): registro de perfil en un panel lateral.
export function PerfilesNuevo(props: {
  abierto: boolean;
  modulos: Modulo[];
  cargandoModulos: boolean;
  alCerrar: () => void;
  alGuardar: (mensaje: string) => void;
}) {
  const [datos, setDatos] = useState(VACIO);
  const consultas = useQueryClient();

  // BTN-01: el backend valida MSG-94, MSG-95, MSG-96 y la restricción de los módulos solo para Gerente.
  const registro = useMutation({
    mutationFn: async () => (await api.post<{ mensaje: string }>('/perfiles', datos)).data,
    onSuccess: async (r) => {
      setDatos(VACIO);
      // Paso 18: también refresca SEL-37 de la pantalla Usuarios.
      await consultas.invalidateQueries({ queryKey: ['perfiles'] });
      await consultas.invalidateQueries({ queryKey: ['cuentas', 'opciones'] });
      props.alGuardar(r.mensaje); // MSG-97
    },
  });
  const guardando = registro.isPending;
  const error = registro.error ? leerErrorApi(registro.error) : null;
  const invalido = (campo: string) => error?.campo === campo;

  const elegirRol = (rol: Rol | '') =>
    setDatos((d) => ({
      ...d,
      rol,
      // Al dejar de ser Gerente se desmarcan los módulos que ya no puede tener.
      modulos: rol === 'GERENTE' ? d.modulos : d.modulos.filter((c) => !props.modulos.find((m) => m.codigo === c)?.soloGerente),
    }));

  // BTN-02: descarta los datos sin escribir en la BD.
  const cancelar = () => {
    props.alCerrar();
    setDatos(VACIO);
    registro.reset();
  };

  return (
    <FormSheet
      abierto={props.abierto}
      titulo="Registrar perfil de permisos"
      alCerrar={cancelar}
      alEnviar={() => registro.mutate()}
      etiquetaEnviar="Guardar perfil"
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
          <NativeSelect value={datos.rol} onChange={(e) => elegirRol(e.target.value as Rol | '')} aria-invalid={invalido('rol')} disabled={guardando}>
            <option value="">Seleccione un rol…</option>
            {(Object.keys(ROLES) as Rol[]).map((r) => (
              <option key={r} value={r}>
                {ROLES[r]}
              </option>
            ))}
          </NativeSelect>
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
        cargando={props.cargandoModulos}
        elegidos={datos.modulos}
        rol={datos.rol}
        invalido={invalido('modulos')}
        deshabilitado={guardando}
        alAlternar={(codigo) => setDatos((d) => ({ ...d, modulos: alternarModulo(d.modulos, codigo) }))}
      />

      {error && <Mensaje tono="error">{error.mensaje}</Mensaje>}
    </FormSheet>
  );
}
