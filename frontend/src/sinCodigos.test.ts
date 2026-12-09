/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest';

// S15: ningún texto visible muestra códigos del catálogo; los comentarios y las comparaciones internas sí pueden.
// Vite lee el código fuente como texto; así la prueba no depende de los tipos de Node.
const FUENTES = import.meta.glob<string>(['./paginas/**/*.{ts,tsx}', './componentes/**/*.{ts,tsx}', '!./**/*.test.{ts,tsx}'], {
  query: '?raw',
  import: 'default',
  eager: true,
});
const CODIGO = /\b(MSG|CHK|BTN|INP|SEL|TBL|LBL|ILA|EDU|INT|MOD)-\d+/;
const CODIGO_PINTADO = /codigo\}:\s/;

const sinComentarios = (linea: string) =>
  linea
    .replace(/\{\/\*.*?\*\/\}/g, '')
    .replace(/\/\*.*?\*\//g, '')
    .replace(/(^|\s)\/\/.*$/, '')
    .replace(/^\s*\*.*$/, '');

const sinUsosInternos = (linea: string) =>
  linea
    .replace(/codigo:\s*'[A-Z]+-\d+'/g, '')
    .replace(/codigo\s*[!=]==\s*'[A-Z]+-\d+'/g, '')
    .replace(/modulo:\s*'MOD-\d+'/g, '');

describe('Sin códigos del catálogo en pantalla (S15)', () => {
  it('ningún texto de paginas/ ni componentes/ muestra un código ni pinta error.codigo', () => {
    expect(Object.keys(FUENTES).length).toBeGreaterThan(40);
    const hallazgos = Object.entries(FUENTES).flatMap(([ruta, fuente]) =>
      fuente
        .split('\n')
        .map((linea, i) => ({ ruta, n: i + 1, texto: sinUsosInternos(sinComentarios(linea)) }))
        .filter(({ texto }) => CODIGO.test(texto) || CODIGO_PINTADO.test(texto))
        .map(({ ruta, n, texto }) => `${ruta}:${n} ${texto.trim()}`),
    );
    expect(hallazgos).toEqual([]);
  });
});
