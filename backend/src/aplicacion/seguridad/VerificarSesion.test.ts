import { describe, expect, it } from 'vitest';
import { ErrorAutenticacion } from '../../dominio/compartido/errores';
import { Modulos, Rol, type UsuarioAutenticado } from '../../dominio/seguridad/permisos';
import { VerificarSesion } from './VerificarSesion';

// Cuenta 1 activa: su perfil ya solo tiene MOD-02 aunque el token diga MOD-01 y MOD-02.
const verificar = new VerificarSesion({
  permisosVigentes: async (id) => (id === 1 ? { rol: Rol.MECANICO, modulos: [Modulos.ORDENES_SERVICIO] } : null),
});
const delToken: UsuarioAutenticado = {
  id: 1,
  usuario: 'aquispe',
  nombreCompleto: 'A',
  rol: Rol.MECANICO,
  modulos: [Modulos.SEGURIDAD, Modulos.ORDENES_SERVICIO],
};

describe('CU-SEG-06 / CU-SEG-09 Verificar la sesión en cada petición', () => {
  it('una cuenta activa recibe el rol y los módulos actuales de su perfil (ILA-0033)', async () => {
    await expect(verificar.ejecutar(delToken)).resolves.toEqual({ ...delToken, modulos: [Modulos.ORDENES_SERVICIO] });
  });

  it('rechaza una cuenta inactiva o inexistente aunque el token sea válido (ILA-0070)', async () => {
    const otra = { ...delToken, id: 2 };
    await expect(verificar.ejecutar(otra)).rejects.toBeInstanceOf(ErrorAutenticacion);
    await expect(verificar.ejecutar(otra)).rejects.toThrow('Sesión no válida o expirada.');
  });
});
