import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { LandmarkIcon, PencilIcon, Trash2Icon } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { api, leerErrorApi, type ErrorApi } from '../api/cliente';
import { Alerta } from '@/componentes/Alerta';
import { Dialogo } from '@/componentes/Dialogo';
import { EncabezadoPagina } from '@/componentes/EncabezadoPagina';
import { Button } from '@/componentes/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/componentes/ui/card';
import { Input } from '@/componentes/ui/input';
import { Label } from '@/componentes/ui/label';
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
    id: `fiscal-${campo}`,
    value: form[campo],
    onChange: (e: { target: { value: string } }) => setForm({ ...form, [campo]: e.target.value }),
    'aria-invalid': errorForm?.campo === campo || undefined,
  });

  const mostrarFormulario = editando || (!consulta.isLoading && !datos && !errorLectura);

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

  const campo = (clave: keyof Formulario, etiqueta: string, atributos?: { inputMode?: 'numeric'; maxLength: number }) => (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={`fiscal-${clave}`}>{etiqueta}</Label>
      <Input {...atributos} {...cambiar(clave)} />
    </div>
  );

  return (
    <section className="flex flex-col gap-6">
      <EncabezadoPagina icono={LandmarkIcon} titulo="Datos fiscales" />

      {exito && <Alerta tono="exito">{exito}</Alerta>}
      {errorLectura && <Alerta tono="error">{errorLectura.mensaje}</Alerta>}
      {consulta.isLoading && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Spinner /> Cargando…
        </p>
      )}
      {/* MSG-02: sin datos se pasa al registro inicial */}
      {!datos && consulta.data?.mensaje && !editando && <Alerta tono="info">{consulta.data.mensaje}</Alerta>}

      {mostrarFormulario && (
        <Card>
          <form onSubmit={enviar} noValidate className="flex flex-col gap-6">
            <CardHeader>
              <CardTitle>{editando ? 'Editar datos fiscales' : 'Registrar datos fiscales'}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                {campo('razonSocial', 'Razón social', { maxLength: 150 })}
                {campo('ruc', 'RUC', { inputMode: 'numeric', maxLength: 11 })}
                {campo('direccionFiscal', 'Dirección fiscal', { maxLength: 200 })}
                {campo('nombres', 'Nombres y apellidos del representante', { maxLength: 150 })}
                {campo('dni', 'DNI del representante', { inputMode: 'numeric', maxLength: 8 })}
                {campo('cargo', 'Cargo', { maxLength: 80 })}
              </div>
              {errorForm && <Alerta tono="error">{errorForm.mensaje}</Alerta>}
              <div className="flex flex-wrap justify-end gap-2">
                {editando && (
                  <Button
                    variant="secondary"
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
                  {guardando && <Spinner />}
                  {guardando ? 'Guardando…' : 'Guardar'}
                </Button>
              </div>
            </CardContent>
          </form>
        </Card>
      )}

      {datos && !editando && (
        <Card>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
            <CardTitle>Empresa y representante legal</CardTitle>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  limpiarAvisos();
                  setForm(aFormulario(datos));
                  setEditando(true);
                }}
              >
                <PencilIcon /> Editar
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setConfirmando(true)}>
                <Trash2Icon /> Eliminar
              </Button>
            </div>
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
        <Dialogo
          titulo="Eliminar datos fiscales"
          alCerrar={() => setConfirmando(false)}
          pie={
            <>
              <Button variant="secondary" disabled={eliminar.isPending} onClick={() => setConfirmando(false)}>
                Cancelar
              </Button>
              <Button
                variant="destructive"
                disabled={eliminar.isPending}
                onClick={() => {
                  limpiarAvisos();
                  eliminar.mutate();
                }}
              >
                {eliminar.isPending ? 'Eliminando…' : 'Aceptar'}
              </Button>
            </>
          }
        >
          <p className="text-sm">
            Se dará de baja la empresa y su representante. Mientras no haya datos fiscales vigentes no se podrán
            emitir comprobantes. ¿Desea continuar?
          </p>
          {eliminar.error && <Alerta tono="error">{leerErrorApi(eliminar.error).mensaje}</Alerta>}
        </Dialogo>
      )}
    </section>
  );
}
