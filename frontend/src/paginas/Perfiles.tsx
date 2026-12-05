import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, ShieldCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { ConfirmDialog } from '@/componentes/ConfirmDialog';
import { DataTable } from '@/componentes/DataTable';
import { Mensaje } from '@/componentes/Mensaje';
import { PageHeader } from '@/componentes/PageHeader';
import { Ficha } from '@/componentes/Panel';
import { ROLES, type FilaPerfil, type Modulo } from '@/componentes/PerfilesComun';
import { columnasPerfiles } from '@/componentes/PerfilesColumnas';
import { DetallePerfil } from '@/componentes/PerfilesDetalle';
import { PerfilesEdicion } from '@/componentes/PerfilesEdicion';
import { PerfilesNuevo } from '@/componentes/PerfilesNuevo';
import { BusquedaServidor } from '@/componentes/PersonalBusqueda';
import { Button } from '@/componentes/ui/button';
import { api, leerErrorApi } from '../api/cliente';

// Gestión de Permisos (MOD-01, EDU-0008): registro INT-031 (ILA-0031 / CU-SEG-07), consulta INT-032 con MOD-11 (ILA-0032 / CU-SEG-08)
// edición INT-033 con MOD-12 (ILA-0033 / CU-SEG-09) y eliminación INT-034 con MOD-13 (ILA-0034 / CU-SEG-10).

const MSG_98 = 'No se encontraron perfiles de permisos registrados en el sistema. Puede iniciar el registro de un nuevo perfil.';
const MSG_99 = 'No se encontraron perfiles que coincidan con el criterio de búsqueda ingresado. Verifique el dato e intente nuevamente.';
const CRITERIO_VACIO = 'Debe ingresar un criterio de búsqueda válido.';

