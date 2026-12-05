import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Campo, REJILLA } from '@/componentes/Campo';
import { Mensaje } from '@/componentes/Mensaje';
import { Acciones, SUPERFICIE, TituloSeccion } from '@/componentes/Panel';
import { StatusBadge } from '@/componentes/StatusBadge';
import { Button } from '@/componentes/ui/button';
import { Input } from '@/componentes/ui/input';
import { NativeSelect } from '@/componentes/ui/native-select';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/componentes/ui/table';
import { api, leerErrorApi, type ErrorApi } from '../api/cliente';
import { MensajeError, PanelEspera, Sutil, TituloBloque } from '../componentes/TallerComunes';
import { ESTADO_ORDEN } from './EditarOrden';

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
    return <PanelEspera error={error} texto="Cargando la orden…" alVolver={() => alCerrar()} />;
  }

  const { orden } = datos;
  const filaConError = error?.campo?.startsWith('producto-') ? Number(error.campo.slice(9)) : null;
  const seleccionado = catalogo.find((p) => String(p.id) === productoId);

  return (
    <div className={SUPERFICIE}>
      {/* LBL-03 */}
      <TituloSeccion acciones={<StatusBadge estado={orden.estado}>{ESTADO_ORDEN[orden.estado] ?? orden.estado}</StatusBadge>}>
        Repuestos de la orden {orden.nroOrden}
      </TituloSeccion>
      <p data-slot="texto" className="text-aux text-muted-foreground">
        {orden.cliente} · Placa {orden.placa ?? '—'}
      </p>

      {exito && (
        <>
          <Mensaje tono="exito">{exito.mensaje}</Mensaje>
          {exito.alertas.map((a) => (
            <Mensaje key={a.mensaje} tono="alerta">
              <strong>{a.codigo}: </strong>
              {a.mensaje}
            </Mensaje>
          ))}
        </>
      )}

      {!datos.admiteRepuestos ? (
        // Flujo 2.a — LBL-04
        <Mensaje tono="error">
          No se pueden cargar repuestos a esta orden: solo las órdenes Recepcionado o En Proceso admiten repuestos.
        </Mensaje>
      ) : (
        <>
          <TituloBloque>Agregar repuesto</TituloBloque>
          <form className={REJILLA} onSubmit={agregar} noValidate>
            <Campo etiqueta={<>Buscar <Sutil>(nombre, código o código de barras)</Sutil></>}>
              <Input value={busqueda} placeholder="Escanee o digite" onChange={(e) => setBusqueda(e.target.value)} />
            </Campo>
            <Campo etiqueta={<>Repuesto <Sutil>(SEL-05)</Sutil></>}>
              <NativeSelect value={productoId} aria-invalid={error?.campo === 'productoId'} onChange={(e) => setProductoId(e.target.value)}>
                <option value="">Seleccione… ({opciones.length})</option>
                {opciones.map((p) => (
                  <option key={p.id} value={p.id} disabled={p.stockActual === 0}>
                    {p.nombre} · {p.codigo} · stock {p.stockActual} · {soles(p.precioVenta)}
                  </option>
                ))}
              </NativeSelect>
            </Campo>
            <Campo etiqueta={<>Cantidad <Sutil>(INP-09)</Sutil></>}>
              <Input
                inputMode="numeric"
                value={cantidad}
                aria-invalid={error?.campo === 'cantidad'}
                onChange={(e) => setCantidad(e.target.value)}
              />
            </Campo>
            <div className="self-end">
              <Button type="submit" variant="outline">
                Agregar repuesto
              </Button>
            </div>
          </form>
          {seleccionado && (
            <p data-slot="texto" className="text-aux text-muted-foreground">
              Disponible: <strong>{seleccionado.stockActual}</strong> u. · Precio de venta: {soles(seleccionado.precioVenta)}
            </p>
          )}

          {/* TBL-02 — grilla temporal */}
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Código</TableHead>
                <TableHead>Descripción</TableHead>
                <TableHead className="text-right">Cantidad</TableHead>
                <TableHead className="text-right">Costo unitario</TableHead>
                <TableHead className="text-right">Subtotal</TableHead>
                <TableHead className="text-right">Disponible</TableHead>
                <TableHead>
                  <span className="sr-only">Acciones</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {grilla.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="whitespace-normal text-muted-foreground">
                    Agregue los repuestos que usará en la orden.
                  </TableCell>
                </TableRow>
              ) : (
                grilla.map((f) => (
                  <TableRow key={f.producto.id} className={filaConError === f.producto.id ? 'bg-destructive-soft' : undefined}>
                    <TableCell>{f.producto.codigo}</TableCell>
                    <TableCell className="whitespace-normal">{f.producto.nombre}</TableCell>
                    <TableCell className="text-right">
                      <Input
                        className="ml-auto w-20 text-right"
                        inputMode="numeric"
                        aria-label={`Cantidad de ${f.producto.nombre}`}
                        aria-invalid={filaConError === f.producto.id}
                        value={f.cantidad}
                        onChange={(e) => cambiarCantidad(f.producto.id, e.target.value)}
                      />
                    </TableCell>
                    <TableCell className="text-right">{soles(f.producto.precioVenta)}</TableCell>
                    <TableCell className="text-right">
                      {enteroPositivo(f.cantidad) ? soles(Number(f.cantidad) * f.producto.precioVenta) : '—'}
                    </TableCell>
                    <TableCell className="text-right">{f.producto.stockActual}</TableCell>
                    <TableCell className="text-right">
                      <Button type="button" variant="ghost" size="sm" onClick={() => quitar(f.producto.id)}>
                        Quitar
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
            {grilla.length > 0 && (
              <TableFooter>
                <TableRow className="font-semibold">
                  <TableCell colSpan={4}>Total a imputar</TableCell>
                  <TableCell className="text-right">{soles(total)}</TableCell>
                  <TableCell colSpan={2} />
                </TableRow>
              </TableFooter>
            )}
          </Table>
        </>
      )}

      {error && !edicion && <MensajeError error={error} />}

      <Acciones>
        <Button type="button" variant="outline" onClick={cancelar} disabled={guardando}>
          {grilla.length > 0 ? 'Cancelar' : 'Volver'}
        </Button>
        {datos.admiteRepuestos && (
          <Button type="button" onClick={() => void guardar()} disabled={guardando || grilla.length === 0 || edicion !== null}>
            {guardando ? 'Guardando…' : 'Guardar repuestos'}
          </Button>
        )}
      </Acciones>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
        <TituloBloque>Repuestos asignados a la orden</TituloBloque>
        {/* CU-TAL-06: BTN-08 cargar el detalle en modo edición (solo órdenes editables con repuestos) */}
        {datos.admiteRepuestos && datos.items.length > 0 && !edicion && (
          <Button type="button" variant="outline" size="sm" onClick={modificar} disabled={guardando}>
            Modificar repuestos
          </Button>
        )}
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Código</TableHead>
            <TableHead>Descripción</TableHead>
            <TableHead className="text-right">Cantidad</TableHead>
            <TableHead className="text-right">Costo unitario</TableHead>
            <TableHead className="text-right">Subtotal</TableHead>
            <TableHead>{edicion ? 'Stock' : 'Registrado'}</TableHead>
            {edicion && (
              <TableHead>
                <span className="sr-only">Acciones</span>
              </TableHead>
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {datos.items.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} className="whitespace-normal text-muted-foreground">
                La orden aún no tiene repuestos asignados.
              </TableCell>
            </TableRow>
          ) : (
            datos.items.map((i) => {
              const delta = edicion ? deltaDe(i) : 0;
              const nueva = edicion && delta !== null ? i.cantidad + delta : i.cantidad;
              const retirado = edicion !== null && nueva === 0;
              return (
                <TableRow
                  key={i.productoId}
                  className={
                    filaConError === i.productoId ? 'bg-destructive-soft' : retirado ? 'text-muted-foreground line-through' : undefined
                  }
                >
                  <TableCell>{i.codigo}</TableCell>
                  <TableCell className="whitespace-normal">{i.nombre}</TableCell>
                  <TableCell className="text-right">
                    {edicion ? (
                      // INP-09
                      <Input
                        className="ml-auto w-20 text-right"
                        inputMode="numeric"
                        aria-label={`Nueva cantidad de ${i.nombre}`}
                        aria-invalid={filaConError === i.productoId}
                        value={edicion[i.productoId] ?? ''}
                        onChange={(e) => setEdicion({ ...edicion, [i.productoId]: e.target.value })}
                      />
                    ) : (
                      i.cantidad
                    )}
                  </TableCell>
                  <TableCell className="text-right">{soles(i.precioUnitario)}</TableCell>
                  <TableCell className="text-right">{delta === null ? '—' : soles(nueva * i.precioUnitario)}</TableCell>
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
                    <TableCell className="text-right">
                      {/* BTN-12 Eliminar ítem (cantidad 0) */}
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setEdicion({ ...edicion, [i.productoId]: retirado ? String(i.cantidad) : '0' })}
                      >
                        {retirado ? 'Deshacer' : 'Retirar'}
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              );
            })
          )}
        </TableBody>
        {datos.items.length > 0 && (
          <TableFooter>
            <TableRow className="font-semibold">
              <TableCell colSpan={4}>Total de repuestos</TableCell>
              <TableCell className="text-right">
                {soles(
                  edicion
                    ? datos.items.reduce((s, i) => {
                        const d = deltaDe(i);
                        return s + (d === null ? i.cantidad : i.cantidad + d) * i.precioUnitario;
                      }, 0)
                    : datos.total,
                )}
              </TableCell>
              <TableCell colSpan={edicion ? 2 : 1} />
            </TableRow>
          </TableFooter>
        )}
      </Table>

      {edicion && (
        <>
          {error && <MensajeError error={error} />}
          <Acciones>
            <Button type="button" variant="outline" onClick={cancelarEdicion} disabled={guardando}>
              Cancelar
            </Button>
            <Button type="button" onClick={() => void guardarCambios()} disabled={guardando}>
              {guardando ? 'Guardando…' : 'Guardar cambios'}
            </Button>
          </Acciones>
        </>
      )}
    </div>
  );
}
