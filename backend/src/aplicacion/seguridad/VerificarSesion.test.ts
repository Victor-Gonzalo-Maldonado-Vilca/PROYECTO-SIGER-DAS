import { describe, expect, it } from 'vitest';
import { ErrorAutenticacion } from '../../dominio/compartido/errores';
import { VerificarSesion } from './VerificarSesion';

const activas = new Set([1]);
const verificar = new VerificarSesion({ cuentaActiva: async (id) => activas.has(id) });

describe('CU-SEG-06 Revocar sesiones de cuentas desactivadas', () => {
  it('deja pasar una cuenta activa', async () => {
    await expect(verificar.ejecutar(1)).resolves.toBeUndefined();
  });

  it('rechaza una cuenta inactiva o inexistente aunque el token sea válido', async () => {
    await expect(verificar.ejecutar(2)).rejects.toBeInstanceOf(ErrorAutenticacion);
    await expect(verificar.ejecutar(2)).rejects.toThrow('Sesión no válida o expirada.');
  });
});
