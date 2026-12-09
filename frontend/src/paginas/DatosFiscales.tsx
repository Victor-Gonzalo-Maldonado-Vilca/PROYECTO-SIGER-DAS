import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { LandmarkIcon, PencilIcon, Trash2Icon } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { api, leerErrorApi, type ErrorApi } from '../api/cliente';
import { Alerta } from '@/componentes/Alerta';
import { BotonNuevo } from '@/componentes/BotonNuevo';
import { Campo } from '@/componentes/Campo';
import { DialogoConfirmacion } from '@/componentes/DialogoConfirmacion';
import { DialogoFormulario } from '@/componentes/DialogoFormulario';
import { EncabezadoPagina } from '@/componentes/EncabezadoPagina';
import { MenuAcciones } from '@/componentes/MenuAcciones';
import { Card, CardContent, CardHeader, CardTitle } from '@/componentes/ui/card';
import { Input } from '@/componentes/ui/input';
import { Spinner } from '@/componentes/ui/spinner';

/**
 * INT-071 a INT-074 — Datos fiscales y representación legal (EDU-0018, solo Gerente).
 * INP-13 Razón Social · INP-14 RUC · INP-15 Dirección · INP-01 Nombres · INP-16 DNI · INP-17 Cargo
 * · TBL-10 · BTN-01 Guardar · BTN-02 Cancelar · BTN-03 Editar · BTN-04 Eliminar · LBL-04 confirmación.
 */

interface DatosFiscalesApi {
  emisorId: number;
  version: number;
  razonSocial: string;
  ruc: string;
  direccionFiscal: string;
  representante: { nombres: string; dni: string; cargo: string };
}

interface Formulario {
  razonSocial: string;
  ruc: string;
  direccionFiscal: string;
  nombres: string;
  dni: string;
  cargo: string;
}

const VACIO: Formulario = { razonSocial: '', ruc: '', direccionFiscal: '', nombres: '', dni: '', cargo: '' };

const aFormulario = (d: DatosFiscalesApi): Formulario => ({
  razonSocial: d.razonSocial,
  ruc: d.ruc,
  direccionFiscal: d.direccionFiscal,
  nombres: d.representante.nombres,
  dni: d.representante.dni,
  cargo: d.representante.cargo,
});

const aCuerpo = (f: Formulario) => ({
  razonSocial: f.razonSocial,
  ruc: f.ruc,
  direccionFiscal: f.direccionFiscal,
  representante: { nombres: f.nombres, dni: f.dni, cargo: f.cargo },
});

