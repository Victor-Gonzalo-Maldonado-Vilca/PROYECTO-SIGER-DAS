import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { api, leerErrorApi, type ErrorApi } from '../api/cliente';
import { Alerta } from '@/componentes/Alerta';
import { Campo } from '@/componentes/Campo';
import { EtiquetaEstado } from '@/componentes/EtiquetaEstado';
import { TablaDatos } from '@/componentes/TablaDatos';
import { Button } from '@/componentes/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/componentes/ui/card';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import { TableCell, TableRow } from '@/componentes/ui/table';
import { cn } from '@/lib/utils';
import { ESTADO_ORDEN, TONO_ORDEN } from './EditarOrden';

/**
 * INT-005 — Imputar repuestos a la orden (ILA-0005, EDU-0002, CU-TAL-05 + CU-TAL-09)
 * e INT-006 — Modificar repuestos asignados (ILA-0006, CU-TAL-06): BTN-08 Modificar,
 * INP-09 nueva cantidad, BTN-12 Retirar (cantidad 0), Guardar cambios, BTN-02 Cancelar.
 * LBL-03 estado · SEL-05 repuesto · INP-09 cantidad · BTN-11 Agregar repuesto
 * · TBL-02 grilla temporal · BTN-13 Guardar repuestos · BTN-14 Cancelar
 * · LBL-01 confirmación · LBL-04 avisos (orden cerrada, stock insuficiente).
 *
 * La grilla TBL-02 es temporal: el stock se descuenta en el servidor, en una sola
 * transacción, al presionar BTN-13. Si se cancela, el inventario no cambia.
 */

interface OpcionRepuesto {
  id: number;
  codigo: string;
  nombre: string;
  categoria: string;
  codigoBarras: string | null;
  stockActual: number;
  precioVenta: number;
}

interface RepuestoAsignado {
  productoId: number;
  codigo: string;
  nombre: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
  fechaRegistro: string;
  usuario: string;
}

interface DatosOrden {
  orden: { id: number; nroOrden: string; estado: string; cliente: string; placa: string | null };
  admiteRepuestos: boolean;
  items: RepuestoAsignado[];
  total: number;
}

interface ResultadoImputacion {
  mensaje: string;
  total: number;
  alertas: Array<{ codigo: string; mensaje: string }>;
}

interface FilaGrilla {
  producto: OpcionRepuesto;
  cantidad: string;
}

const soles = (n: number) => `S/ ${n.toFixed(2)}`;
const subtitulo = 'text-xs font-medium tracking-wide text-muted-foreground uppercase';
const textoError = (e: ErrorApi) => (e.codigo ? `${e.codigo}: ${e.mensaje}` : e.mensaje);
const enteroPositivo = (v: string) => /^\d+$/.test(v.trim()) && Number(v) > 0;

