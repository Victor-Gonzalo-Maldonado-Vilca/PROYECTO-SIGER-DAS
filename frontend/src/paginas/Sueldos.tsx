import { Plus, Wallet } from 'lucide-react';
import { useState } from 'react';
import { PageHeader } from '@/componentes/PageHeader';
import { PageTabs } from '@/componentes/PageTabs';
import { SueldosBase } from '@/componentes/SueldosBase';
import { PagosSueldo } from '@/componentes/SueldosPagos';
import { Button } from '@/componentes/ui/button';

// Gestión de Sueldos (EDU-0011, solo el Gerente): sueldos base INT-044 (ILA-0044) con edición MOD-20 (ILA-0046) y eliminación MOD-21 (ILA-0047), pagos INT-048 (ILA-0048) e historial INT-045 (ILA-0045).

const PESTANAS = [
  { valor: 'sueldos', etiqueta: 'Sueldos base', Icono: Wallet },
  { valor: 'pagos', etiqueta: 'Pagos' },
];

export default function Sueldos() {
  const [pestana, setPestana] = useState('sueldos');
  // El panel de registro de cada pestaña se abre desde la acción primaria de la página.
  const [nuevoSueldo, setNuevoSueldo] = useState(false);
  const [nuevoPago, setNuevoPago] = useState(false);

  return (
    <section className="flex flex-col gap-section">
      <PageHeader
        titulo="Gestión de Sueldos"
        acciones={
          <Button type="button" onClick={() => (pestana === 'sueldos' ? setNuevoSueldo(true) : setNuevoPago(true))}>
            <Plus data-icon="inline-start" />
            {pestana === 'sueldos' ? 'Nuevo sueldo' : 'Registrar pago'}
          </Button>
        }
      />
      <PageTabs etiqueta="Secciones de sueldos" pestanas={PESTANAS} valor={pestana} alCambiar={setPestana}>
        {pestana === 'sueldos' ? (
          <SueldosBase abierto={nuevoSueldo} alCerrar={() => setNuevoSueldo(false)} />
        ) : (
          <PagosSueldo abierto={nuevoPago} alCerrar={() => setNuevoPago(false)} />
        )}
      </PageTabs>
    </section>
  );
}
