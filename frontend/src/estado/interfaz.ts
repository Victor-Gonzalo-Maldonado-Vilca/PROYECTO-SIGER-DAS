import { create } from 'zustand';

interface Interfaz {
  pestana: string | null;
  fijarPestana: (pestana: string | null) => void;
}

// D14: pestaña activa de la pantalla, para mostrarla en el breadcrumb.
export const useInterfaz = create<Interfaz>()((set) => ({
  pestana: null,
  fijarPestana: (pestana) => set({ pestana }),
}));
