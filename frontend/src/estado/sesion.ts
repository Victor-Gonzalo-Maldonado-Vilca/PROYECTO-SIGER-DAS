import { create } from 'zustand';
import { sesionGuardada } from '../api/cliente';
import type { Usuario } from '../tipos';

interface Sesion {
  usuario: Usuario | null;
  iniciar: (usuario: Usuario) => void;
  cerrar: () => void;
}

// MOD-01: usuario en sesión; el token sigue solo en sesionGuardada.
export const useSesion = create<Sesion>()((set) => ({
  usuario: null,
  iniciar: (usuario) => set({ usuario }),
  cerrar: () => {
    sesionGuardada.borrar();
    set({ usuario: null });
  },
}));
