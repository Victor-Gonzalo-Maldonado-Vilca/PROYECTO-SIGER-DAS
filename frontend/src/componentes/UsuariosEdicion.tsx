import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Campo } from '@/componentes/Campo';
import { Mensaje } from '@/componentes/Mensaje';
import { Sutil } from '@/componentes/PersonalSutil';
import { FormSheet } from '@/componentes/SidePanel';
import type { FilaCuenta, Opciones } from '@/componentes/UsuariosComun';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import { api, leerErrorApi } from '../api/cliente';

// INT-069 (ILA-0069 / CU-SEG-05): usuario y empleado no se editan (RN-SEG-08); la contraseña es opcional.
export function UsuariosEdicion(props: { cuenta: FilaCuenta; alCerrar: () => void; alGuardar: (mensaje: string) => void }) {
  const { cuenta } = props;
  const [datos, setDatos] = useState({ perfilId: String(cuenta.perfilId), contrasena: '', confirmacion: '' });
  const consultas = useQueryClient();

  // BTN-88 habilita SEL-39, INP-88 e INP-89; las opciones se piden al abrir.
  const opciones = useQuery({
    queryKey: ['cuentas', 'opciones'],
    queryFn: async () => (await api.get<Opciones>('/cuentas/opciones')).data,
  });
  const perfiles = (opciones.data?.perfiles ?? []).filter((p) => !cuenta.rolEmpleado || p.rol === cuenta.rolEmpleado);

  // BTN-89: el backend valida MSG-157, MSG-158, la versión y que quede un Gerente activo.
  const edicion = useMutation({
    mutationFn: async () =>
      (await api.put<{ mensaje: string }>(`/cuentas/${cuenta.id}`, { ...datos, version: cuenta.version })).data,
    onSuccess: async (r) => {
      await consultas.invalidateQueries({ queryKey: ['cuentas'] });
      props.alGuardar(r.mensaje);
    },
  });
  const guardando = edicion.isPending;
  const error = edicion.error ? leerErrorApi(edicion.error) : null;
  const invalido = (campo: string) => error?.campo === campo;

  const campoClave = (clave: 'contrasena' | 'confirmacion', etiqueta: string, codigo: string) => (
    <Campo etiqueta={<>{etiqueta} <Sutil>({codigo})</Sutil></>}>
      <Input
        type="password"
        autoComplete="new-password"
        maxLength={72}
        value={datos[clave]}
        onChange={(e) => setDatos((d) => ({ ...d, [clave]: e.target.value }))}
        aria-invalid={invalido(clave)}
        disabled={guardando}
      />
    </Campo>
  );

  return (
    <FormSheet
      abierto
      titulo="Editar cuenta de usuario"
      descripcion={cuenta.nombreCompleto}
      alCerrar={props.alCerrar}
      alEnviar={() => edicion.mutate()}
      etiquetaEnviar="Guardar cambios"
      ocupado={guardando}
    >
      <div className="flex flex-col gap-field">
        <Campo etiqueta="Usuario">
          <Input value={cuenta.usuario} disabled />
        </Campo>
        <Campo etiqueta="Nombre completo">
          <Input value={cuenta.nombreCompleto} disabled />
        </Campo>
        <Campo etiqueta={<>Perfil <Sutil>(SEL-39)</Sutil></>}>
          <NativeSelect
            value={datos.perfilId}
            onChange={(e) => setDatos((d) => ({ ...d, perfilId: e.target.value }))}
            aria-invalid={invalido('perfilId')}
            disabled={guardando}
          >
            <option value="">{opciones.isPending ? 'Cargando…' : 'Seleccione un perfil…'}</option>
            {perfiles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre}
              </option>
            ))}
          </NativeSelect>
        </Campo>
        {campoClave('contrasena', 'Nueva contraseña', 'INP-88')}
        {campoClave('confirmacion', 'Confirmar nueva contraseña', 'INP-89')}
      </div>
      <p data-slot="texto" className="text-sm text-muted-foreground">
        Deje la contraseña en blanco para conservar la actual. Si la cambia, debe tener al menos 8 caracteres.
      </p>

      {opciones.error && <Mensaje tono="error">{leerErrorApi(opciones.error).mensaje}</Mensaje>}
      {error && <Mensaje tono="error">{error.mensaje}</Mensaje>}
    </FormSheet>
  );
}
