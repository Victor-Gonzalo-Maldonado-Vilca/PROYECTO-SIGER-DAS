// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { DosLineas, FechaHora } from './celdas';

afterEach(cleanup);

describe('celdas (D21)', () => {
  it('FechaHora muestra la fecha corta y la hora sin segundos en una línea secundaria', () => {
    const { container } = render(<FechaHora iso="2026-11-29T14:19:55" />);
    const [dia, hora] = [...container.querySelectorAll('[data-slot="dos-lineas"] > span')].map((s) => s.textContent);
    expect(dia).toBe('29/11/2026');
    expect(hora).toMatch(/^2:19\s?p\.\s?m\.$/);
  });

  it('DosLineas deja ver el texto completo al pasar el puntero cuando se trunca', () => {
    const { container } = render(<DosLineas principal="Transportes El Misti S.A.C." secundario="20123456789" />);
    expect(container.querySelector('[title="Transportes El Misti S.A.C."]')).not.toBeNull();
  });
});
