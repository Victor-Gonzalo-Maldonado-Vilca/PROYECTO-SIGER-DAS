import { SearchIcon, UserCheckIcon } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { api, leerErrorApi, type ErrorApi } from '../api/cliente';
import type { FilaVentaMoto } from '../tipos';
import { Alerta } from '@/componentes/Alerta';
import { TablaDatos } from '@/componentes/TablaDatos';
import { Button } from '@/componentes/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/componentes/ui/card';
import { Input } from '@/componentes/ui/input';
import { Spinner } from '@/componentes/ui/spinner';
import { TableCell, TableRow } from '@/componentes/ui/table';
import { cn } from '@/lib/utils';

/**
 * Panel de INT-017 — Asociar cliente a venta de moto (ILA-0017 / CU-VEN-10).
 * INP-01 criterio (DNI, RUC o nombres) · BTN-28 Buscar · TBL-12 resultados
 * · BTN-24 Confirmar asociación · BTN-02 Cancelar · MSG-57 / MSG-58.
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
  const [error, setError] = useState<ErrorApi | null>(null);
  const [procesando, setProcesando] = useState(false);

  // BTN-28 Buscar
  const buscar = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setElegido(null);
    if (criterio.trim().length < 2) {
      setError({ mensaje: 'Ingrese al menos 2 caracteres del DNI, RUC o nombre.' });
      return;
    }
    try {
      setResultados((await api.get<ClienteEncontrado[]>('/ventas-moto/clientes', { params: { q: criterio.trim() } })).data);
    } catch (err) {
      setError(leerErrorApi(err));
    }
  };

  // BTN-24 Confirmar asociación
  const confirmar = async () => {
    if (!elegido) return;
    setProcesando(true);
    setError(null);
    try {
      const r = await api.put<{ mensaje: string; nroVenta: string; cliente: string }>(`/ventas-moto/${venta.id}/cliente`, {
        clienteId: elegido.id,
        version: venta.version,
      });
      alTerminar(`${r.data.mensaje}: ${r.data.nroVenta} → ${r.data.cliente}.`); // MSG-58
    } catch (err) {
      setError(leerErrorApi(err));
    } finally {
      setProcesando(false);
    }
  };

  const noFiscal = (c: ClienteEncontrado) => !c.tipoDocumento || c.estado !== 'ACTIVO';

  return (
    <Card className="border-primary">
      <CardHeader>
        <CardTitle>Asociar cliente a la venta {venta.nroVenta}</CardTitle>
        <CardDescription>
          {venta.marca} {venta.modelo} {venta.anio} · Motor {venta.numeroMotor} · Chasis {venta.numeroChasis}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <form className="flex flex-wrap gap-2" onSubmit={buscar}>
          <Input
            autoFocus
            aria-label="DNI, RUC o nombres del cliente"
            className="min-w-48 flex-1 sm:max-w-96"
            placeholder="DNI, RUC o nombres del cliente (INP-01)"
            value={criterio}
            onChange={(e) => setCriterio(e.target.value)}
          />
          <Button type="submit" variant="secondary">
            <SearchIcon /> Buscar
          </Button>
        </form>

        {resultados && (
          <TablaDatos
            columnas={['', 'Documento', 'Nombre / razón social', 'Teléfono', '']}
            filas={resultados.length}
            vacio={{
              titulo:
                'MSG-57: No se encontraron clientes que coincidan con el criterio ingresado. Regístrelo primero en Clientes (MOD-05).',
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
                  <input
                    type="radio"
                    className="size-4 accent-primary"
                    checked={elegido?.id === c.id}
                    disabled={noFiscal(c)}
                    onChange={() => setElegido(c)}
                    aria-label={c.nombre}
                  />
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
        )}

        {error && (
          <Alerta tono="error">
            {error.codigo && <strong>{error.codigo}: </strong>}
            {error.mensaje}
          </Alerta>
        )}

        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="secondary" onClick={() => alTerminar()} disabled={procesando}>
            Cancelar
          </Button>
          <Button onClick={() => void confirmar()} disabled={!elegido || procesando}>
            {procesando && <Spinner />}
            {procesando ? 'Asociando…' : 'Confirmar asociación'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