export default function Perfiles() {
  const [abierto, setAbierto] = useState(false);
  const [exito, setExito] = useState<string | null>(null);
  // ILA-0032: INP-58 (texto escrito), criterio aplicado con BTN-13 y perfil abierto en MOD-11.
  const [texto, setTexto] = useState('');
  const [criterio, setCriterio] = useState<string | undefined>(undefined);
  const [avisoBusqueda, setAvisoBusqueda] = useState<string | null>(null);
  const [detalle, setDetalle] = useState<FilaPerfil | null>(null);
  // ILA-0033: perfil abierto en MOD-12.
  const [aEditar, setAEditar] = useState<FilaPerfil | null>(null);
  // ILA-0034: perfil validado por BTN-49 y abierto en MOD-13, y el error que impide eliminar.
  const [aEliminar, setAEliminar] = useState<FilaPerfil | null>(null);
  const [errorBaja, setErrorBaja] = useState<string | null>(null);
  const consultas = useQueryClient();

  // ILA-0032 pasos 2 a 9: TBL-26 por código, filtrada por INP-58.
  const lista = useQuery({
    queryKey: ['perfiles', 'lista', criterio],
    queryFn: async () => (await api.get<FilaPerfil[]>('/perfiles', { params: criterio ? { q: criterio } : {} })).data,
    placeholderData: (anteriores) => anteriores,
  });
  // Paso 6: CHK-01 con los módulos de Tab_modulo.
  const catalogo = useQuery({
    queryKey: ['perfiles', 'modulos'],
    queryFn: async () => (await api.get<Modulo[]>('/perfiles/modulos')).data,
  });

  // BTN-49 (pasos 5 a 7): el backend verifica las cuentas del perfil antes de abrir MOD-13; si las hay, MSG-101.
  const verificacion = useMutation({
    mutationFn: async (p: FilaPerfil) => (await api.get(`/perfiles/${p.id}/eliminacion`)).data,
    onSuccess: (_r, p) => setAEliminar(p),
    onError: (e) => setErrorBaja(leerErrorApi(e).mensaje),
  });

  // BTN-50: el backend vuelve a contar las cuentas (ESP-0034 paso 5).
  const baja = useMutation({
    mutationFn: async (id: number) => (await api.delete<{ mensaje: string }>(`/perfiles/${id}`)).data,
    onSuccess: (r) => setExito(r.mensaje), // MSG-102
    onError: (e) => setErrorBaja(leerErrorApi(e).mensaje),
    // En ambos casos se cierra MOD-13 y se refresca TBL-26.
    onSettled: async () => {
      setAEliminar(null);
      await consultas.invalidateQueries({ queryKey: ['perfiles'] });
      await consultas.invalidateQueries({ queryKey: ['cuentas', 'opciones'] });
    },
  });

  const pedirEliminacion = (p: FilaPerfil) => {
    setExito(null);
    setErrorBaja(null);
    verificacion.mutate(p);
  };

  const modulos = catalogo.data ?? [];
  const perfiles = lista.data ?? [];
  const nombreModulo = (codigo: string) => modulos.find((m) => m.codigo === codigo)?.nombre ?? codigo;

  // BTN-46
  const nuevo = () => {
    setAbierto(true);
    setExito(null);
  };

  const editar = (p: FilaPerfil) => {
    setExito(null);
    setErrorBaja(null);
    setAEditar(p);
  };

  // BTN-13: con INP-58 vacío no se consulta (ESP-0032 paso 2).
  const buscar = (e: FormEvent) => {
    e.preventDefault();
    const valor = texto.trim();
    if (!valor) {
      setAvisoBusqueda(CRITERIO_VACIO);
      return;
    }
    setAvisoBusqueda(null);
    setCriterio(valor);
  };

  // BTN-16: limpia INP-58 y recarga todos los perfiles.
  const limpiarFiltro = () => {
    setTexto('');
    setAvisoBusqueda(null);
    setCriterio(undefined);
  };

  const columnas = columnasPerfiles({
    nombreModulo,
    alVer: setDetalle,
    alEditar: editar,
    alEliminar: pedirEliminacion,
    verificando: verificacion.isPending,
  });

  const botonNuevo = (
    <Button type="button" onClick={nuevo}>
      <Plus data-icon="inline-start" />
      Nuevo perfil
    </Button>
  );
  const errorCarga = lista.error ?? catalogo.error;

  return (
    <section className="flex flex-col gap-section">
      <PageHeader titulo="Gestión de Permisos" acciones={botonNuevo} />

      {exito && <Mensaje tono="exito">{exito}</Mensaje>}
      {errorBaja && <Mensaje tono="error">{errorBaja}</Mensaje>}
      {avisoBusqueda && <Mensaje tono="error">{avisoBusqueda}</Mensaje>}
      {errorCarga && <Mensaje tono="error">{leerErrorApi(errorCarga).mensaje}</Mensaje>}

      <DataTable
        columnas={columnas}
        datos={perfiles}
        idDeFila={(p) => String(p.id)}
        cargando={lista.isPending}
        vacio={criterio ? MSG_99 : MSG_98}
        IconoVacio={ShieldCheck}
        accionVacia={criterio ? undefined : botonNuevo}
        claseDeFila={(p) => ([detalle, aEditar, aEliminar].some((x) => x?.id === p.id) ? 'bg-secondary' : undefined)}
        alAbrirFila={setDetalle}
        herramientas={
          <BusquedaServidor
            etiqueta={"Buscar perfil por nombre o rol" /* INP-58 */}
            placeholder="Nombre del perfil o rol"
            texto={texto}
            alCambiar={setTexto}
            alBuscar={buscar}
            alLimpiar={limpiarFiltro}
            hayFiltro={texto !== '' || criterio !== undefined || avisoBusqueda !== null}
          />
        }
      />

      <PerfilesNuevo
        abierto={abierto}
        modulos={modulos}
        cargandoModulos={catalogo.isPending}
        alCerrar={() => setAbierto(false)}
        alGuardar={(mensaje) => {
          setAbierto(false);
          setExito(mensaje);
        }}
      />

      {detalle && (
        <DetallePerfil
          perfil={detalle}
          modulos={modulos}
          alCerrar={() => setDetalle(null)}
          alEditar={() => {
            editar(detalle);
            setDetalle(null);
          }}
        />
      )}

      {/* MOD-13: LBL-18, BTN-02 cancela y BTN-50 confirma. */}
      <ConfirmDialog
        abierto={aEliminar !== null}
        titulo={"Eliminar perfil de permisos" /* MOD-13 */}
        descripcion={
          aEliminar && (
            <>
              ¿Está seguro de que desea eliminar el perfil de permisos {aEliminar.nombre} asociado al rol {ROLES[aEliminar.rol]}? Esta
              acción es permanente e irreversible. El perfil eliminado no podrá recuperarse y deberá ser creado nuevamente si se
              requiere en el futuro.
            </>
          )
        }
        textoConfirmar="Confirmar eliminación"
        textoOcupado="Eliminando…"
        ocupado={baja.isPending}
        destructivo
        alConfirmar={() => aEliminar && baja.mutate(aEliminar.id)}
        alCancelar={() => setAEliminar(null)}
      >
        {aEliminar && (
          <Ficha
            filas={[
              ['Nombre del perfil', aEliminar.nombre],
              ['Rol asociado', ROLES[aEliminar.rol]],
            ]}
          />
        )}
      </ConfirmDialog>

      {aEditar && (
        <PerfilesEdicion
          perfil={aEditar}
          modulos={modulos}
          alCerrar={() => setAEditar(null)}
          alGuardar={(mensaje) => {
            // Paso 17: cierra MOD-12, TBL-26 ya se refrescó y se muestra MSG-100.
            setAEditar(null);
            setExito(mensaje);
          }}
        />
      )}
    </section>
  );
}
