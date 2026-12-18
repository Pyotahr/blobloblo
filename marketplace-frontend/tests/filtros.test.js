import test from 'node:test'
import assert from 'node:assert/strict'
import { categoriaDe, filtrar, listarCategorias, normalizar, SIN_CATEGORIA } from '../src/secciones/a-catalogo/filtros.js'

const productos = [
  { id: 'p-001', nombre: 'Botella deportiva', descripcion: 'Botella 750 ml', precio: 9990, moneda: 'CLP' },
  { id: 'p-002', nombre: 'Polera técnica', descripcion: 'Polera de secado rápido', precio: 14990, moneda: 'CLP', categoria: 'Ropa' },
  { id: 'p-003', nombre: 'Gorro de lana', descripcion: 'Gorro térmico', precio: 5990, moneda: 'CLP', categoria: 'Ropa' },
]

test('normalizar ignora tildes y mayúsculas', () => {
  assert.equal(normalizar('  Polera TÉCNICA '), 'polera tecnica')
})

test('sin campo categoria el producto queda en «Sin categoría» (no se inventa)', () => {
  assert.equal(categoriaDe(productos[0]), SIN_CATEGORIA)
  assert.equal(categoriaDe({ categoria: '   ' }), SIN_CATEGORIA)
  assert.equal(categoriaDe(productos[1]), 'Ropa')
})

test('listarCategorias cuenta y deja «Sin categoría» al final', () => {
  assert.deepEqual(listarCategorias(productos), [{ nombre: 'Ropa', cantidad: 2 }, { nombre: SIN_CATEGORIA, cantidad: 1 }])
})

test('filtrar por texto busca en nombre y descripción, sin tildes', () => {
  assert.deepEqual(filtrar(productos, { texto: 'tecnica' }).map((p) => p.id), ['p-002'])
  assert.deepEqual(filtrar(productos, { texto: 'termico' }).map((p) => p.id), ['p-003'])
  assert.deepEqual(filtrar(productos, { texto: 'zapato' }), [])
})

test('filtrar por categoría y ordenar por precio sin mutar la lista original', () => {
  assert.deepEqual(filtrar(productos, { categoria: 'Ropa', orden: 'precio-asc' }).map((p) => p.id), ['p-003', 'p-002'])
  assert.deepEqual(filtrar(productos, { orden: 'precio-desc' }).map((p) => p.id), ['p-002', 'p-001', 'p-003'])
  assert.deepEqual(productos.map((p) => p.id), ['p-001', 'p-002', 'p-003'])
})

test('solo se aceptan imágenes del mismo sitio', async () => {
  const { esImagenPropia } = await import('../src/secciones/a-catalogo/filtros.js')
  assert.equal(esImagenPropia('/productos/p-001.jpg'), true)
  for (const u of ['https://x.supabase.co/a.jpg', '//evil.com/a.png', 'javascript:alert(1)', '/a.exe', undefined]) assert.equal(esImagenPropia(u), false)
})

test('precio escrito a mano: acepta puntos y signo $, límites incluidos', async () => {
  const { parsePrecio, enPrecio, limitesValidos, precioExtremos } = await import('../src/secciones/a-catalogo/filtros.js')
  assert.equal(parsePrecio('$10.000'), 10000)
  assert.equal(parsePrecio('10000'), 10000)
  assert.equal(parsePrecio(''), null)
  assert.equal(parsePrecio('abc'), null)
  assert.equal(enPrecio(10000, { max: 10000 }), true)
  assert.equal(enPrecio(10000, { min: 10000 }), true)
  assert.equal(enPrecio(10001, { max: 10000 }), false)
  assert.equal(enPrecio(undefined, { max: 10000 }), false)
  assert.equal(enPrecio(5, {}), true)
  assert.equal(limitesValidos({ min: 20000, max: 10000 }), false)
  assert.deepEqual(precioExtremos(productos), { min: 5990, max: 14990 })
})

test('filtrar por precio se combina con búsqueda y categoría', () => {
  assert.deepEqual(filtrar(productos, { max: 10000 }).map((p) => p.id), ['p-001', 'p-003'])
  assert.deepEqual(filtrar(productos, { min: 6000, max: 15000 }).map((p) => p.id), ['p-001', 'p-002'])
  assert.deepEqual(filtrar(productos, { max: 10000, texto: 'gorro' }).map((p) => p.id), ['p-003'])
  assert.deepEqual(filtrar(productos, { min: 10000, categoria: 'Ropa' }).map((p) => p.id), ['p-002'])
  // «desde» mayor que «hasta»: no se filtra por precio
  assert.equal(filtrar(productos, { min: 20000, max: 1000 }).length, 3)
})
