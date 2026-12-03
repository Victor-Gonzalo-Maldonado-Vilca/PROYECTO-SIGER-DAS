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
    <section>
      <div className="encabezado">
        <h2>Datos fiscales</h2>
      </div>

      {exito && <p className="mensaje exito">{exito}</p>}
      {errorLectura && <p className="mensaje error">{errorLectura.mensaje}</p>}
      {consulta.isLoading && <p className="sutil">Cargando…</p>}
      {/* MSG-02: sin datos se pasa al registro inicial */}
      {!datos && consulta.data?.mensaje && !editando && <p className="mensaje">{consulta.data.mensaje}</p>}

      {mostrarFormulario && (
        <form className="tarjeta" onSubmit={enviar} noValidate>
          <h3>{editando ? 'Editar datos fiscales' : 'Registrar datos fiscales'}</h3>
          <div className="rejilla">
            <label>
              Razón social
              <input maxLength={150} {...cambiar('razonSocial')} />
            </label>
            <label>
              RUC
              <input inputMode="numeric" maxLength={11} {...cambiar('ruc')} />
            </label>
            <label>
              Dirección fiscal
              <input maxLength={200} {...cambiar('direccionFiscal')} />
            </label>
            <label>
              Nombres y apellidos del representante
              <input maxLength={150} {...cambiar('nombres')} />
            </label>
            <label>
              DNI del representante
              <input inputMode="numeric" maxLength={8} {...cambiar('dni')} />
            </label>
            <label>
              Cargo
              <input maxLength={80} {...cambiar('cargo')} />
            </label>
          </div>
          {errorForm && <p className="mensaje error">{errorForm.mensaje}</p>}
          <div className="acciones">
            {editando && (
              <button
                type="button"
                className="secundario"
                disabled={guardando}
                onClick={() => {
                  limpiarAvisos();
                  setEditando(false);
                  setForm(VACIO);
                }}
              >
                Cancelar
              </button>
            )}
            <button type="submit" disabled={guardando}>
              {guardando ? 'Guardando…' : 'Guardar'}
            </button>
          </div>
        </form>
      )}

      {datos && !editando && (
        <div className="tarjeta">
          <div className="encabezado">
            <h3>Empresa y representante legal</h3>
            <div className="acciones">
              <button
                className="secundario"
                onClick={() => {
                  limpiarAvisos();
                  setForm(aFormulario(datos));
                  setEditando(true);
                }}
              >
                Editar
              </button>
              <button className="secundario" onClick={() => setConfirmando(true)}>
                Eliminar
              </button>
            </div>
          </div>
          <dl className="ficha">
            <dt>Razón social</dt>
            <dd>{datos.razonSocial}</dd>
            <dt>RUC</dt>
            <dd>{datos.ruc}</dd>
            <dt>Dirección fiscal</dt>
            <dd>{datos.direccionFiscal}</dd>
            <dt>Representante</dt>
            <dd>{datos.representante.nombres}</dd>
            <dt>DNI</dt>
            <dd>{datos.representante.dni}</dd>
            <dt>Cargo</dt>
            <dd>{datos.representante.cargo}</dd>
          </dl>
        </div>
      )}

      {confirmando && (
        <div className="fondo-modal">
          <div className="modal" role="dialog" aria-label="Confirmación de eliminación">
            <h3>Eliminar datos fiscales</h3>
            <p>
              Se dará de baja la empresa y su representante. Mientras no haya datos fiscales vigentes no se podrán
              emitir comprobantes. ¿Desea continuar?
            </p>
            {eliminar.error && <p className="mensaje error">{leerErrorApi(eliminar.error).mensaje}</p>}
            <div className="acciones">
              <button className="secundario" disabled={eliminar.isPending} onClick={() => setConfirmando(false)}>
                Cancelar
              </button>
              <button
                disabled={eliminar.isPending}
                onClick={() => {
                  limpiarAvisos();
                  eliminar.mutate();
                }}
              >
                {eliminar.isPending ? 'Eliminando…' : 'Aceptar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
