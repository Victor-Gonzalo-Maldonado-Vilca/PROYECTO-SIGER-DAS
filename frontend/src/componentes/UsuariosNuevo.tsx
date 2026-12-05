import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Campo } from '@/componentes/Campo';
import { Mensaje } from '@/componentes/Mensaje';
import { Sutil } from '@/componentes/PersonalSutil';
import { FormSheet } from '@/componentes/SidePanel';
import { ROLES, type Opciones } from '@/componentes/UsuariosComun';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import { api, leerErrorApi } from '../api/cliente';

const VACIO = { empleadoId: '', usuario: '', contrasena: '', confirmacion: '', perfilId: '' };

// INT-067 (ILA-0067 / CU-SEG-03): registro de cuenta en un panel lateral.
export function UsuariosNuevo(props: { abierto: boolean; alCerrar: () => void; alGuardar: (mensaje: string) => void }) {
  const [datos, setDatos] = useState(VACIO);
  const consultas = useQueryClient();

  const opciones = useQuery({
    queryKey: ['cuentas', 'opciones'],
    queryFn: async () => (await api.get<Opciones>('/cuentas/opciones')).data,
    enabled: props.abierto,
  });

  // BTN-85: el backend valida MSG-152, MSG-153, MSG-154, el perfil y que el empleado no tenga cuenta.
  const registro = useMutation({
    mutationFn: async () => (await api.post<{ mensaje: string }>('/cuentas', datos)).data,
    onSuccess: async (r) => {
      setDatos(VACIO);
      await consultas.invalidateQueries({ queryKey: ['cuentas'] });
      props.alGuardar(r.mensaje); // MSG-155
    },
  });

  const guardando = registro.isPending;
  const error = registro.error ? leerErrorApi(registro.error) : null;
  const invalido = (campo: string) => error?.campo === campo;
  const empleados = opciones.data?.empleados ?? [];
  const elegido = empleados.find((e) => String(e.id) === datos.empleadoId);
  // SEL-37 solo ofrece perfiles del rol del empleado elegido.
  const perfiles = elegido ? (opciones.data?.perfiles ?? []).filter((p) => p.rol === elegido.rol) : [];

  const elegirEmpleado = (empleadoId: string) => {
    const empleado = empleados.find((e) => String(e.id) === empleadoId);
    const candidatos = empleado ? (opciones.data?.perfiles ?? []).filter((p) => p.rol === empleado.rol) : [];
    // Con un único perfil para ese rol se preselecciona.
    setDatos((d) => ({ ...d, empleadoId, perfilId: candidatos.length === 1 ? String(candidatos[0].id) : '' }));
  };

  // BTN-86: limpia el formulario sin INSERT.
  const cancelar = () => {
    props.alCerrar();
    setDatos(VACIO);
    registro.reset();
  };

  const campoTexto = (clave: 'usuario' | 'contrasena' | 'confirmacion', etiqueta: string, codigo: string, tipo = 'text') => (
    <Campo etiqueta={<>{etiqueta} <Sutil>({codigo})</Sutil></>}>
      <Input
        type={tipo}
        autoComplete={tipo === 'password' ? 'new-password' : 'off'}
        maxLength={clave === 'usuario' ? 40 : 72}
        value={datos[clave]}
        onChange={(e) => setDatos((d) => ({ ...d, [clave]: e.target.value }))}
        aria-invalid={invalido(clave)}
        disabled={guardando}
      />
    </Campo>
  );

  return (
    <FormSheet
      abierto={props.abierto}
      titulo="Registrar cuenta de usuario"
      alCerrar={cancelar}
      alEnviar={() => registro.mutate()}
      etiquetaEnviar="Registrar usuario"
      etiquetaOcupado="Registrando…"
      ocupado={guardando}
    >
      {opciones.isSuccess && empleados.length === 0 && (
        <Mensaje tono="alerta">Todos los empleados registrados ya tienen cuenta. Registre primero al empleado en Personal.</Mensaje>
      )}
      <div className="flex flex-col gap-field">
        <Campo etiqueta="Empleado">
          <NativeSelect
            value={datos.empleadoId}
            onChange={(e) => elegirEmpleado(e.target.value)}
            aria-invalid={invalido('empleadoId')}
            disabled={guardando}
          >
            <option value="">{opciones.isPending ? 'Cargando…' : 'Seleccione un empleado…'}</option>
            {empleados.map((e) => (
              <option key={e.id} value={e.id}>
                {e.codigo} - {e.nombreCompleto} ({ROLES[e.rol]})
              </option>
            ))}
          </NativeSelect>
        </Campo>
        {/* INP-84: se toma del empleado (CU-SEG-03), no se escribe. */}
        <Campo etiqueta={<>Nombre completo <Sutil>(INP-84)</Sutil></>}>
          <Input value={elegido?.nombreCompleto ?? ''} disabled />
        </Campo>
        {campoTexto('usuario', 'Usuario', 'INP-85')}
        {campoTexto('contrasena', 'Contraseña', 'INP-86', 'password')}
        {campoTexto('confirmacion', 'Confirmar contraseña', 'INP-87', 'password')}
        <Campo etiqueta={<>Perfil <Sutil>(SEL-37)</Sutil></>}>
          <NativeSelect
            value={datos.perfilId}
            onChange={(e) => setDatos((d) => ({ ...d, perfilId: e.target.value }))}
            aria-invalid={invalido('perfilId')}
            disabled={guardando || !elegido}
          >
            <option value="">{elegido ? 'Seleccione un perfil…' : 'Elija primero el empleado'}</option>
            {perfiles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre}
              </option>
            ))}
          </NativeSelect>
        </Campo>
      </div>
      <p data-slot="texto" className="text-sm text-muted-foreground">
        La contraseña debe tener al menos 8 caracteres.
      </p>

      {opciones.error && <Mensaje tono="error">{leerErrorApi(opciones.error).mensaje}</Mensaje>}
      {error && <Mensaje tono="error">{error.mensaje}</Mensaje>}
    </FormSheet>
  );
}
