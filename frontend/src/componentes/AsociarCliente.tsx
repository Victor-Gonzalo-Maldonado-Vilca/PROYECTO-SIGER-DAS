import { SearchIcon, UserCheckIcon } from 'lucide-react';
import { useState } from 'react';
import { api, leerErrorApi } from '../api/cliente';
import type { FilaVentaMoto } from '../tipos';
import { Campo } from '@/componentes/Campo';
import { DialogoFormulario } from '@/componentes/DialogoFormulario';
import { TablaDatos } from '@/componentes/TablaDatos';
import { Button } from '@/componentes/ui/button';
import { RadioGroup, RadioGroupItem } from '@/componentes/ui/radio-group';
import { Input } from '@/componentes/ui/input';
import { TableCell, TableRow } from '@/componentes/ui/table';
import { cn } from '@/lib/utils';

/**
 * Diálogo de INT-017 — Asociar cliente a venta de moto (ILA-0017 / CU-VEN-10).
 * Búsqueda por DNI, RUC o nombres, elección en la tabla y confirmación.
 */

interface ClienteEncontrado {
  id: number;
  tipoDocumento: 'DNI' | 'RUC' | null;
  numeroDocumento: string | null;
  nombre: string;
  telefono: string | null;
  estado: 'ACTIVO' | 'INACTIVO';
}

export function AsociarCliente({
  venta,
  alTerminar,
}: {
  venta: FilaVentaMoto;
  alTerminar: (mensaje?: string) => void;
}) {
  const [criterio, setCriterio] = useState('');
  const [resultados, setResultados] = useState<ClienteEncontrado[] | null>(null);
  const [elegido, setElegido] = useState<ClienteEncontrado | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [procesando, setProcesando] = useState(false);

  const buscar = async () => {
    setError(null);
    setElegido(null);
    if (criterio.trim().length < 2) {
      setError('Ingrese al menos 2 caracteres del DNI, RUC o nombre.');
      return;
    }
    try {
      setResultados((await api.get<ClienteEncontrado[]>('/ventas-moto/clientes', { params: { q: criterio.trim() } })).data);
    } catch (err) {
      setError(leerErrorApi(err).mensaje);
    }
  };

  const confirmar = async () => {
    if (!elegido) {
      setError('Seleccione un cliente de la lista.');
      return;
    }
    setProcesando(true);
    setError(null);
    try {
      const r = await api.put<{ mensaje: string; nroVenta: string; cliente: string }>(`/ventas-moto/${venta.id}/cliente`, {
        clienteId: elegido.id,
        version: venta.version,
      });
      alTerminar(`${r.data.mensaje}: ${r.data.nroVenta} → ${r.data.cliente}.`);
    } catch (err) {
      setError(leerErrorApi(err).mensaje);
    } finally {
      setProcesando(false);
    }
  };

  const noFiscal = (c: ClienteEncontrado) => !c.tipoDocumento || c.estado !== 'ACTIVO';

  return (
    <DialogoFormulario
      titulo={`Asociar cliente a la venta ${venta.nroVenta}`}
      descripcion={`${venta.marca} ${venta.modelo} ${venta.anio} · Motor ${venta.numeroMotor} · Chasis ${venta.numeroChasis}`}
      icono={UserCheckIcon}
      ancho="amplio"
      etiquetaEnviar="Confirmar asociación"
      etiquetaEnviando="Asociando…"
      enviando={procesando}
      error={error}
      alCerrar={() => alTerminar()}
      alEnviar={() => void confirmar()}
    >
      <div className="flex items-end gap-2">
        <Campo id="asociar-criterio" etiqueta="DNI, RUC o nombres del cliente" className="flex-1">
          <Input
            value={criterio}
            onChange={(e) => setCriterio(e.target.value)}
            onKeyDown={(e) => {
              // Enter busca en lugar de confirmar la asociación.
              if (e.key === 'Enter') {
                e.preventDefault();
                void buscar();
              }
            }}
          />
        </Campo>
        <Button variant="secondary" onClick={() => void buscar()}>
          <SearchIcon data-icon="inline-start" /> Buscar
        </Button>
      </div>

      {resultados && (
        <RadioGroup
          aria-label="Clientes encontrados"
          className="block"
          value={elegido ? String(elegido.id) : ''}
          onValueChange={(v) => setElegido(resultados.find((c) => String(c.id) === v) ?? null)}
        >
        <TablaDatos
          columnas={['', 'Documento', 'Nombre / razón social', 'Teléfono', '']}
          filas={resultados.length}
          vacio={{
            titulo: 'No se encontraron clientes que coincidan con el criterio ingresado. Regístrelo primero en Clientes.',
            icono: UserCheckIcon,
          }}
        >
          {resultados.map((c) => (
            <TableRow
              key={c.id}
              data-state={elegido?.id === c.id ? 'selected' : undefined}
              className={cn(!noFiscal(c) && 'cursor-pointer')}
              onClick={() => !noFiscal(c) && setElegido(c)}
            >
              <TableCell>
                <RadioGroupItem value={String(c.id)} disabled={noFiscal(c)} onClick={(e) => e.stopPropagation()} aria-label={c.nombre} />
              </TableCell>
              <TableCell>{c.tipoDocumento ? `${c.tipoDocumento} ${c.numeroDocumento}` : '—'}</TableCell>
              <TableCell>{c.nombre}</TableCell>
              <TableCell>{c.telefono ?? '—'}</TableCell>
              <TableCell className="text-muted-foreground">
                {!c.tipoDocumento ? 'Sin DNI/RUC: no se puede facturar' : c.estado !== 'ACTIVO' ? 'Dado de baja' : ''}
              </TableCell>
            </TableRow>
          ))}
        </TablaDatos>
        </RadioGroup>
      )}
    </DialogoFormulario>
  );
}
