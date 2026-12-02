import { describe, expect, it } from 'vitest';
import { decidirAlerta } from './AlertasStock';

describe('decidirAlerta (ILA-0050 y ILA-0052)', () => {
  it('sin umbral nunca hay alerta', () => expect(decidirAlerta(0, null, false)).toBe('NADA'));
  it('stock sobre el umbral sin alerta activa no hace nada', () => expect(decidirAlerta(10, 5, false)).toBe('NADA'));
  it('stock igual al umbral genera la alerta', () => expect(decidirAlerta(5, 5, false)).toBe('GENERAR'));
  it('stock bajo el umbral con alerta activa no duplica', () => expect(decidirAlerta(2, 5, true)).toBe('NADA'));
  it('stock sobre el umbral con alerta activa la resuelve', () => expect(decidirAlerta(6, 5, true)).toBe('RESOLVER'));
  it('reabastecer sin superar el umbral deja la alerta', () => expect(decidirAlerta(5, 5, true)).toBe('NADA'));
});
