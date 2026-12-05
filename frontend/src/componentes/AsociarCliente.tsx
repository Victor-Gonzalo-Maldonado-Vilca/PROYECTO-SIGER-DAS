import { useState, type FormEvent } from 'react';
import { Mensaje } from '@/componentes/Mensaje';
import { Acciones, SUPERFICIE, TituloSeccion } from '@/componentes/Panel';
import { Button } from '@/componentes/ui/button';
import { Input } from '@/componentes/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/componentes/ui/table';
import { api, leerErrorApi, type ErrorApi } from '../api/cliente';
import type { FilaVentaMoto } from '../tipos';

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
    <section className={`${SUPERFICIE} border-primary`}>
      <TituloSeccion>Asociar cliente a la venta {venta.nroVenta}</TituloSeccion>
      <p data-slot="texto" className="text-aux text-muted-foreground">
        {venta.marca} {venta.modelo} {venta.anio} · Motor {venta.numeroMotor} · Chasis {venta.numeroChasis}
      </p>

      <form className="flex flex-wrap gap-2" onSubmit={buscar}>
        <Input
          autoFocus
          className="max-w-md"
          aria-label="DNI, RUC o nombres del cliente (INP-01)"
          placeholder="DNI, RUC o nombres del cliente (INP-01)"
          value={criterio}
          onChange={(e) => setCriterio(e.target.value)}
        />
        <Button type="submit" variant="outline">
          Buscar
        </Button>
      </form>

      {resultados && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10"><span className="sr-only">Elegir</span></TableHead>
              <TableHead>Documento</TableHead>
              <TableHead>Nombre / razón social</TableHead>
              <TableHead>Teléfono</TableHead>
              <TableHead><span className="sr-only">Observación</span></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {resultados.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="whitespace-normal text-muted-foreground">
                  MSG-57: No se encontraron clientes que coincidan con el criterio ingresado. Regístrelo primero en
                  Clientes (MOD-05).
                </TableCell>
              </TableRow>
            ) : (
              resultados.map((c) => (
                <TableRow
                  key={c.id}
                  data-state={elegido?.id === c.id ? 'selected' : undefined}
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
              ))
            )}
          </TableBody>
        </Table>
      )}

      {error && (
        <Mensaje tono="error">
          {error.codigo && <strong>{error.codigo}: </strong>}
          {error.mensaje}
        </Mensaje>
      )}

      <Acciones>
        <Button type="button" variant="outline" onClick={() => alTerminar()} disabled={procesando}>
          Cancelar
        </Button>
        <Button type="button" onClick={() => void confirmar()} disabled={!elegido || procesando}>
          {procesando ? 'Asociando…' : 'Confirmar asociación'}
        </Button>
      </Acciones>
    </section>
  );
}
