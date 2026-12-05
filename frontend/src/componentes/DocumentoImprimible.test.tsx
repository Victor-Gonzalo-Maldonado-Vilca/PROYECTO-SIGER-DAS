// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { DocumentoImprimible } from './DocumentoImprimible';

afterEach(cleanup);

describe('DocumentoImprimible (D17)', () => {
  it('encabeza con la marca, el recuadro de tipo y número, las partes y los totales', () => {
    render(
      <DocumentoImprimible
        tipo="Factura electrónica"
        numero="F001-00012"
        emisor={{ nombre: 'Moto Rider SAC', ruc: '20123456789', direccion: 'Av. Ejército 101' }}
        datos={[{ etiqueta: 'Cliente', valor: 'Ana Pérez' }]}
        totales={[{ etiqueta: 'Subtotal', valor: 'S/ 84.75' }, { etiqueta: 'Total', valor: 'S/ 100.00', destacado: true }]}
        pie="Representación impresa del comprobante electrónico."
      >
        <table><tbody><tr><td>Casco</td></tr></tbody></table>
      </DocumentoImprimible>,
    );
    const doc = screen.getByRole('article', { name: 'Factura electrónica F001-00012' });
    expect(doc.getAttribute('data-slot')).toBe('documento');
    expect(doc.querySelector('[data-slot="app-brand"]')?.textContent).toContain('SIGER');
    expect(screen.getByText('RUC 20123456789')).toBeDefined();
    expect(screen.getByText('Ana Pérez')).toBeDefined();
    expect(screen.getByText('S/ 100.00').closest('[data-destacado="true"]')).not.toBeNull();
    expect(screen.getByText('Representación impresa del comprobante electrónico.')).toBeDefined();
  });
});
