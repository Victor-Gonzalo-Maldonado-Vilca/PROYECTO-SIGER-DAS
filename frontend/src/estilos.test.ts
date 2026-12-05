import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { cn } from './lib/utils';

const raiz = join(process.cwd(), 'src');
const archivos = (readdirSync(raiz, { recursive: true }) as string[]).filter(
  (a) => /\.(tsx?|css)$/.test(a) && !/\.test\.tsx?$/.test(a),
);
const leer = (ruta: string) => readFileSync(join(raiz, ruta), 'utf8');

// estilos.css es heredado y se elimina al terminar la migración (T19).
const PERMITIDOS = ['index.css', 'estilos.css'];
const COLOR_LITERAL = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|oklch)\(/;
const PALETA_TAILWIND =
  /\b(?:bg|text|border|ring|outline|fill|stroke|from|via|to)-(?:white|black|(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3})\b/;

describe('sistema de diseño', () => {
  it('declara en index.css los tokens exigidos', () => {
    const css = leer('index.css');
    const tokens = [
      'background', 'foreground', 'card', 'card-foreground', 'popover', 'popover-foreground', 'primary',
      'primary-foreground', 'secondary', 'secondary-foreground', 'muted', 'muted-foreground', 'accent',
      'accent-foreground', 'destructive', 'border', 'input', 'ring', 'sidebar', 'sidebar-foreground',
      'sidebar-accent', 'sidebar-border', 'success', 'warning', 'information',
    ];
    for (const token of tokens) {
      expect(css, token).toContain(`--${token}:`);
      expect(css, token).toContain(`--color-${token}:`);
    }
  });

  // D15/D18: superficies del navegador y movimiento con tokens propios.
  it('tematiza scroll, selección y cursor, y declara las curvas de movimiento', () => {
    const css = leer('index.css');
    for (const fragmento of ['--ease-drawer:', '--font-mono:', 'scrollbar-color:', '::selection', 'caret-color:', '::-webkit-scrollbar-thumb']) {
      expect(css, fragmento).toContain(fragmento);
    }
  });

  it('ningún componente usa transition-all y la búsqueda global no se anima', () => {
    const conTransicionTotal = archivos.filter((a) => /\btransition-all\b/.test(leer(a)));
    expect(conTransicionTotal).toEqual([]);
    expect(leer('componentes/BuscadorGlobal.tsx')).not.toMatch(/\banimate-|\bzoom-|\bslide-in|\bfade-in/);
  });

  // S16: texto AA (4.5) sobre todas las superficies donde aparece.
  it('el texto atenuado y el cian cumplen el contraste mínimo', () => {
    const css = leer('index.css');
    const token = (nombre: string) => {
      const hex = css.match(new RegExp(`--${nombre}:\\s*(#[0-9a-f]{6})`, 'i'))?.[1];
      expect(hex, nombre).toBeDefined();
      return hex as string;
    };
    const luz = (hex: string) =>
      [1, 3, 5]
        .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
        .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
        .reduce((suma, c, i) => suma + c * [0.2126, 0.7152, 0.0722][i], 0);
    const contraste = (a: string, b: string) => {
      const [claro, oscuro] = [luz(token(a)), luz(token(b))].sort((x, y) => y - x);
      return (claro + 0.05) / (oscuro + 0.05);
    };
    const superficies = ['card', 'background', 'muted', 'secondary'];
    const pares = [
      ...['muted-foreground', 'accent'].flatMap((texto) => superficies.map((fondo) => [texto, fondo])),
      ['accent-foreground', 'accent'],
      // D20: texto del menú claro, en reposo, al pasar el puntero y en el activo.
      ...['sidebar', 'sidebar-hover', 'sidebar-accent'].map((fondo) => ['sidebar-foreground', fondo]),
      ['sidebar-muted', 'sidebar'],
      ['sidebar-accent-foreground', 'sidebar-accent'],
      ['sidebar-accent-foreground', 'sidebar-hover'],
    ];
    for (const [texto, fondo] of pares) {
      expect(contraste(texto, fondo), `${texto} sobre ${fondo}`).toBeGreaterThanOrEqual(4.5);
    }
    expect([token('ring'), token('information')]).toEqual(Array(2).fill(token('accent')));
    // D20: el foco del menú usa el mismo cian que el resto y se distingue del fondo claro.
    expect(token('sidebar-ring')).toBe(token('ring'));
    expect(contraste('sidebar-ring', 'sidebar')).toBeGreaterThanOrEqual(3);
    // S6/S16: el borde de un campo es contraste no textual (3:1).
    for (const fondo of ['card', 'background']) {
      expect(contraste('input', fondo), `input sobre ${fondo}`).toBeGreaterThanOrEqual(3);
    }
    expect(leer('estilos.css')).toMatch(/textarea:where\(:not\(\[data-slot\]\)\) \{\s*font: inherit;[^}]*border: 1px solid var\(--input\)/);
  });

  it('no usa colores fuera de index.css', () => {
    const infractores = archivos
      .filter((a) => !PERMITIDOS.includes(relative(raiz, join(raiz, a))))
      .flatMap((a) =>
        leer(a)
          .split('\n')
          .map((linea, i) => ({ linea, donde: `${a}:${i + 1}` }))
          .filter(({ linea }) => COLOR_LITERAL.test(linea) || PALETA_TAILWIND.test(linea))
          .map(({ donde, linea }) => `${donde} ${linea.trim()}`),
      );
    expect(infractores).toEqual([]);
  });

  it('el modal heredado queda por encima del encabezado y del menú', () => {
    const modal = Number(leer('estilos.css').match(/\.fondo-modal \{[^}]*z-index: (\d+)/)?.[1]);
    const capas = ['componentes/AppShell.tsx', 'componentes/ui/sidebar.tsx'].flatMap((a) =>
      [...leer(a).matchAll(/\bz-(\d+)\b/g)].map((m) => Number(m[1])),
    );
    expect(modal).toBeGreaterThan(Math.max(...capas));
  });

  it('el menú y los paneles usan duraciones por token y salida suave', () => {
    for (const archivo of ['componentes/ui/sidebar.tsx', 'componentes/ui/sheet.tsx']) {
      expect(leer(archivo), archivo).not.toMatch(/transition-all|ease-linear|ease-in-out|\bduration-\d/);
    }
    expect(leer('componentes/ui/sidebar.tsx')).not.toContain('delayDuration={0}');
  });

  // S11: el menú compacto debe seguir alcanzando todas las pantallas.
  it('el menú compacto conserva el scroll vertical', () => {
    expect(leer('componentes/ui/sidebar.tsx')).not.toContain('group-data-[collapsible=icon]:overflow-hidden');
    // La barra de scroll no debe comerse los 48 px del menú compacto.
    expect(leer('componentes/ui/sidebar.tsx')).toContain('group-data-[collapsible=icon]:[scrollbar-width:none]');
  });

  // S12/S13/S17: lo migrado no usa clases de estilos.css ni controles sin adaptar.
  it('las pantallas migradas no usan clases heredadas', () => {
    const migrados = [
      'paginas/VentasMoto.tsx', 'paginas/Proformas.tsx', 'componentes/ComprobanteVentaMoto.tsx',
      'componentes/ModalesVentaMoto.tsx', 'componentes/AsociarCliente.tsx', 'componentes/VentaRepuestos.tsx',
      'paginas/OrdenesServicio.tsx',
      'paginas/EditarOrden.tsx',
      'paginas/EliminarOrden.tsx',
      'paginas/RepuestosOrden.tsx',
      'paginas/Conformidades.tsx',
      'paginas/HistorialConformidades.tsx',
      'paginas/VincularComprobante.tsx',
      'paginas/Inventario.tsx',
      'paginas/AlertasStock.tsx',
      'paginas/Clientes.tsx',
      'paginas/Proveedores.tsx',
      'paginas/Comprobantes.tsx',
      'paginas/DatosFiscales.tsx',
      'paginas/TiposTransaccion.tsx',
      'paginas/Gastos.tsx',
      'paginas/Ingresos.tsx',
      'paginas/ReportesFinancieros.tsx',
      'paginas/EstadisticasVentas.tsx',
      'paginas/Personal.tsx',
      'paginas/Sueldos.tsx',
      'paginas/Usuarios.tsx',
      'paginas/Perfiles.tsx',
      'componentes/PanelFirma.tsx',
      'componentes/ClientesComun.tsx',
      'componentes/ClientesFormulario.tsx',
      'componentes/ClientesModales.tsx',
      'componentes/InventarioCategorias.tsx',
      'componentes/InventarioComun.tsx',
      'componentes/InventarioKardex.tsx',
      'componentes/InventarioMovimientos.tsx',
      'componentes/InventarioProductos.tsx',
      'componentes/PersonalEdicion.tsx',
      'componentes/PersonalSutil.tsx',
      'componentes/SueldosBase.tsx',
      'componentes/SueldosComun.tsx',
      'componentes/SueldosPagos.tsx',
      'componentes/TallerComunes.tsx',
      'componentes/CamposProveedor.tsx',
      'componentes/ModalesProveedor.tsx',
      'componentes/PanelEmision.tsx',
      'componentes/PanelSinNumerar.tsx',
      'componentes/TablaMecanicos.tsx',
      'componentes/DesgloseMecanicos.tsx',
      'componentes/HistorialReportes.tsx',
      'componentes/ResumenReporte.tsx',
      'componentes/UtilidadPeriodo.tsx',
      'componentes/TotalesIngresos.tsx',
      'componentes/ProductosMasVendidos.tsx',
      'componentes/CamposGasto.tsx',
      'componentes/CamposTipoTransaccion.tsx',
      'componentes/ModalesTipoTransaccion.tsx',
    ];
    const heredadas = new Set(
      ('tarjeta encabezado rejilla invalido casilla sutil subtitulo busqueda resumen ficha mensaje aviso tabla-scroll ' +
        'estado semaforo secundario enlinea acciones fondo-modal modal amplio ancho filtros pestanas-internas banner ' +
        'linea-tiempo vista-previa ajustar seleccionada fila-error fila-retirada cantidad-fila compacta filtros-pagos ' +
        'completo modulos-perfil modulos-detalle nombre-producto separada acciones-fila').split(' '),
    );
    const infractores = migrados.flatMap((a) =>
      leer(a)
        .split('\n')
        .map((linea, i) => ({ linea, donde: `${a}:${i + 1}` }))
        .filter(({ linea }) =>
          /<(?:button|select|table|textarea)\b/.test(linea) ||
          (linea.includes('className') &&
            [...linea.matchAll(/["'`]([^"'`]*)["'`]/g)].some((m) => m[1].split(/\s+/).some((c) => heredadas.has(c)))))
        .map(({ donde, linea }) => `${donde} ${linea.trim()}`),
    );
    expect(infractores).toEqual([]);
  });

  it('cn conserva a la vez los tokens propios de tamaño y el color de texto', () => {
    expect(cn('text-aux', 'text-muted-foreground')).toBe('text-aux text-muted-foreground');
    expect(cn('p-page', 'p-4')).toBe('p-4');
  });
});
