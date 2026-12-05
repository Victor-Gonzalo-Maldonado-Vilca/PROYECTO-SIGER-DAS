import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Campo } from '@/componentes/Campo';
import { Mensaje } from '@/componentes/Mensaje';
import { ROLES } from '@/componentes/PersonalEdicion';
import { Sutil } from '@/componentes/PersonalSutil';
import { FormSheet } from '@/componentes/SidePanel';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import { api, leerErrorApi } from '../api/cliente';

const VACIO = { nombreCompleto: '', dni: '', direccion: '', telefono: '', cargo: '', sueldo: '', rol: '' };
type Formulario = typeof VACIO;

const CAMPOS: Array<{ clave: Exclude<keyof Formulario, 'rol'>; etiqueta: string; codigo: string; tipo?: string }> = [
  { clave: 'nombreCompleto', etiqueta: 'Nombre completo', codigo: 'INP-49' },
  { clave: 'dni', etiqueta: 'DNI', codigo: 'INP-50' },
  { clave: 'direccion', etiqueta: 'Dirección', codigo: 'INP-51' },
  { clave: 'telefono', etiqueta: 'Teléfono', codigo: 'INP-52' },
  { clave: 'cargo', etiqueta: 'Cargo', codigo: 'INP-53' },
  { clave: 'sueldo', etiqueta: 'Sueldo (S/)', codigo: 'INP-54', tipo: 'number' },
];

// Registro de empleado (ILA-0027): panel lateral que no saca de la lista.
export function PersonalNuevo(props: { abierto: boolean; alCerrar: () => void; alGuardar: (mensaje: string) => void }) {
  const [datos, setDatos] = useState<Formulario>(VACIO);
  const consultas = useQueryClient();

  // BTN-01: pasos 6 a 11; el backend valida y responde MSG-85 a MSG-89.
  const registro = useMutation({
    mutationFn: async (d: Formulario) =>
      (await api.post<{ mensaje: string; codigoEmpleado: string }>('/empleados', d)).data,
    onSuccess: async (r) => {
      setDatos(VACIO);
      await consultas.invalidateQueries({ queryKey: ['empleados'] });
      props.alGuardar(`${r.mensaje} Código: ${r.codigoEmpleado}.`);
    },
  });
  const guardando = registro.isPending;
  const error = registro.error ? leerErrorApi(registro.error) : null;
  const invalido = (campo: string) => error?.campo === campo;
  const cambiar = (clave: keyof Formulario, valor: string) => setDatos((d) => ({ ...d, [clave]: valor }));

  // BTN-02: descarta los datos sin escribir en la BD.
  const cancelar = () => {
    props.alCerrar();
    setDatos(VACIO);
    registro.reset();
  };

  return (
    <FormSheet
      abierto={props.abierto}
      titulo="Nuevo empleado"
      alCerrar={cancelar}
      alEnviar={() => registro.mutate(datos)}
      etiquetaEnviar="Guardar empleado"
      ocupado={guardando}
    >
      <div className="flex flex-col gap-field">
        {CAMPOS.map((c) => (
          <Campo key={c.clave} etiqueta={<>{c.etiqueta} <Sutil>({c.codigo})</Sutil></>}>
            <Input
              type={c.tipo ?? 'text'}
              inputMode={c.clave === 'dni' || c.clave === 'telefono' ? 'numeric' : undefined}
              min={c.tipo === 'number' ? 0 : undefined}
              step={c.tipo === 'number' ? '0.01' : undefined}
              maxLength={c.clave === 'dni' ? 8 : undefined}
              value={datos[c.clave]}
              onChange={(e) => cambiar(c.clave, e.target.value)}
              aria-invalid={invalido(c.clave)}
              disabled={guardando}
            />
          </Campo>
        ))}
        <Campo etiqueta={<>Rol <Sutil>(SEL-16)</Sutil></>}>
          <NativeSelect value={datos.rol} onChange={(e) => cambiar('rol', e.target.value)} aria-invalid={invalido('rol')} disabled={guardando}>
            <option value="">Seleccione un rol…</option>
            {Object.entries(ROLES).map(([valor, nombre]) => (
              <option key={valor} value={valor}>
                {nombre}
              </option>
            ))}
          </NativeSelect>
        </Campo>
      </div>

      {error && <Mensaje tono="error">{error.mensaje}</Mensaje>}
    </FormSheet>
  );
}
