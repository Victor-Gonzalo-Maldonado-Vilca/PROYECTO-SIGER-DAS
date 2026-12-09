import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PackageIcon, SendIcon, UserPlusIcon } from 'lucide-react';
import { describe, expect, it, vi } from 'vitest';
import { BotonNuevo } from '@/componentes/BotonNuevo';
import { Dialogo } from '@/componentes/Dialogo';
import { DialogoConfirmacion } from '@/componentes/DialogoConfirmacion';
import { DialogoDetalle } from '@/componentes/DialogoDetalle';
import { DialogoFormulario } from '@/componentes/DialogoFormulario';
import { Input } from '@/componentes/ui/input';

describe('BotonNuevo', () => {
  it('dice "Nuevo <entidad>" o "Nueva <entidad>" y avisa al pulsar', async () => {
    const alPulsar = vi.fn();
    const { rerender } = render(<BotonNuevo entidad="cliente" onClick={alPulsar} />);
    await userEvent.click(screen.getByRole('button', { name: 'Nuevo cliente' }));
    expect(alPulsar).toHaveBeenCalledOnce();
    rerender(<BotonNuevo entidad="proforma" femenino onClick={alPulsar} />);
    expect(screen.getByRole('button', { name: 'Nueva proforma' })).toBeTruthy();
  });
});

describe('Dialogo', () => {
  it('muestra el ícono del encabezado y el pie separado del contenido', () => {
    render(
      <Dialogo titulo="Nueva categoría" icono={PackageIcon} alCerrar={() => {}} pie={<button>Guardar</button>}>
        contenido
      </Dialogo>,
    );
    const dialogo = screen.getByRole('dialog', { name: 'Nueva categoría' });
    expect(dialogo.querySelector('[data-slot="dialogo-icono"]')).toBeTruthy();
    expect(dialogo.querySelector('[data-slot="dialogo-cuerpo"]')?.textContent).toBe('contenido');
    expect(dialogo.querySelector('[data-slot="dialog-footer"]')?.textContent).toBe('Guardar');
  });
});

describe('DialogoDetalle', () => {
  it('presenta secciones como lista de definición, con guion si falta el valor', async () => {
    const alCerrar = vi.fn();
    render(
      <DialogoDetalle
        icono={PackageIcon}
        titulo="Bujía NGK"
        subtitulo="Repuesto"
        estado={<span>Verde</span>}
        secciones={[
          {
            titulo: 'Stock',
            campos: [
              { etiqueta: 'Stock actual', valor: 12 },
              { etiqueta: 'Proveedor', valor: null },
            ],
          },
        ]}
        alCerrar={alCerrar}
      />,
    );
    const dialogo = screen.getByRole('dialog', { name: 'Bujía NGK' });
    expect(dialogo.textContent).toContain('Repuesto');
    expect(dialogo.textContent).toContain('Verde');
    expect(screen.getByRole('heading', { name: 'Stock' })).toBeTruthy();
    const terminos = [...dialogo.querySelectorAll('dt')].map((dt) => dt.textContent);
    const valores = [...dialogo.querySelectorAll('dd')].map((dd) => dd.textContent);
    expect(terminos).toEqual(['Stock actual', 'Proveedor']);
    expect(valores).toEqual(['12', '—']);
    await userEvent.click(screen.getAllByRole('button', { name: 'Cerrar' })[0]);
    expect(alCerrar).toHaveBeenCalled();
  });
});

describe('DialogoFormulario', () => {
  it('enfoca el primer campo, envía con Enter y muestra el error sin código', async () => {
    const alEnviar = vi.fn();
    const { rerender } = render(
      <DialogoFormulario icono={UserPlusIcon} titulo="Nuevo cliente" alCerrar={() => {}} alEnviar={alEnviar}>
        <Input aria-label="Nombre" />
      </DialogoFormulario>,
    );
    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Nombre' }));
    await userEvent.keyboard('Ana{Enter}');
    expect(alEnviar).toHaveBeenCalledOnce();

    rerender(
      <DialogoFormulario icono={UserPlusIcon} titulo="Nuevo cliente" alCerrar={() => {}} alEnviar={alEnviar} enviando error="El DNI ya existe.">
        <Input aria-label="Nombre" />
      </DialogoFormulario>,
    );
    expect(screen.getByRole('alert').textContent).toBe('El DNI ya existe.');
    expect(screen.getByRole('button', { name: /Guardando/ }).hasAttribute('disabled')).toBe(true);
    expect(screen.getByRole('button', { name: 'Cancelar' }).hasAttribute('disabled')).toBe(true);
  });
});

describe('DialogoConfirmacion', () => {
  it('las confirmaciones no destructivas también llevan ícono (S27)', () => {
    render(
      <DialogoConfirmacion titulo="Confirmar envío a SUNAT" icono={SendIcon} destructiva={false} etiquetaConfirmar="Enviar" alConfirmar={() => {}} alCerrar={() => {}} />,
    );
    expect(screen.getByRole('alertdialog').querySelector('[data-slot="dialogo-icono"] svg.lucide-send')).not.toBeNull();
  });

  it('es un alertdialog que enfoca Cancelar y confirma con el botón destructivo', async () => {
    const alConfirmar = vi.fn();
    const alCerrar = vi.fn();
    render(
      <DialogoConfirmacion titulo="¿Eliminar Bujía NGK?" descripcion="No se puede deshacer." alConfirmar={alConfirmar} alCerrar={alCerrar} />,
    );
    expect(screen.getByRole('alertdialog', { name: '¿Eliminar Bujía NGK?' })).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Cancelar' }));
    await userEvent.click(screen.getByRole('button', { name: 'Eliminar' }));
    expect(alConfirmar).toHaveBeenCalledOnce();
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(alCerrar).toHaveBeenCalled();
  });
});
