import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { celulas, ranuras } from '../src/secciones/ranuras.js'
import { formatearPrecio } from '../src/comun/formato.js'

const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url), 'utf8')

test('cada ranura apunta a una carpeta de célula que existe y exporta su componente', () => {
  const registro = leer('../src/secciones/registro.jsx')
  for (const [nombre, def] of Object.entries(ranuras)) {
    const indice = `../src/secciones/${def.carpeta}/index.jsx`
    assert.ok(existsSync(new URL(indice, import.meta.url)), `${nombre}: falta ${indice}`)
    const linea = registro.split('\n').find((l) => l.includes(`'${nombre}'`))
    assert.ok(linea, `${nombre}: no está en registro.jsx`)
    const exportado = linea.match(/\.(\w+),/)[1]
    assert.match(leer(indice), new RegExp(`export function ${exportado}\\b`), `${nombre}: ${def.carpeta} no exporta ${exportado}`)
    assert.match(linea, new RegExp(`← célula ${def.celula}$`), `${nombre}: registro.jsx no marca la línea como de la célula ${def.celula}`)
  }
})

test('las cuatro células B–E tienen espacio propio y ninguna ranura es de A', () => {
  const duenas = new Set(Object.values(ranuras).map((r) => r.celula))
  assert.deepEqual([...duenas].sort(), ['B', 'C', 'D', 'E'])
})

test('las ranuras siguen la tabla §1.2 del Hito 1, con la pantalla de compra de A-0004', () => {
  const de = (c) => Object.entries(ranuras).filter(([, r]) => r.celula === c).map(([n]) => n).sort()
  assert.deepEqual(de('B'), ['compra.estado', 'compra.pedido', 'seguimiento.pedido'])
  assert.deepEqual(de('C'), ['catalogo.disponibilidad', 'compra.disponibilidad', 'producto.disponibilidad'])
  assert.deepEqual(de('D'), ['compra.pago', 'seguimiento.pago'])
  assert.deepEqual(de('E'), ['campana.avisos', 'compra.avisos', 'seguimiento.despacho', 'seguimiento.notificaciones'])
  // El botón «Comprar» es de A: ya no existe una ranura de B en la ficha.
  assert.equal(ranuras['producto.compra'], undefined)
  for (const r of Object.values(ranuras)) assert.equal(r.carpeta, celulas[r.celula].carpeta)
})

test('cada carpeta dice en el código qué célula la ingresa', () => {
  assert.deepEqual(Object.keys(celulas), ['A', 'B', 'C', 'D', 'E'])
  for (const [letra, { carpeta }] of Object.entries(celulas)) {
    const readme = leer(`../src/secciones/${carpeta}/README.md`)
    assert.match(readme, new RegExp(`la ingresa la célula ${letra}`, 'i'), `${carpeta}/README.md`)
    if (letra === 'A') continue
    const indice = leer(`../src/secciones/${carpeta}/index.jsx`)
    assert.match(indice, new RegExp(`ESTE ARCHIVO LO INGRESA LA CÉLULA ${letra}\\.`), `${carpeta}/index.jsx`)
    for (const m of indice.matchAll(/celula="(\w)"/g)) assert.equal(m[1], letra, `${carpeta}: Pendiente con otra célula`)
  }
})

test('formato CLP sin decimales; nunca inventa un precio', () => {
  assert.equal(formatearPrecio(9990, 'CLP').replace(/\s/g, ' '), '$9.990')
  assert.equal(formatearPrecio(14990, 'CLP').replace(/\s/g, ' '), '$14.990')
  for (const [p, m] of [[0, 'CLP'], [-5, 'CLP'], [9.5, 'CLP'], ['9990', 'CLP'], [9990, 'USD'], [undefined, undefined]]) {
    assert.equal(formatearPrecio(p, m), null)
  }
})
