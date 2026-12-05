import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Users } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { ConfirmDialog } from '@/componentes/ConfirmDialog';
import { DataTable } from '@/componentes/DataTable';
import { Mensaje } from '@/componentes/Mensaje';
import { PageHeader } from '@/componentes/PageHeader';
import { Ficha } from '@/componentes/Panel';
import { BusquedaServidor } from '@/componentes/PersonalBusqueda';
import type { FilaCuenta } from '@/componentes/UsuariosComun';
import { columnasUsuarios } from '@/componentes/UsuariosColumnas';
import { DetalleCuenta } from '@/componentes/UsuariosDetalle';
import { UsuariosEdicion } from '@/componentes/UsuariosEdicion';
import { UsuariosNuevo } from '@/componentes/UsuariosNuevo';
import { Button } from '@/componentes/ui/button';
import { api, leerErrorApi } from '../api/cliente';
import type { Usuario } from '../tipos';

// Gestión de Usuarios (MOD-01, EDU-0017): registro y listado INT-067 (ILA-0067 / CU-SEG-03), detalle LBL-40 de INT-068 (ILA-0068), edición de perfil y contraseña INT-069 (ILA-0069) y desactivación INT-070 (ILA-0070).

const MSG_160 = 'No es posible desactivar esta cuenta: corresponde a su propio usuario o ya se encuentra inactiva.';
const MSG_156 = 'No se encontraron cuentas de usuario que coincidan con el criterio de búsqueda ingresado.';

