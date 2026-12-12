import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { ranuras } from '../src/secciones/ranuras.js'
import { formatearPrecio } from '../src/comun/formato.js'

const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url), 'utf8')

test('cada ranura apunta a una carpeta de célula que existe y exporta su componente', () => {
  const registro = leer('../src/secciones/registro.jsx')
  for (const [nombre, def] of Object.entries(ranuras)) {
    const indice = `../src/secciones/${def.carpeta}/index.jsx`
    assert.ok(existsSync(new URL(indice, import.meta.url)), `${nombre}: falta ${indice}`)
    const linea = registro.split('\n').find((l) => l.includes(`'${nombre}'`))
    assert.ok(linea, `${nombre}: no está en registro.jsx`)
    const exportado = linea.split('.').pop().replace(/[,\s]/g, '')
    assert.match(leer(indice), new RegExp(`export function ${exportado}\\b`), `${nombre}: ${def.carpeta} no exporta ${exportado}`)
  }
})

test('las cuatro células B–E tienen espacio propio y ninguna ranura es de A', () => {
  const celulas = new Set(Object.values(ranuras).map((r) => r.celula))
  assert.deepEqual([...celulas].sort(), ['B', 'C', 'D', 'E'])
})

test('formato CLP sin decimales; nunca inventa un precio', () => {
  assert.equal(formatearPrecio(9990, 'CLP').replace(/\s/g, ' '), '$9.990')
  assert.equal(formatearPrecio(14990, 'CLP').replace(/\s/g, ' '), '$14.990')
  for (const [p, m] of [[0, 'CLP'], [-5, 'CLP'], [9.5, 'CLP'], ['9990', 'CLP'], [9990, 'USD'], [undefined, undefined]]) {
    assert.equal(formatearPrecio(p, m), null)
  }
})
