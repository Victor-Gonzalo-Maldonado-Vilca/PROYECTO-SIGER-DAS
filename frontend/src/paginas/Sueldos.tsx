import { useState } from 'react';
import { PageHeader } from '@/componentes/PageHeader';
import { SueldosBase } from '@/componentes/SueldosBase';
import { PagosSueldo } from '@/componentes/SueldosPagos';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/componentes/ui/tabs';

// Gestión de Sueldos (EDU-0011, solo el Gerente): sueldos base INT-044 (ILA-0044) con edición MOD-20 (ILA-0046) y eliminación MOD-21 (ILA-0047), pagos INT-048 (ILA-0048) e historial INT-045 (ILA-0045).

const PESTANAS = [
  { clave: 'sueldos', titulo: 'Sueldos base' },
  { clave: 'pagos', titulo: 'Pagos' },
] as const;

export default function Sueldos() {
  const [pestana, setPestana] = useState<(typeof PESTANAS)[number]['clave']>('sueldos');

  return (
    <section className="flex flex-col gap-section">
      <PageHeader titulo="Gestión de Sueldos" />
      <Tabs value={pestana} onValueChange={(v) => setPestana(v as typeof pestana)} className="gap-section">
        <TabsList>
          {PESTANAS.map((p) => (
            <TabsTrigger key={p.clave} value={p.clave}>
              {p.titulo}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="sueldos">
          <SueldosBase />
        </TabsContent>
        <TabsContent value="pagos">
          <PagosSueldo />
        </TabsContent>
      </Tabs>
    </section>
  );
}