export default function Usuarios({ usuario }: { usuario?: Usuario }) {
  const [abierto, setAbierto] = useState(false);
  const [exito, setExito] = useState<string | null>(null);
  const [texto, setTexto] = useState('');
  const [criterio, setCriterio] = useState<string | undefined>(undefined);
  const [detalle, setDetalle] = useState<FilaCuenta | null>(null);
  // ILA-0069: BTN-88 abre la edición de la cuenta elegida.
  const [aEditar, setAEditar] = useState<FilaCuenta | null>(null);
  // ILA-0070: cuenta a desactivar (modal LBL-41) y MSG-160 detectado antes del modal.
  const [aDesactivar, setADesactivar] = useState<FilaCuenta | null>(null);
  const [errorBaja, setErrorBaja] = useState<string | null>(null);
  const consultas = useQueryClient();

  // Pasos 3 y 4: TBL-44, filtrada por SEL-41 al pulsar BTN-13.
  const lista = useQuery({
    queryKey: ['cuentas', 'lista', criterio],
    queryFn: async () => (await api.get<FilaCuenta[]>('/cuentas', { params: criterio ? { q: criterio } : {} })).data,
    placeholderData: (anteriores) => anteriores,
  });

  // BTN-92: el backend repite la validación de MSG-160 y exige que quede un Gerente activo (RN-SEG-10).
  const baja = useMutation({
    mutationFn: async (id: number) => (await api.patch<{ mensaje: string }>(`/cuentas/${id}/desactivar`)).data,
    onSuccess: async (r, id) => {
      await consultas.invalidateQueries({ queryKey: ['cuentas'] });
      setADesactivar(null);
      if (detalle?.id === id) cerrarDetalle();
      setExito(r.mensaje); // MSG-161
    },
  });

  const cuentas = lista.data ?? [];

  const nuevo = () => {
    setAbierto(true);
    setExito(null);
  };

  const buscar = (e: FormEvent) => {
    e.preventDefault();
    setCriterio(texto.trim() || undefined);
  };

  const limpiarFiltro = () => {
    setTexto('');
    setCriterio(undefined);
  };

  // BTN-87: cierra LBL-40 y vuelve al listado completo, sin escribir en la BD.
  const cerrarDetalle = () => {
    setDetalle(null);
    limpiarFiltro();
  };

  // BTN-91: paso 6 de ILA-0070, antes de abrir LBL-41.
  const pedirDesactivacion = (c: FilaCuenta) => {
    setExito(null);
    baja.reset();
    if (c.id === usuario?.id || c.estado !== 'ACTIVA') {
      setErrorBaja(MSG_160);
      return;
    }
    setErrorBaja(null);
    setADesactivar(c);
  };

  const verDetalle = (c: FilaCuenta) => {
    setExito(null);
    setErrorBaja(null);
    setDetalle(c);
  };

  const editar = (c: FilaCuenta) => {
    setExito(null);
    setErrorBaja(null);
    setAEditar(c);
  };

  const columnas = columnasUsuarios({ alVer: verDetalle, alEditar: editar, alDesactivar: pedirDesactivacion });

  const botonNuevo = (
    <Button type="button" onClick={nuevo}>
      <Plus data-icon="inline-start" />
      Nuevo usuario
    </Button>
  );

  return (
    <section className="flex flex-col gap-section">
      <PageHeader titulo="Gestión de Usuarios" acciones={botonNuevo} />

      {exito && <Mensaje tono="exito">{exito}</Mensaje>}
      {errorBaja && <Mensaje tono="error">{errorBaja}</Mensaje>}
      {lista.error && <Mensaje tono="error">{leerErrorApi(lista.error).mensaje}</Mensaje>}

      <DataTable
        columnas={columnas}
        datos={cuentas}
        idDeFila={(c) => String(c.id)}
        cargando={lista.isPending}
        vacio={criterio ? MSG_156 : 'No existen cuentas de usuario registradas.'}
        IconoVacio={Users}
        accionVacia={criterio ? undefined : botonNuevo}
        claseDeFila={(c) => (detalle?.id === c.id || aEditar?.id === c.id ? 'bg-secondary' : undefined)}
        alAbrirFila={verDetalle}
        herramientas={
          <BusquedaServidor
            etiqueta="Buscar usuario por nombre o usuario (SEL-41 / SEL-38)"
            placeholder="Nombre o usuario"
            texto={texto}
            alCambiar={setTexto}
            alBuscar={buscar}
            alLimpiar={limpiarFiltro}
            hayFiltro={texto !== '' || criterio !== undefined}
          />
        }
      />

      <UsuariosNuevo
        abierto={abierto}
        alCerrar={() => setAbierto(false)}
        alGuardar={(mensaje) => {
          setAbierto(false);
          setExito(mensaje);
        }}
      />

      {detalle && (
        <DetalleCuenta
          cuenta={detalle}
          alCerrar={cerrarDetalle}
          alEditar={() => {
            setExito(null);
            setAEditar(detalle);
            setDetalle(null);
          }}
        />
      )}

      {aEditar && (
        <UsuariosEdicion
          cuenta={aEditar}
          alCerrar={() => setAEditar(null)}
          alGuardar={(mensaje) => {
            // Paso 7: MSG-159 y vuelta a la vista de consulta con TBL-45 actualizada.
            setAEditar(null);
            setDetalle(null);
            setExito(mensaje);
          }}
        />
      )}

      {/* BTN-92 confirma y BTN-93 cancela (LBL-41). */}
      <ConfirmDialog
        abierto={aDesactivar !== null}
        titulo={"Desactivar cuenta" /* LBL-41 */}
        descripcion={
          <>
            <span className="block font-medium">¿Confirma que desea desactivar esta cuenta?</span>
            <span className="block">La cuenta perderá el acceso al sistema; su registro e historial se conservan.</span>
          </>
        }
        textoConfirmar="Confirmar desactivación"
        textoOcupado="Desactivando…"
        ocupado={baja.isPending}
        destructivo
        alConfirmar={() => aDesactivar && baja.mutate(aDesactivar.id)}
        alCancelar={() => setADesactivar(null)}
      >
        {aDesactivar && (
          <Ficha
            filas={[
              ['Nombre completo', aDesactivar.nombreCompleto],
              ['Usuario', aDesactivar.usuario],
              ['Perfil', aDesactivar.perfil],
            ]}
          />
        )}
        {baja.error && <Mensaje tono="error">{leerErrorApi(baja.error).mensaje}</Mensaje>}
      </ConfirmDialog>
    </section>
  );
}