export default function RepuestosOrden({ ordenId, alCerrar }: { ordenId: number; alCerrar: (mensaje?: string) => void }) {
  const [datos, setDatos] = useState<DatosOrden | null>(null);
  const [catalogo, setCatalogo] = useState<OpcionRepuesto[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [productoId, setProductoId] = useState('');
  const [cantidad, setCantidad] = useState('1');
  const [grilla, setGrilla] = useState<FilaGrilla[]>([]);
  const [error, setError] = useState<ErrorApi | null>(null);
  // LBL-01 confirmación (y avisos MSG-170) de la imputación o de la modificación
  const [exito, setExito] = useState<{ mensaje: string; alertas: ResultadoImputacion['alertas'] } | null>(null);
  const [guardando, setGuardando] = useState(false);
  // CU-TAL-06 / INT-006: cantidades en edición de los repuestos ya asignados (null = sin editar)
  const [edicion, setEdicion] = useState<Record<number, string> | null>(null);

  const cargar = useCallback(async () => {
    try {
      const [d, c] = await Promise.all([
        api.get<DatosOrden>(`/ordenes/${ordenId}/repuestos`),
        api.get<OpcionRepuesto[]>('/ordenes/catalogo-repuestos'),
      ]);
      setDatos(d.data);
      setCatalogo(c.data);
    } catch (err) {
      setError(leerErrorApi(err));
    }
  }, [ordenId]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  // Búsqueda por nombre, código o código de barras (lector óptico).
  const opciones = useMemo(() => {
    const t = busqueda.trim().toLowerCase();
    if (!t) return catalogo;
    return catalogo.filter(
      (p) => p.nombre.toLowerCase().includes(t) || p.codigo.toLowerCase().startsWith(t) || p.codigoBarras === busqueda.trim(),
    );
  }, [catalogo, busqueda]);

  // Al escanear un código de barras exacto, se selecciona el repuesto.
  useEffect(() => {
    if (opciones.length === 1 && opciones[0].codigoBarras === busqueda.trim()) setProductoId(String(opciones[0].id));
  }, [opciones, busqueda]);

  const total = grilla.reduce((s, f) => s + (enteroPositivo(f.cantidad) ? Number(f.cantidad) * f.producto.precioVenta : 0), 0);

  /** BTN-11 Agregar repuesto (pasos 3 a 7). */
  const agregar = (e: FormEvent) => {
    e.preventDefault();
    setExito(null);
    const producto = catalogo.find((p) => String(p.id) === productoId);
    if (!producto) return setError({ mensaje: 'Seleccione el repuesto.', campo: 'productoId' });
    if (!enteroPositivo(cantidad)) {
      return setError({ codigo: 'MSG-163', mensaje: 'La cantidad debe ser un número entero mayor que cero.', campo: 'cantidad' });
    }
    // Flujo 5.a: repuesto ya presente en la grilla temporal
    if (grilla.some((f) => f.producto.id === producto.id)) {
      return setError({
        codigo: 'REPUESTO-DUPLICADO',
        mensaje: `${producto.nombre} ya está en la grilla. Modifique la cantidad en su fila.`,
        campo: `producto-${producto.id}`,
      });
    }
    // Flujo 6.a (verificación previa; el servidor la repite con bloqueo al guardar)
    if (Number(cantidad) > producto.stockActual) {
      return setError({
        codigo: 'STOCK-INSUFICIENTE',
        mensaje: `Stock insuficiente de ${producto.nombre}: hay ${producto.stockActual} disponibles.`,
        campo: 'cantidad',
      });
    }
    setGrilla([...grilla, { producto, cantidad: String(Number(cantidad)) }]);
    setError(null);
    setProductoId('');
    setCantidad('1');
    setBusqueda('');
  };

  const cambiarCantidad = (id: number, valor: string) =>
    setGrilla(grilla.map((f) => (f.producto.id === id ? { ...f, cantidad: valor } : f)));

  const quitar = (id: number) => setGrilla(grilla.filter((f) => f.producto.id !== id));

  /** BTN-13 Guardar repuestos (pasos 8 a 10). */
  const guardar = async () => {
    setError(null);
    setExito(null);
    const invalida = grilla.find((f) => !enteroPositivo(f.cantidad));
    if (invalida) {
      return setError({
        codigo: 'MSG-163',
        mensaje: `La cantidad de ${invalida.producto.nombre} debe ser un número entero mayor que cero.`,
        campo: `producto-${invalida.producto.id}`,
      });
    }
    setGuardando(true);
    try {
      const r = await api.post<ResultadoImputacion>(`/ordenes/${ordenId}/repuestos`, {
        items: grilla.map((f) => ({ productoId: f.producto.id, cantidad: Number(f.cantidad) })),
      });
      setExito({ mensaje: `${r.data.mensaje} · Total imputado: ${soles(r.data.total)}`, alertas: r.data.alertas });
      setGrilla([]);
      await cargar();
    } catch (err) {
      setError(leerErrorApi(err));
      void cargar(); // refresca el stock disponible mostrado
    } finally {
      setGuardando(false);
    }
  };

  /** BTN-14 Cancelar (flujo 8.a): descarta la grilla sin tocar el inventario. */
  const cancelar = () => {
    setGrilla([]);
    alCerrar(exito?.mensaje);
  };

  // ---------------------------------------------------------------- CU-TAL-06

  /** BTN-08: carga los repuestos asignados en modo edición (INT-006). */
  const modificar = () => {
    if (!datos) return;
    setError(null);
    setExito(null);
    setEdicion(Object.fromEntries(datos.items.map((i) => [i.productoId, String(i.cantidad)])));
  };

  /** ΔStock = nueva − previa (null si la cantidad escrita no es válida). */
  const deltaDe = (i: RepuestoAsignado): number | null => {
    const v = edicion?.[i.productoId]?.trim() ?? '';
    return /^\d+$/.test(v) ? Number(v) - i.cantidad : null;
  };

  /** Guardar cambios (pasos 4 a 9): solo se envían las filas que cambiaron. */
  const guardarCambios = async () => {
    if (!datos || !edicion) return;
    setError(null);
    setExito(null);
    const invalida = datos.items.find((i) => deltaDe(i) === null);
    if (invalida) {
      return setError({
        codigo: 'MSG-163',
        mensaje: `La cantidad de ${invalida.nombre} debe ser un número entero mayor o igual a cero (0 lo retira).`,
        campo: `producto-${invalida.productoId}`,
      });
    }
    const cambios = datos.items
      .filter((i) => deltaDe(i) !== 0)
      .map((i) => ({ productoId: i.productoId, cantidadPrevia: i.cantidad, cantidad: Number(edicion[i.productoId]) }));
    if (cambios.length === 0) return setError({ mensaje: 'No hay cambios en los repuestos de la orden.' });

    setGuardando(true);
    try {
      const r = await api.put<ResultadoImputacion>(`/ordenes/${ordenId}/repuestos`, { cambios });
      setExito({ mensaje: `${r.data.mensaje} · Total de repuestos: ${soles(r.data.total)}`, alertas: r.data.alertas });
      setEdicion(null);
      await cargar();
    } catch (err) {
      setError(leerErrorApi(err));
      void cargar();
    } finally {
      setGuardando(false);
    }
  };

  /** BTN-02 Cancelar (flujo 4.a): descarta los cambios sin tocar tab_DOR ni el stock. */
  const cancelarEdicion = () => {
    setEdicion(null);
    setError(null);
  };

  if (!datos) {
    return (
      <Card>
        <CardContent className="flex flex-col gap-3">
          {error ? <Alerta tono="error">{error.mensaje}</Alerta> : <p className="text-sm text-muted-foreground">Cargando la orden…</p>}
          <div>
            <Button variant="secondary" onClick={() => alCerrar()}>
              Volver
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const { orden } = datos;
  const filaConError = error?.campo?.startsWith('producto-') ? Number(error.campo.slice(9)) : null;
  const seleccionado = catalogo.find((p) => String(p.id) === productoId);
  const errorDe = (nombre: string) => (error?.campo === nombre ? textoError(error) : undefined);
  const errorEnCampo = error?.campo === 'productoId' || error?.campo === 'cantidad';
  const cantidadFila = 'h-8 w-20';

  return (
    <Card>
      <CardHeader>
        <h2 className="text-base font-semibold">Repuestos de la orden {orden.nroOrden}</h2>
        {/* LBL-03 */}
        <EtiquetaEstado tono={TONO_ORDEN[orden.estado] ?? 'gris'} punto>
          {ESTADO_ORDEN[orden.estado] ?? orden.estado}
        </EtiquetaEstado>
      </CardHeader>

      <CardContent className="flex flex-col gap-4">
        <p className="text-sm text-muted-foreground">
          {orden.cliente} · Placa {orden.placa ?? '—'}
        </p>

        {exito && (
          <>
            <Alerta tono="exito">{exito.mensaje}</Alerta>
            {exito.alertas.map((a) => (
              <Alerta key={a.mensaje} tono="aviso">
                <strong>{a.codigo}: </strong>
                {a.mensaje}
              </Alerta>
            ))}
          </>
        )}

        {!datos.admiteRepuestos ? (
          // Flujo 2.a — LBL-04
          <Alerta tono="error">No se pueden cargar repuestos a esta orden: solo las órdenes Recepcionado o En Proceso admiten repuestos.</Alerta>
        ) : (
          <>
            <h3 className={subtitulo}>Agregar repuesto</h3>
            <form className="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-3" onSubmit={agregar} noValidate>
              <Campo id="repuesto-buscar" etiqueta="Buscar (nombre, código o código de barras)">
                <Input value={busqueda} placeholder="Escanee o digite" onChange={(e) => setBusqueda(e.target.value)} />
              </Campo>
              <Campo id="repuesto-producto" etiqueta="Repuesto (SEL-05)" error={errorDe('productoId')}>
                <NativeSelect value={productoId} onChange={(e) => setProductoId(e.target.value)}>
                  <option value="">Seleccione… ({opciones.length})</option>
                  {opciones.map((p) => (
                    <option key={p.id} value={p.id} disabled={p.stockActual === 0}>
                      {p.nombre} · {p.codigo} · stock {p.stockActual} · {soles(p.precioVenta)}
                    </option>
                  ))}
                </NativeSelect>
              </Campo>
              <Campo id="repuesto-cantidad" etiqueta="Cantidad (INP-09)" error={errorDe('cantidad')}>
                <Input inputMode="numeric" value={cantidad} onChange={(e) => setCantidad(e.target.value)} />
              </Campo>
              <div className="flex flex-wrap justify-end gap-2 sm:col-span-2 lg:col-span-3">
                <Button type="submit" variant="secondary">
                  Agregar repuesto
                </Button>
              </div>
            </form>
            {seleccionado && (
              <p className="text-sm text-muted-foreground">
                Disponible: <strong>{seleccionado.stockActual}</strong> u. · Precio de venta: {soles(seleccionado.precioVenta)}
              </p>
            )}

            {/* TBL-02 — grilla temporal */}
            <TablaDatos
              columnas={['Código', 'Descripción', 'Cantidad', 'Costo unitario', 'Subtotal', 'Disponible', '']}
              filas={grilla.length}
              vacio={{ titulo: 'Agregue los repuestos que usará en la orden.' }}
              pie={
                <TableRow>
                  <TableCell colSpan={4} className="font-semibold">
                    Total a imputar
                  </TableCell>
                  <TableCell colSpan={3} className="font-semibold">
                    {soles(total)}
                  </TableCell>
                </TableRow>
              }
            >
              {grilla.map((f) => (
                <TableRow key={f.producto.id} className={cn(filaConError === f.producto.id && 'bg-tono-rojo')}>
                  <TableCell>{f.producto.codigo}</TableCell>
                  <TableCell className="whitespace-normal">{f.producto.nombre}</TableCell>
                  <TableCell>
                    <Input
                      className={cantidadFila}
                      inputMode="numeric"
                      aria-label={`Cantidad de ${f.producto.nombre}`}
                      value={f.cantidad}
                      onChange={(e) => cambiarCantidad(f.producto.id, e.target.value)}
                    />
                  </TableCell>
                  <TableCell>{soles(f.producto.precioVenta)}</TableCell>
                  <TableCell>{enteroPositivo(f.cantidad) ? soles(Number(f.cantidad) * f.producto.precioVenta) : '—'}</TableCell>
                  <TableCell>{f.producto.stockActual}</TableCell>
                  <TableCell>
                    <Button type="button" variant="secondary" size="sm" onClick={() => quitar(f.producto.id)}>
                      Quitar
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TablaDatos>
          </>
        )}

        {error && !edicion && !errorEnCampo && <MensajeError error={error} />}
      </CardContent>

      <CardFooter>
        <Button type="button" variant="secondary" onClick={cancelar} disabled={guardando}>
          {grilla.length > 0 ? 'Cancelar' : 'Volver'}
        </Button>
        {datos.admiteRepuestos && (
          <Button type="button" onClick={() => void guardar()} disabled={guardando || grilla.length === 0 || edicion !== null}>
            {guardando ? 'Guardando…' : 'Guardar repuestos'}
          </Button>
        )}
      </CardFooter>

      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className={subtitulo}>Repuestos asignados a la orden</h3>
          {/* CU-TAL-06: BTN-08 cargar el detalle en modo edición (solo órdenes editables con repuestos) */}
          {datos.admiteRepuestos && datos.items.length > 0 && !edicion && (
            <Button type="button" variant="secondary" onClick={modificar} disabled={guardando}>
              Modificar repuestos
            </Button>
          )}
        </div>
        <TablaDatos
          columnas={['Código', 'Descripción', 'Cantidad', 'Costo unitario', 'Subtotal', edicion ? 'Stock' : 'Registrado', ...(edicion ? [''] : [])]}
          filas={datos.items.length}
          vacio={{ titulo: 'La orden aún no tiene repuestos asignados.' }}
          pie={
            <TableRow>
              <TableCell colSpan={4} className="font-semibold">
                Total de repuestos
              </TableCell>
              <TableCell colSpan={edicion ? 3 : 2} className="font-semibold">
                {soles(
                  edicion
                    ? datos.items.reduce((s, i) => {
                        const d = deltaDe(i);
                        return s + (d === null ? i.cantidad : i.cantidad + d) * i.precioUnitario;
                      }, 0)
                    : datos.total,
                )}
              </TableCell>
            </TableRow>
          }
        >
          {datos.items.map((i) => {
            const delta = edicion ? deltaDe(i) : 0;
            const nueva = edicion && delta !== null ? i.cantidad + delta : i.cantidad;
            const retirado = edicion !== null && nueva === 0;
            return (
              <TableRow
                key={i.productoId}
                className={cn(filaConError === i.productoId ? 'bg-tono-rojo' : retirado && 'text-muted-foreground line-through')}
              >
                <TableCell>{i.codigo}</TableCell>
                <TableCell className="whitespace-normal">{i.nombre}</TableCell>
                <TableCell>
                  {edicion ? (
                    // INP-09
                    <Input
                      className={cantidadFila}
                      inputMode="numeric"
                      aria-label={`Nueva cantidad de ${i.nombre}`}
                      value={edicion[i.productoId] ?? ''}
                      onChange={(e) => setEdicion({ ...edicion, [i.productoId]: e.target.value })}
                    />
                  ) : (
                    i.cantidad
                  )}
                </TableCell>
                <TableCell>{soles(i.precioUnitario)}</TableCell>
                <TableCell>{delta === null ? '—' : soles(nueva * i.precioUnitario)}</TableCell>
                {edicion ? (
                  <TableCell className="text-muted-foreground">
                    {delta === null || delta === 0
                      ? 'Sin cambio'
                      : delta > 0
                        ? `Se descuenta${delta === 1 ? ' 1 unidad' : `n ${delta} unidades`} del almacén`
                        : `${retirado ? 'Se retira: ' : ''}${retirado ? 'v' : 'V'}uelve${delta === -1 ? ' 1 unidad' : `n ${-delta} unidades`} al almacén`}
                  </TableCell>
                ) : (
                  <TableCell className="text-muted-foreground">
                    {new Date(i.fechaRegistro).toLocaleString('es-PE')} · {i.usuario}
                  </TableCell>
                )}
                {edicion && (
                  <TableCell>
                    {/* BTN-12 Eliminar ítem (cantidad 0) */}
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => setEdicion({ ...edicion, [i.productoId]: retirado ? String(i.cantidad) : '0' })}
                    >
                      {retirado ? 'Deshacer' : 'Retirar'}
                    </Button>
                  </TableCell>
                )}
              </TableRow>
            );
          })}
        </TablaDatos>

        {edicion && error && <MensajeError error={error} />}
      </CardContent>

      {edicion && (
        <CardFooter>
          <Button type="button" variant="secondary" onClick={cancelarEdicion} disabled={guardando}>
            Cancelar
          </Button>
          <Button type="button" onClick={() => void guardarCambios()} disabled={guardando}>
            {guardando ? 'Guardando…' : 'Guardar cambios'}
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}

function MensajeError({ error }: { error: ErrorApi }) {
  return (
    <Alerta tono="error">
      {error.codigo && <strong>{error.codigo}: </strong>}
      {error.mensaje}
    </Alerta>
  );
}