export default function DatosFiscales() {
  const consultas = useQueryClient();
  const [form, setForm] = useState<Formulario>(VACIO);
  const [editando, setEditando] = useState(false);
  // Sin datos vigentes el registro se abre solo (MSG-02); Cancelar lo descarta hasta pulsar «Nuevo».
  const [registroDescartado, setRegistroDescartado] = useState(false);
  const [confirmando, setConfirmando] = useState(false);

  const consulta = useQuery({
    queryKey: ['datos-fiscales'],
    queryFn: async () => (await api.get<{ datos: DatosFiscalesApi | null; mensaje?: string }>('/datos-fiscales')).data,
  });
  const datos = consulta.data?.datos ?? null;

  const terminar = (mensaje: string) => {
    toast.success(mensaje);
    setEditando(false);
    setConfirmando(false);
    setRegistroDescartado(false);
    setForm(VACIO);
    return consultas.invalidateQueries({ queryKey: ['datos-fiscales'] });
  };

  const registrar = useMutation({
    mutationFn: async () => (await api.post<{ mensaje: string }>('/datos-fiscales', aCuerpo(form))).data,
    onSuccess: (r) => terminar(r.mensaje),
  });
  const actualizar = useMutation({
    mutationFn: async () =>
      (await api.put<{ mensaje: string }>('/datos-fiscales', { ...aCuerpo(form), version: datos?.version })).data,
    onSuccess: (r) => terminar(r.mensaje),
  });
  const eliminar = useMutation({
    mutationFn: async () => (await api.delete<{ mensaje: string }>('/datos-fiscales')).data,
    onSuccess: (r) => terminar(r.mensaje),
  });

  const guardando = registrar.isPending || actualizar.isPending;
  const errorForm: ErrorApi | null = registrar.error
    ? leerErrorApi(registrar.error)
    : actualizar.error
      ? leerErrorApi(actualizar.error)
      : null;
  const errorLectura: ErrorApi | null = consulta.error ? leerErrorApi(consulta.error) : null;

  const limpiarAvisos = () => {
    registrar.reset();
    actualizar.reset();
    eliminar.reset();
  };

  const campo = (clave: keyof Formulario, etiqueta: string, atributos?: { inputMode?: 'numeric'; maxLength: number }) => (
    <Campo id={`fiscal-${clave}`} etiqueta={etiqueta}>
      <Input
        {...atributos}
        value={form[clave]}
        onChange={(e) => setForm({ ...form, [clave]: e.target.value })}
        aria-invalid={errorForm?.campo === clave || undefined}
      />
    </Campo>
  );

  const formularioAbierto = editando || (!consulta.isLoading && !datos && !errorLectura && !registroDescartado);

  const cerrarFormulario = () => {
    limpiarAvisos();
    setEditando(false);
    setRegistroDescartado(true);
    setForm(VACIO);
  };

  const ficha: Array<[string, string]> = datos
    ? [
        ['Razón social', datos.razonSocial],
        ['RUC', datos.ruc],
        ['Dirección fiscal', datos.direccionFiscal],
        ['Representante', datos.representante.nombres],
        ['DNI', datos.representante.dni],
        ['Cargo', datos.representante.cargo],
      ]
    : [];

  return (
    <section className="flex flex-col gap-6">
      <EncabezadoPagina
        icono={LandmarkIcon}
        titulo="Datos fiscales"
        acciones={
          !datos &&
          !consulta.isLoading && (
            <BotonNuevo
              entidad="registro fiscal"
              onClick={() => {
                limpiarAvisos();
                setRegistroDescartado(false);
              }}
            />
          )
        }
      />

      {errorLectura && <Alerta tono="error">{errorLectura.mensaje}</Alerta>}
      {consulta.isLoading && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Spinner /> Cargando…
        </p>
      )}
      {!datos && consulta.data?.mensaje && !editando && <Alerta tono="info">{consulta.data.mensaje}</Alerta>}

      {formularioAbierto && (
        <DialogoFormulario
          titulo={editando ? 'Editar datos fiscales' : 'Registrar datos fiscales'}
          icono={LandmarkIcon}
          ancho="amplio"
          enviando={guardando}
          error={errorForm?.mensaje}
          alCerrar={cerrarFormulario}
          alEnviar={() => {
            limpiarAvisos();
            if (editando) actualizar.mutate();
            else registrar.mutate();
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            {campo('razonSocial', 'Razón social', { maxLength: 150 })}
            {campo('ruc', 'RUC', { inputMode: 'numeric', maxLength: 11 })}
            {campo('direccionFiscal', 'Dirección fiscal', { maxLength: 200 })}
            {campo('nombres', 'Nombres y apellidos del representante', { maxLength: 150 })}
            {campo('dni', 'DNI del representante', { inputMode: 'numeric', maxLength: 8 })}
            {campo('cargo', 'Cargo', { maxLength: 80 })}
          </div>
        </DialogoFormulario>
      )}

      {datos && (
        <Card>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
            <CardTitle>Empresa y representante legal</CardTitle>
            <MenuAcciones
              etiqueta="Acciones de datos fiscales"
              acciones={[
                {
                  etiqueta: 'Editar',
                  icono: PencilIcon,
                  alSeleccionar: () => {
                    limpiarAvisos();
                    setForm(aFormulario(datos));
                    setEditando(true);
                  },
                },
                { etiqueta: 'Eliminar', icono: Trash2Icon, destructiva: true, alSeleccionar: () => setConfirmando(true) },
              ]}
            />
          </CardHeader>
          <CardContent>
            <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-[max-content_1fr]">
              {ficha.map(([etiqueta, valor]) => (
                <div key={etiqueta} className="contents">
                  <dt className="font-medium text-muted-foreground">{etiqueta}</dt>
                  <dd className="break-words">{valor}</dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>
      )}

      {confirmando && (
        <DialogoConfirmacion
          titulo="Eliminar datos fiscales"
          descripcion="Se dará de baja la empresa y su representante. Mientras no haya datos fiscales vigentes no se podrán emitir comprobantes. ¿Desea continuar?"
          etiquetaConfirmar="Aceptar"
          procesando={eliminar.isPending}
          error={eliminar.error ? leerErrorApi(eliminar.error).mensaje : null}
          alConfirmar={() => {
            limpiarAvisos();
            eliminar.mutate();
          }}
          alCerrar={() => setConfirmando(false)}
        />
      )}
    </section>
  );
}
