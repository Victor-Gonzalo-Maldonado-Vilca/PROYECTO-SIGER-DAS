import { Pencil, Trash2 } from 'lucide-react';
import { Campo } from '@/componentes/Campo';
import { Codigo } from '@/componentes/celdas';
import { ConfirmDialog } from '@/componentes/ConfirmDialog';
import { FormSection } from '@/componentes/FormSection';
import { Mensaje } from '@/componentes/Mensaje';
import { PageHeader } from '@/componentes/PageHeader';
import { Acciones } from '@/componentes/Panel';
import { DetailList } from '@/componentes/SidePanel';
import { Button } from '@/componentes/ui/button';
import { Input } from '@/componentes/ui/input';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api, leerErrorApi, type ErrorApi } from '../api/cliente';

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
  const [confirmando, setConfirmando] = useState(false);
  const [exito, setExito] = useState<string | null>(null);

  const consulta = useQuery({
    queryKey: ['datos-fiscales'],
    queryFn: async () => (await api.get<{ datos: DatosFiscalesApi | null; mensaje?: string }>('/datos-fiscales')).data,
  });
  const datos = consulta.data?.datos ?? null;

  const terminar = (mensaje: string) => {
    setExito(mensaje); // LBL-01
    setEditando(false);
    setConfirmando(false);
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
    setExito(null);
    registrar.reset();
    actualizar.reset();
    eliminar.reset();
  };

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    limpiarAvisos();
    if (editando) actualizar.mutate();
    else registrar.mutate();
  };

  const cambiar = (campo: keyof Formulario) => ({
    value: form[campo],
    onChange: (e: { target: { value: string } }) => setForm({ ...form, [campo]: e.target.value }),
    'aria-invalid': errorForm?.campo === campo,
  });

  const mostrarFormulario = editando || (!consulta.isLoading && !datos && !errorLectura);

  return (
    <section className="flex flex-col gap-section">
      <PageHeader
        titulo="Datos fiscales"
        acciones={
          datos && !editando && (
            <>
              <Button type="button" variant="outline" onClick={() => setConfirmando(true)}>
                <Trash2 data-icon="inline-start" aria-hidden="true" />
                Eliminar
              </Button>
              <Button
                type="button"
                onClick={() => {
                  limpiarAvisos();
                  setForm(aFormulario(datos));
                  setEditando(true);
                }}
              >
                <Pencil data-icon="inline-start" aria-hidden="true" />
                Editar
              </Button>
            </>
          )
        }
      />

      {exito && <Mensaje tono="exito">{exito}</Mensaje>}
      {errorLectura && <Mensaje tono="error">{errorLectura.mensaje}</Mensaje>}
      {consulta.isLoading && <p data-slot="texto" role="status" className="text-sm text-muted-foreground">Cargando…</p>}
      {/* MSG-02: sin datos se pasa al registro inicial */}
      {!datos && consulta.data?.mensaje && !editando && <Mensaje tono="info">{consulta.data.mensaje}</Mensaje>}

      {mostrarFormulario && (
        <form className="flex flex-col gap-section" onSubmit={enviar} noValidate aria-label={editando ? 'Editar datos fiscales' : 'Registrar datos fiscales'}>
          <FormSection titulo="Empresa">
            <Campo etiqueta="Razón social">
              <Input maxLength={150} {...cambiar('razonSocial')} />
            </Campo>
            <Campo etiqueta="RUC">
              <Input inputMode="numeric" maxLength={11} {...cambiar('ruc')} />
            </Campo>
            <Campo etiqueta="Dirección fiscal">
              <Input maxLength={200} {...cambiar('direccionFiscal')} />
            </Campo>
          </FormSection>
          <FormSection titulo="Representante legal">
            <Campo etiqueta="Nombres y apellidos del representante">
              <Input maxLength={150} {...cambiar('nombres')} />
            </Campo>
            <Campo etiqueta="DNI del representante">
              <Input inputMode="numeric" maxLength={8} {...cambiar('dni')} />
            </Campo>
            <Campo etiqueta="Cargo">
              <Input maxLength={80} {...cambiar('cargo')} />
            </Campo>
          </FormSection>
          {errorForm && <Mensaje tono="error">{errorForm.mensaje}</Mensaje>}
          <Acciones>
            {editando && (
              <Button
                type="button"
                variant="outline"
                disabled={guardando}
                onClick={() => {
                  limpiarAvisos();
                  setEditando(false);
                  setForm(VACIO);
                }}
              >
                Cancelar
              </Button>
            )}
            <Button type="submit" disabled={guardando}>
              {guardando ? 'Guardando…' : 'Guardar'}
            </Button>
          </Acciones>
        </form>
      )}

      {datos && !editando && (
        <div className="flex flex-col gap-section">
          <FormSection titulo="Empresa">
            <div className="sm:col-span-2 lg:col-span-3">
              <DetailList
                datos={[
                  { etiqueta: 'Razón social', valor: datos.razonSocial },
                  { etiqueta: 'RUC', valor: <Codigo>{datos.ruc}</Codigo> },
                  { etiqueta: 'Dirección fiscal', valor: datos.direccionFiscal },
                ]}
              />
            </div>
          </FormSection>
          <FormSection titulo="Representante legal">
            <div className="sm:col-span-2 lg:col-span-3">
              <DetailList
                datos={[
                  { etiqueta: 'Representante', valor: datos.representante.nombres },
                  { etiqueta: 'DNI', valor: <Codigo>{datos.representante.dni}</Codigo> },
                  { etiqueta: 'Cargo', valor: datos.representante.cargo },
                ]}
              />
            </div>
          </FormSection>
        </div>
      )}

      <ConfirmDialog
        abierto={confirmando}
        titulo="Eliminar datos fiscales"
        descripcion="Se dará de baja la empresa y su representante. Mientras no haya datos fiscales vigentes no se podrán emitir comprobantes. ¿Desea continuar?"
        textoConfirmar="Aceptar"
        textoOcupado="Eliminando…"
        ocupado={eliminar.isPending}
        destructivo
        alConfirmar={() => {
          limpiarAvisos();
          eliminar.mutate();
        }}
        alCancelar={() => setConfirmando(false)}
      >
        {eliminar.error && <Mensaje tono="error">{leerErrorApi(eliminar.error).mensaje}</Mensaje>}
      </ConfirmDialog>
    </section>
  );
}
